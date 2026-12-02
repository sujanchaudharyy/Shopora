import { useEffect, useState } from "react";
import api from "../services/api.js";

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"];

const SHOE_SIZES = [
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
  "46",
];

const AVAILABLE_COLORS = [
  { name: "Black", hex: "#171717" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Red", hex: "#EF4444" },
  { name: "Blue", hex: "#3B82F6" },
  { name: "Green", hex: "#22C55E" },
  { name: "Yellow", hex: "#FACC15" },
  { name: "Pink", hex: "#EC4899" },
  { name: "Purple", hex: "#A855F7" },
  { name: "Orange", hex: "#F97316" },
  { name: "Gray", hex: "#9CA3AF" },
  { name: "Brown", hex: "#92400E" },
  { name: "Navy", hex: "#1E3A8A" },
];

const initialForm = {
  name: "",
  description: "",
  price: "",
  stock: "",
  category: "",
  image: "",
  images: [],
  colors: [],
  hasSizes: false,
  sizeType: "clothing",
  sizes: [],
};

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/api\/?$/, "");

const toImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(image)) {
    return image;
  }

  return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
};

const normalizeColors = (colors = []) => {
  if (!Array.isArray(colors)) return [];

  return colors
    .map((color) => {
      if (typeof color === "string") {
        return {
          name: color.trim(),
          hex: "#9CA3AF",
          image: "",
          images: [],
        };
      }

      if (!color || typeof color.name !== "string") return null;

      return {
        name: color.name.trim(),
        hex: /^#[0-9a-fA-F]{6}$/.test(color.hex || "") ? color.hex : "#9CA3AF",
        image: color.image || "",
        images: Array.isArray(color.images) ? color.images : [],
      };
    })
    .filter((color) => color && color.name);
};

const normalizeSizes = (sizes = []) => {
  if (!Array.isArray(sizes)) return [];

  return sizes
    .map((item) => {
      if (typeof item === "string") {
        return {
          size: item.trim(),
          stock: 0,
          available: false,
        };
      }

      if (!item || !item.size) return null;

      const stock = Math.max(0, Number(item.stock) || 0);

      return {
        size: String(item.size).trim(),
        stock,
        available: Boolean(item.available) && stock > 0,
      };
    })
    .filter((item) => item && item.size);
};

function ProductForm({
  product,
  categories = [],
  onSave,
  onCancel,
  saving = false,
}) {
  const [formData, setFormData] = useState(initialForm);
  const [selectedImages, setSelectedImages] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [customSize, setCustomSize] = useState("");

  useEffect(() => {
    if (product) {
      const gallery = Array.isArray(product.images) ? product.images : [];
      const legacyImage = product.image || "";

      const images = [
        ...new Set([...gallery, legacyImage].filter(Boolean).map(toImageUrl)),
      ].slice(0, MAX_IMAGES);

      const sizes = normalizeSizes(product.sizes);

      setFormData({
        name: product.name || "",
        description: product.description || "",
        price: product.price ?? "",
        stock: product.stock ?? "",
        category:
          typeof product.category === "object"
            ? product.category?._id || ""
            : product.category || "",
        image: toImageUrl(legacyImage) || images[0] || "",
        images,
        colors: normalizeColors(product.colors),
        hasSizes: sizes.length > 0,
        sizeType: "clothing",
        sizes,
      });
    } else {
      setFormData({ ...initialForm });
    }

    setSelectedImages([]);
    setUploadError("");
    setUploadNotice("");
    setFormError("");
    setCustomSize("");
  }, [product]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // --------------------------------
  // SIZE MANAGEMENT
  // --------------------------------

  const sizePresets =
    formData.sizeType === "shoes" ? SHOE_SIZES : CLOTHING_SIZES;

  const handleToggleSizes = (event) => {
    const enabled = event.target.checked;

    setFormData((previous) => ({
      ...previous,
      hasSizes: enabled,
      stock: enabled
        ? previous.sizes.reduce(
            (total, item) => total + Number(item.stock || 0),
            0,
          )
        : previous.stock,
    }));
  };

  const handleAddSize = (sizeName) => {
    const normalizedSize = String(sizeName || "").trim();

    if (!normalizedSize) return;

    const exists = formData.sizes.some(
      (item) => item.size.toLowerCase() === normalizedSize.toLowerCase(),
    );

    if (exists) {
      setFormError(`Size "${normalizedSize}" has already been added.`);
      return;
    }

    setFormError("");

    setFormData((previous) => ({
      ...previous,
      hasSizes: true,
      sizes: [
        ...previous.sizes,
        {
          size: normalizedSize,
          stock: 0,
          available: false,
        },
      ],
    }));
  };

  const handleAddCustomSize = () => {
    const value = customSize.trim();

    if (!value) {
      setFormError("Please enter a size.");
      return;
    }

    handleAddSize(value);
    setCustomSize("");
  };

  const handleUpdateSize = (index, field, value) => {
    setFormData((previous) => ({
      ...previous,
      sizes: previous.sizes.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const updated = {
          ...item,
          [field]: value,
        };

        if (field === "stock") {
          const stock = Math.max(0, Number(value) || 0);

          updated.stock = stock;

          // A size with zero stock cannot be purchased.
          if (stock === 0) {
            updated.available = false;
          }
        }

        if (field === "available" && Number(item.stock) <= 0) {
          updated.available = false;
        }

        return updated;
      }),
    }));
  };

  const handleRemoveSize = (index) => {
    setFormData((previous) => ({
      ...previous,
      sizes: previous.sizes.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const totalSizeStock = formData.sizes.reduce(
    (total, item) => total + Number(item.stock || 0),
    0,
  );

  // --------------------------------
  // COLOR MANAGEMENT
  // --------------------------------

  const handleAddColor = () => {
    setFormData((previous) => ({
      ...previous,
      colors: [
        ...previous.colors,
        {
          name: "",
          hex: "#9CA3AF",
          image: "",
          images: [],
        },
      ],
    }));
  };

  const handleUpdateColor = (index, field, value) => {
    setFormData((previous) => ({
      ...previous,
      colors: previous.colors.map((color, colorIndex) =>
        colorIndex === index ? { ...color, [field]: value } : color,
      ),
    }));
  };

  const handleRemoveColor = (index) => {
    setFormData((previous) => ({
      ...previous,
      colors: previous.colors.filter((_, colorIndex) => colorIndex !== index),
    }));
  };

  // --------------------------------
  // IMAGE MANAGEMENT
  // --------------------------------

  const handleFileSelection = (event) => {
    const files = Array.from(event.target.files || []);

    setSelectedImages(files);
    setUploadError("");
    setUploadNotice("");
  };

  const handleUploadImages = async () => {
    setUploadError("");
    setUploadNotice("");

    if (selectedImages.length === 0) {
      setUploadError("Please select at least one image.");
      return;
    }

    if (formData.images.length + selectedImages.length > MAX_IMAGES) {
      setUploadError(
        `You can have a maximum of ${MAX_IMAGES} images. ` +
          `You already have ${formData.images.length}.`,
      );
      return;
    }

    for (const file of selectedImages) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setUploadError("Only JPG, PNG, WebP, and GIF images are allowed.");
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setUploadError(`${file.name} exceeds the 5 MB limit.`);
        return;
      }
    }

    const body = new FormData();

    selectedImages.forEach((file) => {
      body.append("images", file);
    });

    setUploadingImages(true);

    try {
      const response = await api.post("/products/upload-images", body);

      const uploadedPaths = response.data?.images;

      if (!Array.isArray(uploadedPaths) || uploadedPaths.length === 0) {
        throw new Error("The server did not return any uploaded image paths.");
      }

      const uploadedUrls = uploadedPaths.map(toImageUrl).filter(Boolean);

      setFormData((previous) => {
        const images = [
          ...new Set([...previous.images, ...uploadedUrls]),
        ].slice(0, MAX_IMAGES);

        return {
          ...previous,
          images,
          image: previous.image || images[0] || "",
        };
      });

      setSelectedImages([]);
      setUploadNotice("Images uploaded. Save the product to keep the changes.");
    } catch (error) {
      setUploadError(
        error.response?.data?.message ||
          error.message ||
          "Image upload failed.",
      );
    } finally {
      setUploadingImages(false);
    }
  };

  const removeGalleryImage = (imageToRemove) => {
    setFormData((previous) => {
      const images = previous.images.filter((image) => image !== imageToRemove);

      return {
        ...previous,
        images,
        image: images[0] || "",
      };
    });
  };

  // --------------------------------
  // FORM SUBMISSION
  // --------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!formData.name.trim()) {
      setFormError("Please enter a product name.");
      return;
    }

    if (
      formData.price === "" ||
      !Number.isFinite(Number(formData.price)) ||
      Number(formData.price) < 0
    ) {
      setFormError("Please enter a valid product price.");
      return;
    }

    if (!formData.category) {
      setFormError("Please select a product category.");
      return;
    }

    if (formData.hasSizes) {
      if (formData.sizes.length === 0) {
        setFormError("Please add at least one product size.");
        return;
      }

      const sizeNames = formData.sizes.map((item) =>
        item.size.trim().toLowerCase(),
      );

      if (sizeNames.some((name) => !name)) {
        setFormError("Every size must have a name.");
        return;
      }

      if (new Set(sizeNames).size !== sizeNames.length) {
        setFormError("Each size must be unique.");
        return;
      }

      for (const item of formData.sizes) {
        if (!Number.isInteger(Number(item.stock)) || Number(item.stock) < 0) {
          setFormError(`Enter a valid stock quantity for size ${item.size}.`);
          return;
        }
      }
    } else {
      if (
        formData.stock === "" ||
        !Number.isInteger(Number(formData.stock)) ||
        Number(formData.stock) < 0
      ) {
        setFormError("Please enter a valid stock quantity.");
        return;
      }
    }

    if (!formData.hasSizes) {
      // A non-size product uses its general stock field.
    }

    const colorNames = formData.colors.map((color) =>
      color.name.trim().toLowerCase(),
    );

    if (formData.colors.some((color) => !color.name.trim())) {
      setFormError(
        "Please enter a name for every color, or remove empty colors.",
      );
      return;
    }

    if (new Set(colorNames).size !== colorNames.length) {
      setFormError("Each color must have a unique name.");
      return;
    }

    if (uploadingImages) {
      setFormError("Please wait for image uploading to finish.");
      return;
    }

    const cleanedSizes = formData.hasSizes
      ? formData.sizes.map((item) => ({
          size: item.size.trim(),
          stock: Number(item.stock),
          available: Boolean(item.available) && Number(item.stock) > 0,
        }))
      : [];

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      price: Number(formData.price),

      // When sizes are enabled, stock is the sum of all size quantities.
      stock: formData.hasSizes
        ? cleanedSizes.reduce((total, item) => total + item.stock, 0)
        : Number(formData.stock),

      category: formData.category,
      image: formData.images[0] || formData.image || "",
      images: formData.images,
      colors: formData.colors,

      // Empty array means this product does not use size management.
      sizes: cleanedSizes,
    };

    try {
      await onSave(payload);
    } catch (error) {
      setFormError(
        error.response?.data?.message ||
          error.message ||
          "Unable to save the product.",
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-4xl space-y-6 rounded-2xl bg-white p-5 shadow-sm sm:p-8"
    >
      <div className="border-b border-gray-200 pb-4">
        <h2 className="text-2xl font-bold text-gray-900">
          {product ? "Edit Product" : "Add New Product"}
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Enter product details, manage sizes and stock, upload images, and
          select available colors.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {formError}
        </div>
      )}

      {/* Product name */}
      <div>
        <label
          htmlFor="name"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          Product Name *
        </label>

        <input
          id="name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          required
          maxLength={150}
          placeholder="Enter product name"
          className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="description"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          Description
        </label>

        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows={4}
          placeholder="Describe your product"
          className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {/* Price */}
      <div>
        <label
          htmlFor="price"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          Price (NPR) *
        </label>

        <input
          id="price"
          name="price"
          type="number"
          min="0"
          step="0.01"
          value={formData.price}
          onChange={handleChange}
          required
          placeholder="0.00"
          className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {/* SIZE MANAGEMENT */}
      <section className="space-y-5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Size & Inventory Management
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Manage stock separately for each clothing or shoe size.
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2.5">
            <input
              type="checkbox"
              checked={formData.hasSizes}
              onChange={handleToggleSizes}
              className="h-4 w-4 accent-indigo-600"
            />

            <span className="text-sm font-semibold text-gray-700">
              Enable sizes
            </span>
          </label>
        </div>

        {formData.hasSizes ? (
          <>
            <div>
              <label
                htmlFor="sizeType"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Size category
              </label>

              <select
                id="sizeType"
                value={formData.sizeType}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    sizeType: event.target.value,
                  }))
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-indigo-500"
              >
                <option value="clothing">Clothing sizes</option>
                <option value="shoes">Shoe sizes</option>
                <option value="custom">Custom sizes</option>
              </select>
            </div>

            {formData.sizeType !== "custom" && (
              <div>
                <p className="mb-2 text-sm font-semibold text-gray-700">
                  Standard sizes
                </p>

                <div className="flex flex-wrap gap-2">
                  {sizePresets.map((size) => {
                    const exists = formData.sizes.some(
                      (item) => item.size.toLowerCase() === size.toLowerCase(),
                    );

                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={exists}
                        onClick={() => handleAddSize(size)}
                        className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                          exists
                            ? "cursor-not-allowed border-green-200 bg-green-50 text-green-700"
                            : "border-gray-300 bg-white text-gray-700 hover:border-indigo-500 hover:text-indigo-600"
                        }`}
                      >
                        {exists ? "✓ " : "+ "}
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="customSize"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Add a custom size
              </label>

              <div className="flex gap-2">
                <input
                  id="customSize"
                  type="text"
                  value={customSize}
                  onChange={(event) => setCustomSize(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleAddCustomSize();
                    }
                  }}
                  maxLength={20}
                  placeholder="e.g. 28, 30, Free Size"
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-3 outline-none focus:border-indigo-500"
                />

                <button
                  type="button"
                  onClick={handleAddCustomSize}
                  className="shrink-0 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Size inventory table */}
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-gray-800">
                  Size inventory
                </h4>

                <span className="text-xs text-gray-500">
                  {formData.sizes.length} sizes added
                </span>
              </div>

              {formData.sizes.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center">
                  <p className="text-sm font-medium text-gray-600">
                    No sizes added yet.
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Select standard sizes or add a custom size above.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-4 py-3">Size</th>
                        <th className="px-4 py-3">Stock quantity</th>
                        <th className="px-4 py-3">Available</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {formData.sizes.map((item, index) => (
                        <tr key={`${item.size}-${index}`}>
                          <td className="px-4 py-3">
                            <span className="font-bold text-gray-800">
                              {item.size}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={item.stock}
                              onChange={(event) =>
                                handleUpdateSize(
                                  index,
                                  "stock",
                                  event.target.value,
                                )
                              }
                              aria-label={`Stock quantity for size ${item.size}`}
                              className="w-24 rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-indigo-500"
                            />
                          </td>

                          <td className="px-4 py-3">
                            <label className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={
                                  item.available && Number(item.stock) > 0
                                }
                                disabled={Number(item.stock) <= 0}
                                onChange={(event) =>
                                  handleUpdateSize(
                                    index,
                                    "available",
                                    event.target.checked,
                                  )
                                }
                                aria-label={`Availability for size ${item.size}`}
                                className="h-4 w-4 accent-indigo-600"
                              />

                              <span
                                className={`text-xs font-semibold ${
                                  item.available && Number(item.stock) > 0
                                    ? "text-green-700"
                                    : "text-red-600"
                                }`}
                              >
                                {item.available && Number(item.stock) > 0
                                  ? "Available"
                                  : "Unavailable"}
                              </span>
                            </label>
                          </td>

                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveSize(index)}
                              className="rounded-md px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Total stock */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-100 bg-white p-4">
              <div>
                <p className="text-sm font-semibold text-gray-700">
                  Total product stock
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Automatically calculated from all sizes.
                </p>
              </div>

              <strong className="text-2xl font-bold text-indigo-600">
                {totalSizeStock}
              </strong>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              Size management is disabled. This product will use general stock
              instead.
            </p>

            <label
              htmlFor="stock"
              className="block text-sm font-semibold text-gray-700"
            >
              Stock Quantity *
            </label>

            <input
              id="stock"
              name="stock"
              type="number"
              min="0"
              step="1"
              value={formData.stock}
              onChange={handleChange}
              required
              placeholder="0"
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        )}
      </section>

      {/* Category */}
      <div>
        <label
          htmlFor="category"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          Category *
        </label>

        <select
          id="category"
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          <option value="">Select a category</option>

          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name || category.title}
            </option>
          ))}
        </select>
      </div>

      {/* Product colors */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-gray-800">
              Product Colors
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Add any colors available for this specific product.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddColor}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Add Color
          </button>
        </div>

        {formData.colors.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">
            <p className="text-sm text-gray-500">No colors added yet.</p>

            <p className="mt-1 text-xs text-gray-400">
              Click "Add Color" to create custom color options.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {formData.colors.map((color, index) => (
              <div
                key={index}
                className="rounded-xl border border-gray-200 p-4 sm:p-5"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h4 className="font-semibold text-gray-800">
                    Color {index + 1}
                  </h4>

                  <button
                    type="button"
                    onClick={() => handleRemoveColor(index)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`color-name-${index}`}
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Color Name *
                    </label>

                    <input
                      id={`color-name-${index}`}
                      type="text"
                      value={color.name}
                      onChange={(event) =>
                        handleUpdateColor(index, "name", event.target.value)
                      }
                      maxLength={60}
                      placeholder="e.g. Midnight Blue"
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`color-hex-${index}`}
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Choose Color
                    </label>

                    <div className="flex items-center gap-3 rounded-lg border border-gray-300 p-2">
                      <input
                        id={`color-hex-${index}`}
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(color.hex || "")
                            ? color.hex
                            : "#9CA3AF"
                        }
                        onChange={(event) =>
                          handleUpdateColor(index, "hex", event.target.value)
                        }
                        aria-label={`Choose color for option ${index + 1}`}
                        className="h-10 w-14 cursor-pointer rounded border-0 bg-transparent"
                      />

                      <span className="text-sm font-medium uppercase text-gray-600">
                        {color.hex}
                      </span>

                      <span
                        className="ml-auto h-7 w-7 rounded-full border border-gray-300"
                        style={{ backgroundColor: color.hex }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor={`color-image-${index}`}
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Product Image for {color.name || `Color ${index + 1}`}
                  </label>

                  <select
                    id={`color-image-${index}`}
                    value={color.image || ""}
                    onChange={(event) =>
                      handleUpdateColor(index, "image", event.target.value)
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 outline-none focus:border-indigo-500"
                  >
                    <option value="">Use default product image</option>

                    {formData.images.map((image, imageIndex) => (
                      <option key={`${image}-${imageIndex}`} value={image}>
                        Product Image {imageIndex + 1}
                      </option>
                    ))}
                  </select>

                  {color.image && (
                    <img
                      src={toImageUrl(color.image)}
                      alt={`${color.name || "Product"} color preview`}
                      className="mt-3 h-32 w-32 rounded-lg border border-gray-200 bg-white object-contain p-2"
                    />
                  )}

                  {!color.image && (
                    <p className="mt-2 text-xs text-gray-500">
                      Upload product images below first, then assign one to this
                      color.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Product images */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-gray-800">
            Product Images
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Upload up to {MAX_IMAGES} images. JPG, PNG, WebP, or GIF; maximum 5
            MB per image.
          </p>
        </div>

        <div>
          <label
            htmlFor="product-images"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Choose Images
          </label>

          <input
            id="product-images"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={handleFileSelection}
            className="block w-full rounded-lg border border-gray-300 p-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
          />

          {selectedImages.length > 0 && (
            <p className="mt-2 text-sm text-gray-600">
              {selectedImages.length} file(s) selected:{" "}
              {selectedImages.map((file) => file.name).join(", ")}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleUploadImages}
          disabled={
            uploadingImages ||
            selectedImages.length === 0 ||
            formData.images.length + selectedImages.length > MAX_IMAGES
          }
          className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploadingImages ? "Uploading..." : "Upload Images"}
        </button>

        {uploadError && (
          <p role="alert" className="text-sm text-red-600">
            {uploadError}
          </p>
        )}

        {uploadNotice && (
          <p role="status" className="text-sm text-green-700">
            {uploadNotice}
          </p>
        )}

        {formData.images.length > 0 && (
          <div>
            <p className="mb-3 text-sm font-semibold text-gray-700">
              Uploaded Images ({formData.images.length}/{MAX_IMAGES})
            </p>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
              {formData.images.map((image, index) => (
                <div
                  key={`${image}-${index}`}
                  className="relative overflow-hidden rounded-xl border border-gray-200"
                >
                  <img
                    src={image}
                    alt={`Product ${index + 1}`}
                    className="h-32 w-full object-contain p-2"
                  />

                  {index === 0 && (
                    <span className="absolute left-2 top-2 rounded bg-indigo-600 px-2 py-1 text-xs font-semibold text-white">
                      Main
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => removeGalleryImage(image)}
                    aria-label={`Remove image ${index + 1}`}
                    className="absolute right-2 top-2 rounded-full bg-red-600 px-2 py-1 text-xs font-bold text-white hover:bg-red-700"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Form actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving || uploadingImages}
          className="rounded-lg border border-gray-300 px-6 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving || uploadingImages}
          className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : product ? "Update Product" : "Create Product"}
        </button>
      </div>
    </form>
  );
}

export default ProductForm;
