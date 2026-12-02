import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import Navbar from "../components/Navbar";
import EmptyState from "../components/EmptyState";

function formatPrice(price) {
  const amount = Number(price ?? 0);

  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function getProductId(item) {
  return item?._id || item?.id;
}

function getCartItemKey(item) {
  const productId = getProductId(item) || "unknown";
  const color = item?.selectedColor?.name || "";
  const size = item?.selectedSize || "";

  return `${productId}-${color}-${size}`;
}

function getStockLimit(stock) {
  if (stock === null || stock === undefined || stock === "") {
    return Infinity;
  }

  const value = Number(stock);
  return Number.isFinite(value) ? Math.max(0, value) : Infinity;
}

export default function Cart() {
  const {
    cartItems = [],
    cartCount = 0,
    cartTotal = 0,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const [actionError, setActionError] = useState("");
  const [removingItemKey, setRemovingItemKey] = useState(null);
  const [failedImages, setFailedImages] = useState(() => new Set());

  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];

  const handleQuantityChange = (item, nextQuantity) => {
    setActionError("");

    const productId = getProductId(item);
    const currentQuantity = Number(item.quantity);
    const stockLimit = getStockLimit(item.stock);

    if (!productId) {
      setActionError("This cart item could not be identified.");
      return;
    }

    if (
      !Number.isInteger(nextQuantity) ||
      nextQuantity < 1 ||
      nextQuantity > stockLimit
    ) {
      return;
    }

    if (!Number.isInteger(currentQuantity) || currentQuantity < 1) {
      setActionError(
        "This item's quantity is invalid. Please refresh your cart.",
      );
      return;
    }

    try {
      updateQuantity(item, nextQuantity);
    } catch {
      setActionError("Unable to update the quantity. Please try again.");
    }
  };

  const handleRemove = async (item) => {
    const productId = getProductId(item);
    const itemKey = getCartItemKey(item);

    setActionError("");

    if (!productId) {
      setActionError("This cart item could not be identified.");
      return;
    }

    setRemovingItemKey(itemKey);

    try {
      await removeFromCart(item);
    } catch {
      setActionError("Unable to remove this item. Please try again.");
    } finally {
      setRemovingItemKey(null);
    }
  };

  const handleImageError = (itemKey) => {
    setFailedImages((previous) => {
      const next = new Set(previous);
      next.add(itemKey);
      return next;
    });
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <header className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Your Shopora basket
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Your Shopping Cart
          </h1>

          <p className="mt-2 text-slate-500">
            Review your items before checkout.
          </p>
        </header>

        {actionError && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <p>{actionError}</p>

            <button
              type="button"
              onClick={() => setActionError("")}
              aria-label="Dismiss error"
              className="shrink-0 font-semibold hover:text-red-900"
            >
              ✕
            </button>
          </div>
        )}

        {safeCartItems.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            message="Discover products and add your favorites."
            actionLabel="Continue Shopping"
            actionTo="/shop"
          />
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
            <section
              className="space-y-4 lg:col-span-2"
              aria-label="Shopping cart items"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Cart Items</h2>

                <span className="text-sm text-slate-500">
                  {cartCount} item{cartCount === 1 ? "" : "s"}
                </span>
              </div>

              {safeCartItems.map((item) => {
                const productId = getProductId(item);
                const itemKey = getCartItemKey(item);
                const name = item.name || item.title || "Product";
                const quantity = Number(item.quantity);
                const price = Number(item.price ?? 0);
                const stockLimit = getStockLimit(item.stock);
                const isRemoving = removingItemKey === itemKey;
                const imageFailed = failedImages.has(itemKey);

                const validQuantity =
                  Number.isInteger(quantity) && quantity >= 1;

                const validPrice = Number.isFinite(price) && price >= 0;

                const lineTotal =
                  validQuantity && validPrice ? price * quantity : 0;

                return (
                  <article
                    key={itemKey}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-28">
                      {item.image && !imageFailed ? (
                        <img
                          src={item.image}
                          alt={name}
                          loading="lazy"
                          className="h-full w-full object-contain p-2"
                          onError={() => handleImageError(itemKey)}
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-gray-400">
                          <span className="text-4xl" aria-hidden="true">
                            🛍️
                          </span>
                          <span className="text-xs">No image available</span>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-base font-bold text-slate-900 sm:text-lg">
                        {name}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {formatPrice(price)} each
                      </p>

                      {item.selectedSize && (
                        <p className="mt-2 text-sm font-semibold text-slate-700">
                          Size: {item.selectedSize}
                        </p>
                      )}

                      {item.selectedColor?.name && (
                        <p className="mt-1 text-sm text-slate-600">
                          Color: {item.selectedColor.name}
                        </p>
                      )}

                      <div className="mt-4 inline-flex items-center rounded-lg border border-slate-200">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${name}`}
                          disabled={
                            !validQuantity || quantity <= 1 || isRemoving
                          }
                          onClick={() =>
                            handleQuantityChange(item, quantity - 1)
                          }
                          className="h-9 w-10 rounded-l-lg text-lg font-semibold transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          −
                        </button>

                        <span
                          className="min-w-10 px-2 text-center text-sm font-semibold"
                          aria-live="polite"
                        >
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          aria-label={`Increase quantity of ${name}`}
                          disabled={
                            !validQuantity ||
                            quantity >= stockLimit ||
                            isRemoving
                          }
                          onClick={() =>
                            handleQuantityChange(item, quantity + 1)
                          }
                          className="h-9 w-10 rounded-r-lg text-lg font-semibold transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>

                      {Number.isFinite(stockLimit) &&
                        validQuantity &&
                        quantity >= stockLimit && (
                          <p className="mt-2 text-xs text-amber-700">
                            Maximum available stock reached.
                          </p>
                        )}
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                      <strong className="text-lg font-extrabold text-slate-900">
                        {formatPrice(lineTotal)}
                      </strong>

                      <button
                        type="button"
                        disabled={isRemoving}
                        onClick={() => handleRemove(item)}
                        className="rounded-lg px-2 py-1 text-sm font-semibold text-red-600 transition hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isRemoving ? "Removing..." : "Remove"}
                      </button>
                    </div>
                  </article>
                );
              })}

              <Link
                to="/shop"
                className="inline-flex items-center gap-2 pt-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
              >
                <span aria-hidden="true">←</span>
                Continue Shopping
              </Link>
            </section>

            <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-xl font-bold text-slate-900">
                Order Summary
              </h2>

              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-slate-500">Items ({cartCount})</span>

                  <span className="font-semibold text-slate-800">
                    {formatPrice(cartTotal)}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4 text-sm">
                  <span className="text-slate-500">Delivery</span>

                  <span className="max-w-36 text-right text-xs text-slate-500">
                    Calculated at checkout
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-bold text-slate-900">Subtotal</span>

                    <strong className="text-xl font-extrabold text-indigo-700">
                      {formatPrice(cartTotal)}
                    </strong>
                  </div>
                </div>
              </div>

              <Link
                to="/checkout"
                className="mt-6 flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3.5 text-center font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Proceed to Checkout
                <span className="ml-2" aria-hidden="true">
                  →
                </span>
              </Link>

              <p className="mt-4 text-center text-xs leading-5 text-slate-500">
                Your order total will be verified at checkout.
              </p>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
