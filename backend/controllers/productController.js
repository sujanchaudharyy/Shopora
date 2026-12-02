import Product from "../models/Product.js";

// Convert uploaded image data into an array of image URLs.
const parseImages = (images) => {
  if (!images) return [];

  if (Array.isArray(images)) {
    return images.filter(Boolean);
  }

  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);

      if (Array.isArray(parsed)) {
        return parsed.filter(Boolean);
      }

      return [images];
    } catch {
      return images ? [images] : [];
    }
  }

  return [];
};

// Convert colors into a consistent array.
const parseColors = (colors) => {
  if (!colors) return [];

  if (Array.isArray(colors)) {
    return colors.filter(Boolean);
  }

  if (typeof colors === "string") {
    try {
      const parsed = JSON.parse(colors);

      if (Array.isArray(parsed)) {
        return parsed.filter(Boolean);
      }

      return [];
    } catch {
      return colors
        .split(",")
        .map((color) => color.trim())
        .filter(Boolean);
    }
  }

  return [];
};

// Parse and validate product sizes.
const parseSizes = (sizes) => {
  if (!sizes) return [];

  let parsedSizes = sizes;

  if (typeof sizes === "string") {
    try {
      parsedSizes = JSON.parse(sizes);
    } catch {
      throw new Error("Invalid sizes format.");
    }
  }

  if (!Array.isArray(parsedSizes)) {
    throw new Error("Sizes must be an array.");
  }

  const formattedSizes = parsedSizes.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("Each size must be a valid object.");
    }

    const size = String(item.size || "").trim();
    const stock = Number(item.stock);

    if (!size) {
      throw new Error("Size name is required.");
    }

    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error(`Stock for size ${size} must be a non-negative integer.`);
    }

    return { size, stock };
  });

  // Prevent duplicate size names.
  const sizeNames = formattedSizes.map((item) => item.size.toLowerCase());

  if (new Set(sizeNames).size !== sizeNames.length) {
    throw new Error("Duplicate sizes are not allowed.");
  }

  return formattedSizes;
};

// Calculate total stock from individual sizes.
const calculateTotalStock = (sizes) => {
  return sizes.reduce((total, item) => total + item.stock, 0);
};

// GET ALL PRODUCTS
export const getProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .populate("category")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
    });
  }
};

// GET SINGLE PRODUCT
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate("category");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Get product error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch product.",
    });
  }
};

// CREATE PRODUCT
export const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      stock,
      category,
      image,
      images,
      colors,
      sizes,
    } = req.body;

    if (!name || price === undefined || !category) {
      return res.status(400).json({
        success: false,
        message: "Name, price, and category are required.",
      });
    }

    const parsedPrice = Number(price);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number.",
      });
    }

    const parsedSizes = parseSizes(sizes);
    const parsedColors = parseColors(colors);
    const parsedImages = parseImages(images);

    // When sizes exist, total stock is calculated automatically.
    // Otherwise, use the regular product-level stock.
    let totalStock;

    if (parsedSizes.length > 0) {
      totalStock = calculateTotalStock(parsedSizes);
    } else {
      totalStock = Number(stock ?? 0);

      if (!Number.isInteger(totalStock) || totalStock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a non-negative integer.",
        });
      }
    }

    const product = await Product.create({
      name: name.trim(),
      description: description || "",
      price: parsedPrice,
      stock: totalStock,
      category,
      image: image || parsedImages[0] || "",
      images: parsedImages,
      colors: parsedColors,
      sizes: parsedSizes,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Failed to create product.",
    });
  }
};

// UPDATE PRODUCT
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const {
      name,
      description,
      price,
      stock,
      category,
      image,
      images,
      colors,
      sizes,
      isActive,
    } = req.body;

    // Update basic product fields.
    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({
          success: false,
          message: "Product name cannot be empty.",
        });
      }

      product.name = String(name).trim();
    }

    if (description !== undefined) {
      product.description = description;
    }

    if (price !== undefined) {
      const parsedPrice = Number(price);

      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be a valid non-negative number.",
        });
      }

      product.price = parsedPrice;
    }

    if (category !== undefined) {
      product.category = category;
    }

    if (isActive !== undefined) {
      product.isActive = isActive;
    }

    // Update colors.
    if (colors !== undefined) {
      product.colors = parseColors(colors);
    }

    // Update images.
    if (images !== undefined) {
      const parsedImages = parseImages(images);

      product.images = parsedImages;

      if (!image && parsedImages.length > 0) {
        product.image = parsedImages[0];
      }
    }

    if (image !== undefined) {
      product.image = image;
    }

    // Update sizes and calculate total stock.
    if (sizes !== undefined) {
      const parsedSizes = parseSizes(sizes);

      product.sizes = parsedSizes;

      if (parsedSizes.length > 0) {
        product.stock = calculateTotalStock(parsedSizes);
      } else {
        // If all sizes are removed, use product-level stock.
        const parsedStock = Number(stock ?? 0);

        if (!Number.isInteger(parsedStock) || parsedStock < 0) {
          return res.status(400).json({
            success: false,
            message: "Stock must be a non-negative integer.",
          });
        }

        product.stock = parsedStock;
      }
    } else if (stock !== undefined) {
      // Do not allow product-level stock to override size inventory.
      if (product.sizes?.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Update stock through individual product sizes.",
        });
      }

      const parsedStock = Number(stock);

      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a non-negative integer.",
        });
      }

      product.stock = parsedStock;
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Failed to update product.",
    });
  }
};

// DELETE PRODUCT
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete product.",
    });
  }
};
