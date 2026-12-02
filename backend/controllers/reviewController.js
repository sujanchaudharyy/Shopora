import mongoose from "mongoose";
import Product from "../models/Product.js";
import Review from "../models/Review.js";

const isValidId = (id) => mongoose.isValidObjectId(id);

// GET /api/reviews/summary
// Returns rating averages for all reviewed products.
export const getReviewSummary = async (req, res) => {
  try {
    const summaries = await Review.aggregate([
      {
        $group: {
          _id: "$product",
          averageRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ]);

    return res.status(200).json({ summaries });
  } catch (error) {
    console.error("Review summary error:", error);
    return res.status(500).json({
      message: "Unable to load product ratings.",
    });
  }
};

// GET /api/reviews/product/:productId
// Public: loads reviews and the product's average rating.
export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isValidId(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const product = await Product.findById(productId).select("_id");

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    const [reviews, summary] = await Promise.all([
      Review.find({ product: productId })
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .lean(),

      Review.aggregate([
        { $match: { product: new mongoose.Types.ObjectId(productId) } },
        {
          $group: {
            _id: "$product",
            averageRating: { $avg: "$rating" },
            reviewCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      reviews,
      averageRating: summary[0]?.averageRating ?? 0,
      reviewCount: summary[0]?.reviewCount ?? 0,
    });
  } catch (error) {
    console.error("Get product reviews error:", error);
    return res.status(500).json({
      message: "Unable to load product reviews.",
    });
  }
};

// POST /api/reviews/product/:productId
// Protected: create one review per customer per product.
export const createReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const { rating, comment } = req.body;

    if (!isValidId(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const numericRating = Number(rating);
    const cleanComment =
      typeof comment === "string" ? comment.trim() : "";

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        message: "Choose a rating from 1 to 5 stars.",
      });
    }

    if (cleanComment.length < 3 || cleanComment.length > 1000) {
      return res.status(400).json({
        message: "Your review must contain 3 to 1000 characters.",
      });
    }

    const product = await Product.findById(productId).select("_id");

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    const review = await Review.create({
      product: productId,
      user: req.user._id,
      rating: numericRating,
      comment: cleanComment,
    });

    await review.populate("user", "name");

    return res.status(201).json({
      message: "Review submitted successfully.",
      review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already reviewed this product. Edit your existing review instead.",
      });
    }

    console.error("Create review error:", error);

    return res.status(500).json({
      message: "Unable to submit your review.",
    });
  }
};

// PUT /api/reviews/product/:productId
// Protected: edit the signed-in customer's existing review.
export const updateReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const { rating, comment } = req.body;

    if (!isValidId(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const numericRating = Number(rating);
    const cleanComment =
      typeof comment === "string" ? comment.trim() : "";

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        message: "Choose a rating from 1 to 5 stars.",
      });
    }

    if (cleanComment.length < 3 || cleanComment.length > 1000) {
      return res.status(400).json({
        message: "Your review must contain 3 to 1000 characters.",
      });
    }

    const review = await Review.findOne({
      product: productId,
      user: req.user._id,
    });

    if (!review) {
      return res.status(404).json({
        message: "Your review for this product was not found.",
      });
    }

    review.rating = numericRating;
    review.comment = cleanComment;

    await review.save();
    await review.populate("user", "name");

    return res.status(200).json({
      message: "Review updated successfully.",
      review,
    });
  } catch (error) {
    console.error("Update review error:", error);

    return res.status(500).json({
      message: "Unable to update your review.",
    });
  }
};
