import express from "express";

import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";

import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { upload } from "../config/file.js";

const router = express.Router();

// Get all products
router.get("/", getProducts);

// Upload one product image (admin only)
router.post(
  "/upload-image",
  protect,
  adminOnly,
  upload.single("image"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Image uploaded successfully.",
      image: `/uploads/products/${req.file.filename}`,
    });
  },
);

// Upload multiple product images (admin only)
router.post(
  "/upload-images",
  protect,
  adminOnly,
  upload.array("images", 5),
  (req, res) => {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one image.",
      });
    }

    const images = req.files.map(
      (file) => `/uploads/products/${file.filename}`,
    );

    return res.status(201).json({
      success: true,
      message: "Product images uploaded successfully.",
      images,
    });
  },
);

// Get one product
router.get("/:id", getProductById);

// Create a product (admin only)
router.post("/", protect, adminOnly, createProduct);

// Update a product (admin only)
router.put("/:id", protect, adminOnly, updateProduct);

// Delete a product (admin only)
router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;
