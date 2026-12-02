import Product from "../models/Product.js";
import Category from "../models/Category.js";
import User from "../models/User.js";
import Order from "../models/Order.js";

// GET /api/admin/dashboard
export const getAdminDashboard = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [
      totalProducts,
      activeProducts,
      totalCategories,
      totalUsers,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      revenueResult,
      recentOrders,
      ordersByStatus,
      dailyAnalytics,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Category.countDocuments(),
      User.countDocuments({ role: { $ne: "admin" } }),
      Order.countDocuments(),
      Order.countDocuments({ status: "pending" }),
      Order.countDocuments({ status: "delivered" }),

      // Exclude cancelled orders from revenue
      Order.aggregate([
        {
          $match: {
            status: { $ne: "cancelled" },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
          },
        },
      ]),

      Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // Number of orders in each status
      Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Orders and revenue by day for the last 7 calendar days
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
            status: { $ne: "cancelled" },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
              },
            },
            orders: { $sum: 1 },
            revenue: { $sum: "$totalAmount" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.status(200).json({
      stats: {
        totalProducts,
        activeProducts,
        totalCategories,
        totalUsers,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        totalRevenue: revenueResult[0]?.total ?? 0,
      },
      recentOrders,
      ordersByStatus,
      dailyAnalytics,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      message: "Unable to load dashboard statistics.",
    });
  }
};

// GET /api/admin/users
export const getAdminUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ users });
  } catch (error) {
    console.error("Admin users error:", error);

    return res.status(500).json({
      message: "Unable to load users.",
    });
  }
};