import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

const getUploadedImagePath = (file) =>
  file ? `/uploads/categories/${file.filename}` : "";

const deleteUploadedImage = (imagePath) => {
  if (!imagePath || !imagePath.startsWith("/uploads/categories/")) {
    return;
  }

  const filename = path.basename(imagePath);
  const fullPath = path.resolve("uploads/categories", filename);

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    return res.status(200).json(categories);
  } catch (error) {
    console.error("Get categories error:", error);
    return res.status(500).json({
      message: "Failed to fetch categories",
    });
  }
};

export const createCategory = async (req, res) => {
  try {
    const name = req.body.name?.trim();

    if (!name) {
      if (req.file) deleteUploadedImage(getUploadedImagePath(req.file));

      return res.status(400).json({
        message: "Category name is required",
      });
    }

    const category = await Category.create({
      name,
      description: req.body.description?.trim() || "",
      image: getUploadedImagePath(req.file),
      imageUrl: req.file ? "" : req.body.imageUrl?.trim() || "",
    });

    return res.status(201).json({
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    if (req.file) deleteUploadedImage(getUploadedImagePath(req.file));

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This category already exists",
      });
    }

    console.error("Create category error:", error);
    return res.status(500).json({
      message: "Failed to create category",
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      if (req.file) deleteUploadedImage(getUploadedImagePath(req.file));

      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    const category = await Category.findById(id);

    if (!category) {
      if (req.file) deleteUploadedImage(getUploadedImagePath(req.file));

      return res.status(404).json({
        message: "Category not found",
      });
    }

    const updates = {};

    if (req.body.name !== undefined) {
      const name = req.body.name.trim();

      if (!name) {
        if (req.file) {
          deleteUploadedImage(getUploadedImagePath(req.file));
        }

        return res.status(400).json({
          message: "Category name cannot be empty",
        });
      }

      updates.name = name;
    }

    if (req.body.description !== undefined) {
      updates.description = req.body.description.trim();
    }

    let oldImageToDelete = "";

    if (req.file) {
      // New uploaded file takes priority over the URL.
      updates.image = getUploadedImagePath(req.file);
      updates.imageUrl = "";
      oldImageToDelete = category.image;
    } else if (req.body.imageUrl !== undefined) {
      // Save the supplied external image URL.
      updates.imageUrl = req.body.imageUrl.trim();

      if (updates.imageUrl) {
        updates.image = "";
        oldImageToDelete = category.image;
      }
    } else if (req.body.removeImage === "true") {
      // Remove both image types.
      updates.image = "";
      updates.imageUrl = "";
      oldImageToDelete = category.image;
    }

    Object.assign(category, updates);
    await category.save();

    if (oldImageToDelete) {
      deleteUploadedImage(oldImageToDelete);
    }

    return res.status(200).json({
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    if (req.file) deleteUploadedImage(getUploadedImagePath(req.file));

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This category already exists",
      });
    }

    console.error("Update category error:", error);
    return res.status(500).json({
      message: "Failed to update category",
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    const productExists = await Product.exists({
      category: id,
    });

    if (productExists) {
      return res.status(409).json({
        message: "Cannot delete a category that has products",
      });
    }

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    await category.deleteOne();
    deleteUploadedImage(category.image);

    return res.status(200).json({
      message: "Category deleted successfully",
    });
  } catch (error) {
    console.error("Delete category error:", error);
    return res.status(500).json({
      message: "Failed to delete category",
    });
  }
};
