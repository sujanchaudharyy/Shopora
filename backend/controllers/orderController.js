import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

export const createOrder = async (req, res) => {
  const { items, shippingAddress, paymentMethod = "COD" } = req.body;

  // Validate the basic request before starting a transaction.
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      message: "Your cart is empty.",
    });
  }

  if (paymentMethod !== "COD") {
    return res.status(400).json({
      message: "Only Cash on Delivery is currently supported.",
    });
  }

  const requiredAddressFields = ["fullName", "phone", "address", "city"];

  if (
    !shippingAddress ||
    requiredAddressFields.some(
      (field) =>
        typeof shippingAddress[field] !== "string" ||
        !shippingAddress[field].trim(),
    )
  ) {
    return res.status(400).json({
      message: "Please provide all delivery address fields.",
    });
  }

  // Validate and combine duplicate product/size combinations.
  const quantities = new Map();

  for (const item of items) {
    const { productId, quantity, size } = item || {};

    if (typeof productId !== "string" || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: "One of the product IDs is invalid.",
      });
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: "Product quantities must be positive whole numbers.",
      });
    }

    if (size !== undefined && size !== null && typeof size !== "string") {
      return res.status(400).json({
        message: "Invalid product size.",
      });
    }

    const selectedSize = size?.trim() || null;

    const key = `${productId}_${selectedSize || "NO_SIZE"}`;
    const existing = quantities.get(key);

    const combinedQuantity = (existing?.quantity || 0) + quantity;

    if (!Number.isSafeInteger(combinedQuantity)) {
      return res.status(400).json({
        message: "Product quantity is too large.",
      });
    }

    quantities.set(key, {
      productId,
      size: selectedSize,
      quantity: combinedQuantity,
    });
  }

  const session = await mongoose.startSession();
  let createdOrder;

  try {
    await session.withTransaction(async () => {
      const orderItems = [];
      let totalAmount = 0;

      for (const { productId, size, quantity } of quantities.values()) {
        const product = await Product.findOne({
          _id: productId,
          isActive: true,
        }).session(session);

        if (!product) {
          throw new Error(
            `Product ${productId} was not found or is unavailable.`,
          );
        }

        let updatedProduct;

        // PRODUCTS WITH SIZE VARIATIONS
        if (product.sizes && product.sizes.length > 0) {
          if (!size) {
            throw new Error(`Please select a size for "${product.name}".`);
          }

          const selectedSize = product.sizes.find(
            (item) => item.size.toLowerCase() === size.toLowerCase(),
          );

          if (!selectedSize) {
            throw new Error(
              `Size "${size}" is not available for "${product.name}".`,
            );
          }

          if (selectedSize.stock < quantity) {
            throw new Error(
              `Not enough stock for "${product.name}" in size ${size}. Available: ${selectedSize.stock}.`,
            );
          }

          // Atomically decrement the selected size's stock.
          updatedProduct = await Product.findOneAndUpdate(
            {
              _id: product._id,
              isActive: true,
              sizes: {
                $elemMatch: {
                  size: selectedSize.size,
                  stock: { $gte: quantity },
                },
              },
            },
            {
              $inc: {
                "sizes.$.stock": -quantity,
                stock: -quantity,
              },
            },
            {
              new: true,
              session,
              runValidators: true,
            },
          );

          if (!updatedProduct) {
            throw new Error(
              `Stock changed while ordering "${product.name}" in size ${size}. Please try again.`,
            );
          }
        } else {
          // PRODUCTS WITHOUT SIZE VARIATIONS
          if (size) {
            throw new Error(`"${product.name}" does not have size variations.`);
          }

          if (product.stock < quantity) {
            throw new Error(
              `Not enough stock for "${product.name}". Available: ${product.stock}.`,
            );
          }

          // Atomically decrement normal product stock.
          updatedProduct = await Product.findOneAndUpdate(
            {
              _id: product._id,
              isActive: true,
              stock: { $gte: quantity },
            },
            {
              $inc: {
                stock: -quantity,
              },
            },
            {
              new: true,
              session,
              runValidators: true,
            },
          );

          if (!updatedProduct) {
            throw new Error(
              `Stock changed while ordering "${product.name}". Please try again.`,
            );
          }
        }

        const lineTotal = product.price * quantity;

        if (!Number.isFinite(lineTotal)) {
          throw new Error("Invalid product price.");
        }

        totalAmount += lineTotal;

        if (!Number.isFinite(totalAmount)) {
          throw new Error("Order total is too large.");
        }

        orderItems.push({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity,
          image: product.image || "",
          ...(size ? { size } : {}),
        });
      }

      const orders = await Order.create(
        [
          {
            user: req.user._id,
            items: orderItems,
            shippingAddress: {
              fullName: shippingAddress.fullName.trim(),
              phone: shippingAddress.phone.trim(),
              address: shippingAddress.address.trim(),
              city: shippingAddress.city.trim(),
            },
            totalAmount,
            paymentMethod: "COD",
          },
        ],
        { session },
      );

      createdOrder = orders[0];
    });

    return res.status(201).json({
      message: "Order placed successfully.",
      order: createdOrder,
    });
  } catch (error) {
    console.error("Create order error:", error);

    const message = error.message?.toLowerCase() || "";

    const isClientError =
      message.includes("not enough stock") ||
      message.includes("not found or is unavailable") ||
      message.includes("stock changed") ||
      message.includes("invalid product price") ||
      message.includes("order total is too large") ||
      message.includes("please select a size") ||
      message.includes("size ") ||
      message.includes("does not have size variations");

    if (isClientError) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Unable to place your order. Please try again.",
    });
  } finally {
    await session.endSession();
  }
};

// GET LOGGED-IN CUSTOMER ORDERS
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get my orders error:", error);

    return res.status(500).json({
      message: "Unable to retrieve your orders.",
    });
  }
};

// GET ONE ORDER BELONGING TO THE LOGGED-IN CUSTOMER
export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    // Allow access only to the owner of this order.
    if (String(order.user) !== String(req.user._id)) {
      return res.status(403).json({
        message: "You are not allowed to view this order.",
      });
    }

    return res.status(200).json({
      order,
    });
  } catch (error) {
    console.error("Get order details error:", error);

    return res.status(500).json({
      message: "Unable to load order details.",
    });
  }
};
