import express from "express";
import { createOrder, getMyOrders, getOrderById } from "../controllers/orderController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
// All order operations require a valid login.
router.post("/", createOrder);

// Keep this route above /:id.
router.get("/my-orders", getMyOrders);

router.get("/:id", getOrderById);

export default router;
