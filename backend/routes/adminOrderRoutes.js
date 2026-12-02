import express from "express";
import { getAllOrders, updateOrderStatus } from "../controllers/adminOrderController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/", getAllOrders);
router.patch("/:id/status", updateOrderStatus);

export default router;
