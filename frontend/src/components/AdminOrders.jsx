import { useCallback, useEffect, useState } from "react";
import { getAllOrders, updateOrderStatus } from "../services/adminOrderService";

const statuses = ["pending", "processing", "shipped", "delivered", "cancelled"];

const formatNPR = (amount) =>
  new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  return Number.isNaN(parsedDate.getTime())
    ? "Date unavailable"
    : parsedDate.toLocaleString();
};

const statusStyles = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  processing: "bg-blue-50 text-blue-700 ring-blue-200",
  shipped: "bg-violet-50 text-violet-700 ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
};

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  // Only one order is expanded at a time.
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  const loadOrders = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      setError("");
      setNotice("");

      const data = await getAllOrders();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load orders. Please try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const toggleOrder = (orderId) => {
    setExpandedOrderId((current) => (current === orderId ? null : orderId));
  };

  const handleStatusChange = async (orderId, status) => {
    const previousOrders = orders;

    setError("");
    setNotice("");
    setUpdatingId(orderId);

    // Optimistically update the displayed status.
    setOrders((current) =>
      current.map((order) =>
        order._id === orderId ? { ...order, status } : order,
      ),
    );

    try {
      const result = await updateOrderStatus(orderId, status);

      setOrders((current) =>
        current.map((order) =>
          order._id === orderId
            ? { ...order, ...(result?.order || {}), status }
            : order,
        ),
      );

      setNotice(
        `Order #${orderId.slice(-8).toUpperCase()} updated successfully.`,
      );
    } catch (err) {
      setOrders(previousOrders);

      setError(
        err.response?.data?.message ||
          "Unable to update order status. Please try again.",
      );
    } finally {
      setUpdatingId("");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col items-center gap-2">
          <div
            className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600"
            role="status"
            aria-label="Loading orders"
          />
          <p className="text-xs font-medium text-slate-500">
            Loading customer orders...
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="min-w-0 space-y-3">
      {/* Page heading */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Customer Orders
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click on an order to view its full details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
        >
          <svg
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20 7v5h-5M4 17v-5h5"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5.6 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.4-3"
            />
          </svg>
          {refreshing ? "Refreshing..." : "Refresh Orders"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {/* Success */}
      {notice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700"
        >
          {notice}
        </div>
      )}

      {/* Order count */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Total customer orders
          </p>
          <p className="mt-0.5 text-2xl font-bold text-slate-900">
            {orders.length}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M7 4h10l2 3v13H5V7l2-3Z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 10h6M9 14h6M9 18h3"
            />
          </svg>
        </div>
      </div>

      {/* Empty state */}
      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7 4h10l2 3v13H5V7l2-3Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 10h6M9 14h6"
              />
            </svg>
          </div>

          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No orders yet
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Customer orders will appear here after a purchase is placed.
          </p>

          <button
            type="button"
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Check again
          </button>
        </div>
      ) : (
        /* Order list */
        <div className="space-y-2">
          {orders.map((order) => {
            const isExpanded = expandedOrderId === order._id;

            const isFinal =
              order.status === "delivered" || order.status === "cancelled";

            const currentStatus = statuses.includes(order.status)
              ? order.status
              : "pending";

            return (
              <article
                key={order._id}
                className={`overflow-hidden rounded-xl border bg-white shadow-sm transition ${
                  isExpanded
                    ? "border-indigo-200 shadow-md"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Clickable order summary */}
                <button
                  type="button"
                  onClick={() => toggleOrder(order._id)}
                  aria-expanded={isExpanded}
                  aria-controls={`order-details-${order._id}`}
                  className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition hover:bg-slate-50 sm:px-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* Expand / collapse icon */}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                      <svg
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m6 9 6 6 6-6"
                        />
                      </svg>
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          Order #{order._id.slice(-8).toUpperCase()}
                        </h3>

                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset ${
                            statusStyles[currentStatus] ||
                            "bg-slate-100 text-slate-700 ring-slate-200"
                          }`}
                        >
                          {currentStatus}
                        </span>
                      </div>

                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {isExpanded
                          ? "Click to hide details"
                          : "Click to view full details"}
                      </p>
                    </div>
                  </div>

                  {/* Order total */}
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Order total
                    </p>
                    <p className="text-sm font-bold text-slate-900 sm:text-base">
                      {formatNPR(order.totalAmount)}
                    </p>
                  </div>
                </button>

                {/* Expandable order details */}
                {isExpanded && (
                  <div
                    id={`order-details-${order._id}`}
                    className="space-y-3 border-t border-slate-100 bg-slate-50/40 p-3 sm:p-4"
                  >
                    {/* Order date */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <p className="text-slate-500">
                        Order ID:{" "}
                        <span className="font-medium text-slate-800">
                          {order._id}
                        </span>
                      </p>

                      <p className="text-slate-500">
                        Placed on:{" "}
                        <span className="font-medium text-slate-800">
                          {formatDate(order.createdAt)}
                        </span>
                      </p>
                    </div>

                    {/* Customer and delivery */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {/* Customer */}
                      <div className="rounded-lg border border-slate-200 bg-white p-3">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="8" r="4" />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M4 21a8 8 0 0 1 16 0"
                              />
                            </svg>
                          </span>

                          <h4 className="text-xs font-semibold text-slate-900">
                            Customer
                          </h4>
                        </div>

                        <p className="break-words text-xs font-medium text-slate-800">
                          {order.user?.name || "Customer unavailable"}
                        </p>

                        <p className="mt-1 break-all text-[11px] text-slate-500">
                          {order.user?.email || "No email available"}
                        </p>
                      </div>

                      {/* Delivery address */}
                      <div className="rounded-lg border border-slate-200 bg-white p-3">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
                              />
                              <circle cx="12" cy="10" r="2.5" />
                            </svg>
                          </span>

                          <h4 className="text-xs font-semibold text-slate-900">
                            Delivery Address
                          </h4>
                        </div>

                        <div className="space-y-1 text-[11px] text-slate-600">
                          <p className="font-medium text-slate-800">
                            {order.shippingAddress?.fullName ||
                              "Name unavailable"}
                          </p>

                          <p>
                            {order.shippingAddress?.phone ||
                              "Phone unavailable"}
                          </p>

                          <p className="break-words">
                            {[
                              order.shippingAddress?.address,
                              order.shippingAddress?.city,
                            ]
                              .filter(Boolean)
                              .join(", ") || "Address unavailable"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Products */}
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                        Products ({order.items?.length || 0})
                      </h4>

                      {order.items?.length ? (
                        <div className="divide-y divide-slate-100">
                          {order.items.map((item, index) => (
                            <div
                              key={`${
                                item.product?._id || item.product || "product"
                              }-${index}`}
                              className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <p className="break-words text-xs font-medium text-slate-800">
                                  {item.name || "Product"}
                                </p>

                                <p className="mt-0.5 text-[10px] text-slate-500">
                                  Quantity: {item.quantity} ×{" "}
                                  {formatNPR(item.price)}
                                </p>
                              </div>

                              <p className="text-xs font-semibold text-slate-900 sm:text-right">
                                {formatNPR(
                                  (Number(item.price) || 0) *
                                    (Number(item.quantity) || 0),
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          No product details available.
                        </p>
                      )}
                    </div>

                    {/* Payment and status controls */}
                    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1 text-[11px] text-slate-600">
                        <p>
                          Payment method:{" "}
                          <span className="font-semibold text-slate-900">
                            {order.paymentMethod || "Not specified"}
                          </span>
                        </p>

                        <p>
                          Payment status:{" "}
                          <span className="font-semibold capitalize text-slate-900">
                            {order.paymentStatus || "Not specified"}
                          </span>
                        </p>

                        {isFinal && (
                          <p className="pt-1 text-[10px] text-slate-500">
                            This order has a final status and cannot be changed
                            here.
                          </p>
                        )}
                      </div>

                      <div className="w-full sm:max-w-52">
                        <label
                          htmlFor={`status-${order._id}`}
                          className="mb-1 block text-[11px] font-semibold text-slate-700"
                        >
                          Update order status
                        </label>

                        <select
                          id={`status-${order._id}`}
                          value={currentStatus}
                          disabled={isFinal || updatingId === order._id}
                          onChange={(event) =>
                            handleStatusChange(order._id, event.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </option>
                          ))}
                        </select>

                        {updatingId === order._id && (
                          <p
                            className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-indigo-600"
                            role="status"
                          >
                            <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
                            Updating status...
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Collapse button */}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => toggleOrder(order._id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                      >
                        Close Details
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AdminOrders;
