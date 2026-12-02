import express from "express";
import { protect } from "../middleware/authMiddleware.js";

import {
  getReviewSummary,
  getProductReviews,
  createReview,
  updateReview,
} from "../controllers/reviewController.js";

const router = express.Router();

// Public routes
router.get("/summary", getReviewSummary);
router.get("/product/:productId", getProductReviews);

// Login required
router.post("/product/:productId", protect, createReview);
router.put("/product/:productId", protect, updateReview);

export default router;
