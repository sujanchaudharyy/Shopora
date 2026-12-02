import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import api from "../services/api";

const formatMoney = (amount) => {
  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return parsedDate.toLocaleString("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getStatusStyle = (status) => {
  const styles = {
    pending: "bg-yellow-100 text-yellow-800",
    processing: "bg-blue-100 text-blue-800",
    shipped: "bg-purple-100 text-purple-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  return (
    styles[String(status || "").toLowerCase()] || "bg-gray-100 text-gray-700"
  );
};

const InfoRow = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 border-b border-gray-100 py-3 last:border-0">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="break-words text-right text-sm font-semibold text-gray-800">
      {value || "N/A"}
    </span>
  </div>
);

const DetailCard = ({ title, children }) => (
  <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
    <h2 className="mb-4 text-lg font-bold text-gray-900">{title}</h2>
    {children}
  </section>
);

const OrderProgress = ({ status }) => {
  const steps = ["pending", "processing", "shipped", "delivered"];
  const currentStatus = String(status || "pending").toLowerCase();

  if (currentStatus === "cancelled") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4">
        <p className="font-semibold text-red-700">Order cancelled</p>
        <p className="mt-1 text-sm text-red-600">
          This order has been cancelled.
        </p>
      </div>
    );
  }

  const currentIndex = steps.indexOf(currentStatus);
  const activeIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-5 text-lg font-bold text-gray-900">Order Tracking</h2>

      <div className="grid grid-cols-4 gap-2">
        {steps.map((step, index) => {
          const completed = index <= activeIndex;

          return (
            <div key={step} className="text-center">
              <div
                className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                  completed
                    ? "bg-green-600 text-white"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {completed ? "✓" : index + 1}
              </div>

              <p
                className={`text-xs capitalize sm:text-sm ${
                  completed ? "font-semibold text-green-700" : "text-gray-500"
                }`}
              >
                {step}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login", {
          replace: true,
          state: { from: { pathname: `/orders/${id}` } },
        });
        return;
      }

      const response = await api.get(`/orders/${id}`);

      const orderData = response?.data?.order ?? response?.data;

      if (!orderData || !orderData._id) {
        throw new Error("Order details could not be found.");
      }

      setOrder(orderData);
    } catch (err) {
      const status = err.response?.status;

      if (status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", {
          replace: true,
          state: { from: { pathname: `/orders/${id}` } },
        });
        return;
      }

      if (status === 403 || status === 404) {
        setError(
          status === 403
            ? "You are not authorized to view this order."
            : "Order not found.",
        );
        return;
      }

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load order details. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loading />
        </div>
      </>
    );
  }

  if (error || !order) {
    return (
      <>
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-12">
          <ErrorMessage message={error || "Order not found."} />

          <div className="mt-6 text-center">
            <Link
              to="/orders"
              className="font-semibold text-blue-600 hover:text-blue-800"
            >
              Back to My Orders
            </Link>
          </div>
        </main>
      </>
    );
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const shippingAddress = order.shippingAddress || {};
  const status = String(order.status || "pending").toLowerCase();

  const calculatedTotal = items.reduce((total, item) => {
    const price = Number(item.price) || 0;
    const quantity = Number(item.quantity) || 0;
    return total + price * quantity;
  }, 0);

  const totalAmount =
    order.totalAmount !== undefined
      ? Number(order.totalAmount)
      : calculatedTotal;

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-gray-50 px-4 py-8">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Link
                to="/orders"
                className="mb-2 inline-block text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                ← Back to My Orders
              </Link>

              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Order Details
              </h1>

              <p className="mt-1 break-all text-sm text-gray-500">
                Order ID: {order._id}
              </p>
            </div>

            <span
              className={`w-fit rounded-full px-4 py-2 text-sm font-bold capitalize ${getStatusStyle(
                status,
              )}`}
            >
              {status}
            </span>
          </div>

          {/* Order summary */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Order Date</p>
              <p className="mt-2 font-bold text-gray-900">
                {formatDate(order.createdAt)}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Total Amount</p>
              <p className="mt-2 text-xl font-bold text-gray-900">
                {formatMoney(totalAmount)}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Payment Method</p>
              <p className="mt-2 font-bold text-gray-900">
                {order.paymentMethod || "Cash on Delivery"}
              </p>
            </div>
          </div>

          {/* Tracking */}
          <div className="mb-6">
            <OrderProgress status={status} />
          </div>

          {/* Products Ordered */}
          <div className="mb-6">
            <DetailCard title="Products Ordered">
              {items.length === 0 ? (
                <p className="py-4 text-sm text-gray-500">
                  No products found in this order.
                </p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {items.map((item, index) => {
                    const product = item.product || {};

                    const name =
                      item.name ||
                      item.productName ||
                      product.name ||
                      "Product";

                    const image =
                      item.image ||
                      item.imageUrl ||
                      product.image ||
                      product.imageUrl;

                    const price = Number(item.price) || 0;
                    const quantity = Number(item.quantity) || 0;

                    return (
                      <article
                        key={item._id || product._id || `${name}-${index}`}
                        className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100">
                          {image ? (
                            <img
                              src={image}
                              alt={name}
                              loading="lazy"
                              className="h-full w-full object-contain"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <span className="text-xs text-gray-400">
                              No image
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="break-words font-bold text-gray-900">
                            {name}
                          </h3>

                          <p className="mt-1 text-sm text-gray-500">
                            Quantity: {quantity}
                          </p>

                          {item.size && (
                            <p className="mt-1 text-sm font-semibold text-gray-700">
                              Size: {item.size}
                            </p>
                          )}

                          {item.color && (
                            <p className="mt-1 text-sm text-gray-600">
                              Color:{" "}
                              {typeof item.color === "object"
                                ? item.color.name
                                : item.color}
                            </p>
                          )}

                          <p className="mt-2 text-sm text-gray-600">
                            {formatMoney(price)} each
                          </p>
                        </div>

                        <p className="shrink-0 font-bold text-gray-900 sm:text-right">
                          {formatMoney(price * quantity)}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </DetailCard>
          </div>

          {/* Shipping and Payment */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <DetailCard title="Shipping Address">
              <InfoRow label="Full Name" value={shippingAddress.fullName} />

              <InfoRow label="Phone" value={shippingAddress.phone} />

              <InfoRow label="Address" value={shippingAddress.address} />

              <InfoRow label="City" value={shippingAddress.city} />

              {shippingAddress.country && (
                <InfoRow label="Country" value={shippingAddress.country} />
              )}
            </DetailCard>

            <DetailCard title="Payment Summary">
              <InfoRow label="Subtotal" value={formatMoney(calculatedTotal)} />

              <InfoRow
                label="Payment Method"
                value={order.paymentMethod || "Cash on Delivery"}
              />

              <InfoRow
                label="Payment Status"
                value={order.paymentStatus || "Pending"}
              />

              <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-4">
                <span className="font-bold text-gray-900">Total</span>

                <span className="text-xl font-bold text-gray-900">
                  {formatMoney(totalAmount)}
                </span>
              </div>
            </DetailCard>
          </div>

          {/* Footer */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/orders"
              className="rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-700"
            >
              My Orders
            </Link>

            <Link
              to="/shop"
              className="rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

export default OrderDetails;
