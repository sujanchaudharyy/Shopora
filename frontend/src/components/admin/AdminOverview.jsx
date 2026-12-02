import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../services/api.js";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-NP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const statusStyles = {
  pending: "bg-amber-100 text-amber-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
};

function StatCard({ title, value, subtitle, icon, color }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
            {value}
          </h2>
          <p className="mt-2 text-xs text-gray-500">{subtitle}</p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl ${color}`}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function AdminOverview() {
  const [dashboard, setDashboard] = useState({
    stats: {
      totalProducts: 0,
      activeProducts: 0,
      totalCategories: 0,
      totalUsers: 0,
      totalOrders: 0,
      pendingOrders: 0,
      deliveredOrders: 0,
      totalRevenue: 0,
    },
    recentOrders: [],
    ordersByStatus: [],
    dailyAnalytics: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      // const response = await api.get("/admin/dashboard");
      const response = await api.get("/admin/dashboard", {
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
        params: {
          _t: Date.now(),
        },
      });
      const data = response.data;

      setDashboard({
        stats: data.stats || {},
        recentOrders: Array.isArray(data.recentOrders) ? data.recentOrders : [],
        ordersByStatus: Array.isArray(data.ordersByStatus)
          ? data.ordersByStatus
          : [],
        dailyAnalytics: Array.isArray(data.dailyAnalytics)
          ? data.dailyAnalytics
          : [],
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data. Please check your connection and admin login.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const { stats, recentOrders, ordersByStatus, dailyAnalytics } = dashboard;

  // Build seven calendar days, including days with no orders.
  const weeklyData = useMemo(() => {
    const analyticsMap = new Map(
      dailyAnalytics.map((item) => [
        item._id,
        {
          orders: Number(item.orders) || 0,
          revenue: Number(item.revenue) || 0,
        },
      ]),
    );

    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      days.push({
        key,
        label: date.toLocaleDateString("en-US", {
          weekday: "short",
        }),
        ...(analyticsMap.get(key) || {
          orders: 0,
          revenue: 0,
        }),
      });
    }

    return days;
  }, [dailyAnalytics]);

  const maxRevenue = Math.max(...weeklyData.map((day) => day.revenue), 1);

  const statusOrder = [
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ];

  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(statusOrder.map((status) => [status, 0]));

    ordersByStatus.forEach((item) => {
      if (Object.hasOwn(counts, item._id)) {
        counts[item._id] = Number(item.count) || 0;
      }
    });

    return counts;
  }, [ordersByStatus]);

  const totalStatusOrders = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-indigo-600" />
          <p className="mt-4 text-sm text-gray-500">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dashboard heading */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl bg-linear-to-r from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-lg sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-indigo-100">
            SHOPORA ADMINISTRATION
          </p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
            Welcome to your dashboard
          </h2>
          <p className="mt-2 text-sm text-indigo-100">
            Track your store performance, sales, and customer orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className={refreshing ? "animate-spin" : ""}>↻</span>
          {refreshing ? "Refreshing..." : "Refresh Dashboard"}
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="shrink-0 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Summary cards */}
      <section>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900">Store Overview</h3>
          <p className="mt-1 text-sm text-gray-500">
            Current statistics from your store database.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Revenue"
            value={formatCurrency(stats.totalRevenue)}
            subtitle="Excludes cancelled orders"
            icon="Rs"
            color="bg-emerald-100 text-emerald-700"
          />

          <StatCard
            title="Total Orders"
            value={Number(stats.totalOrders || 0).toLocaleString()}
            subtitle={`${stats.pendingOrders || 0} awaiting processing`}
            icon="▤"
            color="bg-blue-100 text-blue-700"
          />

          <StatCard
            title="Total Products"
            value={Number(stats.totalProducts || 0).toLocaleString()}
            subtitle={`${stats.activeProducts || 0} active products`}
            icon="□"
            color="bg-violet-100 text-violet-700"
          />

          <StatCard
            title="Customers"
            value={Number(stats.totalUsers || 0).toLocaleString()}
            subtitle={`${stats.totalCategories || 0} product categories`}
            icon="♙"
            color="bg-amber-100 text-amber-700"
          />
        </div>
      </section>

      {/* Weekly chart and order status */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Weekly Revenue
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Revenue from non-cancelled orders over the last 7 days.
              </p>
            </div>

            <span className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700">
              {formatCurrency(
                weeklyData.reduce((sum, day) => sum + day.revenue, 0),
              )}
            </span>
          </div>

          <div className="mt-8 flex h-56 items-end gap-2 sm:gap-4">
            {weeklyData.map((day) => {
              const barHeight =
                day.revenue > 0
                  ? Math.max((day.revenue / maxRevenue) * 100, 5)
                  : 0;

              return (
                <div
                  key={day.key}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                >
                  <span className="mb-2 max-w-full truncate text-center text-[10px] font-medium text-gray-500 sm:text-xs">
                    {day.revenue > 0 ? formatCurrency(day.revenue) : "—"}
                  </span>

                  <div className="flex h-40 w-full items-end justify-center rounded-t-lg bg-gray-50">
                    <div
                      title={`${day.label}: ${formatCurrency(day.revenue)}`}
                      className="w-full max-w-12 rounded-t-lg bg-indigo-500 transition-all duration-500 hover:bg-indigo-700"
                      style={{ height: `${barHeight}%` }}
                    />
                  </div>

                  <span className="mt-3 text-xs font-medium text-gray-500">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            Daily order value, excluding cancelled orders
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-gray-900">Order Status</h3>
          <p className="mt-1 text-sm text-gray-500">
            Distribution of all orders.
          </p>

          <div className="mt-6 space-y-5">
            {statusOrder.map((status) => {
              const count = statusCounts[status];
              const percentage =
                totalStatusOrders > 0 ? (count / totalStatusOrders) * 100 : 0;

              return (
                <div key={status}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm capitalize text-gray-600">
                      {status}
                    </span>
                    <span className="text-sm font-bold text-gray-900">
                      {count}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        status === "pending"
                          ? "bg-amber-400"
                          : status === "processing"
                            ? "bg-blue-500"
                            : status === "shipped"
                              ? "bg-violet-500"
                              : status === "delivered"
                                ? "bg-emerald-500"
                                : "bg-red-500"
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl bg-gray-50 p-4">
            <p className="text-sm text-gray-500">Delivered orders</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {Number(stats.deliveredOrders || 0).toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      {/* Recent orders */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5 sm:p-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Recent Orders</h3>
            <p className="mt-1 text-sm text-gray-500">
              The latest orders placed in your store.
            </p>
          </div>

          <span className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-600">
            {recentOrders.length} shown
          </span>
        </div>

        {recentOrders.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-4xl">🛍️</div>
            <h4 className="mt-3 font-semibold text-gray-900">No orders yet</h4>
            <p className="mt-1 text-sm text-gray-500">
              Customer orders will appear here when they are placed.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-\[650px\] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {recentOrders.map((order) => (
                  <tr key={order._id} className="transition hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {order.user?.name || "Unknown customer"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {order.user?.email || "No email"}
                      </p>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                      {formatDate(order.createdAt)}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap font-semibold text-gray-900">
                      {formatCurrency(order.totalAmount)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          statusStyles[order.status] ||
                          "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {order.status || "unknown"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminOverview;
