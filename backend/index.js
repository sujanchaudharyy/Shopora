import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import { dbConnect } from "./config/db.js";

import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminOrderRoutes from "./routes/adminOrderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import adminSalesRoutes from "./routes/adminSalesRoutes.js";
import aiRoutes from "./routes/ai.routes.js";

dotenv.config();

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/ai", aiRoutes);

// Serve product and category images from backend/uploads.
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API status routes.
app.get("/", (req, res) => {
  res.send("Shopora API is running!");
});

// app.get("/api/health", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "Shopora backend is working",
//   });
// });

app.get("/api", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Shopora API",
  });
});

// API routes.
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin/sales", adminSalesRoutes);

// Handle Multer and other request errors.
app.use((err, req, res, next) => {
  if (err?.name === "MulterError") {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    return res.status(status).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : err.message,
    });
  }

  if (err) {
    return res.status(err.status || 400).json({
      success: false,
      message: err.message || "Something went wrong.",
    });
  }

  next();
});

const PORT = process.env.PORT || 8000;

const startServer = async () => {
  try {
    // Connect to MongoDB first
    await dbConnect();

    // Start Express only after successful connection
    app.listen(PORT, () => {
      console.log(`Shopora backend running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();

export default app;
