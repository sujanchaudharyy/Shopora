import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";
import { getMyOrders } from "../services/orderService";
import getErrorMessage from "../utils/getErrorMessage";

const formatNPR = (amount) => {
  const value = Number(amount ?? 0);

  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
};

const formatOrderDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-NP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getStatusStyle = (status) => {
  switch (String(status ?? "").toLowerCase()) {
    case "delivered":
      return "bg-emerald-100 text-emerald-800 ring-emerald-600/20";
    case "cancelled":
      return "bg-red-100 text-red-800 ring-red-600/20";
    case "shipped":
      return "bg-blue-100 text-blue-800 ring-blue-600/20";
    case "processing":
      return "bg-violet-100 text-violet-800 ring-violet-600/20";
    case "pending":
      return "bg-amber-100 text-amber-800 ring-amber-600/20";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-500/20";
  }
};

function getOrdersArray(response) {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.orders)) return data.orders;
  if (Array.isArray(data?.data?.orders)) return data.data.orders;

  return [];
}

export default function OrderHistory() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");

      try {
        const response = await getMyOrders();

        if (signal?.aborted) return;

        setOrders(getOrdersArray(response));
      } catch (err) {
        if (signal?.aborted) return;

        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");

          navigate("/login", {
            replace: true,
            state: { from: { pathname: "/orders" } },
          });

          return;
        }

        setError(
          getErrorMessage(err, "Unable to load your orders. Please try again."),
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [navigate],
  );

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login", {
        replace: true,
        state: { from: { pathname: "/orders" } },
      });
      return;
    }

    const controller = new AbortController();

    loadOrders(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadOrders, navigate]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-indigo-600">
              Your purchases
            </p>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              My Orders
            </h1>

            <p className="mt-2 text-slate-500">
              View your purchases and track their status.
            </p>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 sm:self-auto"
          >
            <span aria-hidden="true">←</span>
            Continue Shopping
          </Link>
        </div>

        {loading && <Loading message="Loading your orders..." />}

        {!loading && error && (
          <ErrorMessage message={error} onRetry={() => loadOrders()} />
        )}

        {!loading && !error && orders.length === 0 && (
          <EmptyState
            title="No orders yet"
            message="Your purchases will appear here after you place an order. Explore our products to find something you love."
            actionLabel="Explore Products"
            actionTo="/shop"
          />
        )}

        {!loading && !error && orders.length > 0 && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Order History</h2>

              <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
                {orders.length} order{orders.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="space-y-5">
              {orders.map((order, index) => {
                const orderId = order._id || order.id;
                const orderKey = String(orderId || `order-${index}`);
                const items = Array.isArray(order.items) ? order.items : [];

                return (
                  <article
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                    key={orderKey}
                  >
                    <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Order number
                        </p>

                        <h2 className="mt-1 break-all text-lg font-extrabold text-slate-900">
                          #
                          {String(orderId || "Unavailable")
                            .slice(-8)
                            .toUpperCase()}
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                          Placed on {formatOrderDate(order.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-bold capitalize ring-1 ring-inset ${getStatusStyle(order.status)}`}
                        >
                          {order.status || "Unknown"}
                        </span>

                        <div className="sm:text-right">
                          <p className="text-xs text-slate-500">Order Total</p>

                          <p className="mt-1 text-lg font-extrabold text-indigo-700">
                            {formatNPR(order.totalAmount)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 sm:px-6">
                      <h3 className="mb-3 text-sm font-bold text-slate-900">
                        Items in this order
                      </h3>

                      {items.length === 0 ? (
                        <p className="py-3 text-sm text-slate-500">
                          No item details are available for this order.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {items.map((item, itemIndex) => {
                            const itemKey = [
                              item.product?._id ||
                                item.product ||
                                item.name ||
                                "item",
                              itemIndex,
                            ].join("-");

                            const quantity = Number(item.quantity ?? 0);
                            const price = Number(item.price ?? 0);
                            const lineTotal =
                              Number.isFinite(quantity) &&
                              Number.isFinite(price)
                                ? quantity * price
                                : 0;

                            return (
                              <div
                                className="flex flex-col gap-2 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                                key={itemKey}
                              >
                                <div className="min-w-0">
                                  <p className="break-words font-semibold text-slate-800">
                                    {item.name ?? "Product"}
                                  </p>

                                  <p className="mt-1 text-sm text-slate-500">
                                    Quantity: {item.quantity ?? 0}
                                  </p>
                                </div>

                                <span className="shrink-0 text-sm font-bold text-slate-900">
                                  {formatNPR(lineTotal)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-4 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                        <p>
                          <span className="text-slate-500">Payment: </span>
                          <span className="font-semibold text-slate-800">
                            {order.paymentMethod ?? "Not specified"}
                          </span>
                        </p>

                        <p>
                          <span className="text-slate-500">
                            Payment status:{" "}
                          </span>
                          <span className="font-semibold capitalize text-slate-800">
                            {order.paymentStatus ?? "Not specified"}
                          </span>
                        </p>
                      </div>

                      {orderId ? (
                        <Link
                          to={`/orders/${orderId}`}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                        >
                          View Details &amp; Track Order
                          <span aria-hidden="true">→</span>
                        </Link>
                      ) : (
                        <span className="text-sm text-slate-500">
                          Order details unavailable
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
