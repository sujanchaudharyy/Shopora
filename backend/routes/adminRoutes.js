import express from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getAdminDashboard, getAdminUsers } from "../controllers/AdminController.js";


const router = express.Router();

router.use(protect, adminOnly);

router.get("/dashboard", getAdminDashboard);
router.get("/users", getAdminUsers);

export default router;
