import express from "express";
import { getSalesAnalytics } from "../controllers/adminSalesController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, adminOnly, getSalesAnalytics);

export default router;
