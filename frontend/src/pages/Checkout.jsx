import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useCart } from "../context/CartContext";
import { createOrder } from "../services/orderService";

const formatNPR = (amount) =>
  new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(amount ?? 0);

function getCheckoutItemKey(item) {
  const productId = item?._id || item?.id || "unknown";
  const color = item?.selectedColor?.name || "";
  const size = item?.selectedSize || "";

  return `${productId}-${color}-${size}`;
}

export default function Checkout() {
  const navigate = useNavigate();
  const { cartItems = [], cartTotal, clearCart } = useCart();

  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login", {
        replace: true,
        state: { from: { pathname: "/checkout" } },
      });
    }
  }, [navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (safeCartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    // Prevent submitting a size-based product without a selected size.
    const missingSize = safeCartItems.find(
      (item) =>
        Array.isArray(item.sizes) &&
        item.sizes.length > 0 &&
        !item.selectedSize,
    );

    if (missingSize) {
      setError(`Please select a size for ${missingSize.name}.`);
      return;
    }

    setLoading(true);

    try {
      const orderData = {
        items: safeCartItems.map((item) => ({
          productId: item._id || item.id,
          quantity: Number(item.quantity),
          size: item.selectedSize || null,
        })),
        shippingAddress: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          address: formData.address.trim(),
          city: formData.city.trim(),
        },
        paymentMethod: "COD",
      };

      const result = await createOrder(orderData);

      if (!result?.order) {
        throw new Error("The server did not return the created order.");
      }

      clearCart();
      setPlacedOrder(result.order);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to place your order. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (placedOrder) {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-800">
        <Navbar />

        <section className="mx-auto flex max-w-7xl justify-center px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-4xl font-bold text-emerald-700">
              ✓
            </div>

            <h1 className="mt-5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Order placed successfully!
            </h1>

            <p className="mt-2 text-slate-500">
              Thank you for shopping with Shopora.
            </p>

            <div className="mt-7 space-y-4 rounded-xl bg-slate-50 p-5 text-left">
              <div>
                <span className="text-sm text-slate-500">Order ID</span>
                <p className="mt-1 break-all font-semibold text-slate-900">
                  {placedOrder._id}
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-4">
                <span className="text-sm text-slate-500">Total</span>
                <strong className="text-lg text-indigo-700">
                  {formatNPR(placedOrder.totalAmount)}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-slate-500">Payment</span>
                <span className="font-medium text-slate-800">
                  Cash on Delivery
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-slate-500">Status</span>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold capitalize text-amber-800">
                  {placedOrder.status ?? "Pending"}
                </span>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                to={`/orders/${placedOrder._id}`}
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                View Order
              </Link>

              <Link
                to="/shop"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8">
          <Link
            to="/cart"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
          >
            <span aria-hidden="true">←</span> Back to Cart
          </Link>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Checkout
          </h1>

          <p className="mt-2 text-slate-500">
            Enter your delivery details to complete your order.
          </p>
        </div>

        {safeCartItems.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm">
            <div className="text-5xl">🛒</div>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Your cart is empty
            </h2>

            <p className="mt-2 text-slate-500">
              Add some products before proceeding to checkout.
            </p>

            <Link
              to="/shop"
              className="mt-6 inline-flex rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              Browse Products
            </Link>
          </section>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-5">
            <form
              onSubmit={handleSubmit}
              className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 lg:col-span-3"
            >
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Delivery Information
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Where should we deliver your order?
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="fullName"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Full Name
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="phone"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Phone Number
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  maxLength={20}
                  autoComplete="tel"
                  placeholder="Enter your phone number"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="address"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Delivery Address
                </label>

                <textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                  maxLength={300}
                  autoComplete="street-address"
                  rows={3}
                  placeholder="Street, area, or landmark"
                  className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="city"
                  className="block text-sm font-semibold text-slate-700"
                >
                  City
                </label>

                <input
                  id="city"
                  name="city"
                  type="text"
                  value={formData.city}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  autoComplete="address-level2"
                  placeholder="Enter your city"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-xl">
                    💵
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Cash on Delivery
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Pay when your order arrives. No online payment is required
                      at checkout.
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <p
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || safeCartItems.length === 0}
                className="flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Placing Order..." : "Place Order"}
              </button>

              <p className="text-center text-xs text-slate-500">
                Your final total is calculated by the server using current
                product prices.
              </p>
            </form>

            <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-6 lg:col-span-2">
              <h2 className="text-xl font-bold text-slate-900">Your Order</h2>

              <p className="mt-1 text-sm text-slate-500">
                {safeCartItems.length} product type
                {safeCartItems.length === 1 ? "" : "s"}
              </p>

              <div className="mt-6 divide-y divide-slate-100">
                {safeCartItems.map((item) => (
                  <div
                    className="flex items-start gap-3 py-4 first:pt-0"
                    key={getCheckoutItemKey(item)}
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name || "Product"}
                          loading="lazy"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-2xl">🛍️</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-slate-800">
                        {item.name}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Qty: {item.quantity}
                      </p>

                      {item.selectedSize && (
                        <p className="mt-1 text-sm text-slate-600">
                          Size: {item.selectedSize}
                        </p>
                      )}

                      {item.selectedColor?.name && (
                        <p className="mt-1 text-sm text-slate-600">
                          Color: {item.selectedColor.name}
                        </p>
                      )}
                    </div>

                    <span className="shrink-0 text-sm font-bold text-slate-900">
                      {formatNPR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-5">
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-semibold text-slate-800">
                    {formatNPR(cartTotal)}
                  </span>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">Delivery</span>
                  <span className="text-right text-slate-500">
                    Confirmed by shop
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-4">
                  <span className="font-bold text-slate-900">Cart Total</span>
                  <strong className="text-xl font-extrabold text-indigo-700">
                    {formatNPR(cartTotal)}
                  </strong>
                </div>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500">
                This is an estimate based on your cart. The backend calculates
                the actual order total before saving the order.
              </p>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
