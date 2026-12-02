import Order from "../models/Order.js";

export const getSalesAnalytics = async (req, res) => {
  try {
    const period = req.query.period || "7days";

    const now = new Date();
    const startDate = new Date(now);

    if (period === "30days") {
      startDate.setDate(startDate.getDate() - 29);
    } else if (period === "12months") {
      startDate.setMonth(startDate.getMonth() - 11);
      startDate.setDate(1);
    } else {
      startDate.setDate(startDate.getDate() - 6);
    }

    if (period !== "7days" && period !== "30days" && period !== "12months") {
      return res.status(400).json({
        success: false,
        message: "Invalid sales analytics period.",
      });
    }

    startDate.setHours(0, 0, 0, 0);

    const matchDate = {
      createdAt: { $gte: startDate, $lte: now },
      status: { $ne: "cancelled" },
    };

    const [dailyData, orderStats, deliveredStats] = await Promise.all([
      Order.aggregate([
        { $match: matchDate },
        {
          $group: {
            _id:
              period === "12months"
                ? {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" },
                  }
                : {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" },
                    day: { $dayOfMonth: "$createdAt" },
                  },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Order.aggregate([
        { $match: matchDate },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            ...matchDate,
            status: "delivered",
          },
        },
        {
          $group: {
            _id: null,
            deliveredOrders: { $sum: 1 },
            deliveredRevenue: { $sum: "$totalAmount" },
          },
        },
      ]),
    ]);

    const dateKey = (date) =>
      period === "12months"
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
        : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    const dataMap = new Map(
      dailyData.map((entry) => {
        const { year, month, day } = entry._id;
        const date = new Date(year, month - 1, day || 1);

        return [
          dateKey(date),
          {
            revenue: entry.revenue,
            orders: entry.orders,
          },
        ];
      }),
    );

    const chartData = [];
    const cursor = new Date(startDate);

    while (cursor <= now) {
      const key = dateKey(cursor);
      const values = dataMap.get(key) || {
        revenue: 0,
        orders: 0,
      };

      chartData.push({
        date: key,
        label:
          period === "12months"
            ? cursor.toLocaleDateString("en", {
                month: "short",
                year: "2-digit",
              })
            : cursor.toLocaleDateString("en", {
                day: "numeric",
                month: "short",
              }),
        revenue: values.revenue,
        orders: values.orders,
      });

      if (period === "12months") {
        cursor.setMonth(cursor.getMonth() + 1);
      } else {
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const stats = orderStats[0] || {
      totalOrders: 0,
      totalRevenue: 0,
    };

    const delivered = deliveredStats[0] || {
      deliveredOrders: 0,
      deliveredRevenue: 0,
    };

    res.json({
      success: true,
      period,
      chartData,
      summary: {
        totalOrders: stats.totalOrders,
        totalRevenue: stats.totalRevenue,
        averageOrderValue:
          stats.totalOrders > 0 ? stats.totalRevenue / stats.totalOrders : 0,
        deliveredOrders: delivered.deliveredOrders,
        deliveredRevenue: delivered.deliveredRevenue,
      },
    });
  } catch (error) {
    console.error("Sales analytics error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load sales analytics.",
    });
  }
};
