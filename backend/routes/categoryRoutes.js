import express from "express";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import upload from "../middleware/upload.js";

// Import your existing authentication middleware here.
// Use the actual paths and names from your project.

const router = express.Router();

// Public category listing
router.get("/", getCategories);

// Apply your existing protect and adminOnly middleware
// before upload.single("image") on these three routes.
router.post(
  "/",
  /* protect, adminOnly, */ upload.single("image"),
  createCategory,
);
router.put(
  "/:id",
  /* protect, adminOnly, */ upload.single("image"),
  updateCategory,
);
router.delete("/:id", /* protect, adminOnly, */ deleteCategory);

export default router;
