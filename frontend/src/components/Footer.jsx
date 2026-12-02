import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api.js";

export default function Footer() {
  const [categories, setCategories] = useState([]);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  // Fetch actual categories from the backend.
  useEffect(() => {
    let cancelled = false;

    async function fetchCategories() {
      try {
        const response = await api.get("/categories");
        const data = response?.data ?? response;

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.categories)
            ? data.categories
            : Array.isArray(data?.data)
              ? data.data
              : Array.isArray(data?.data?.categories)
                ? data.data.categories
                : [];

        if (!cancelled) {
          setCategories(list);
        }
      } catch (error) {
        console.error("Failed to load footer categories:", error);
      }
    }

    fetchCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  function getCategoryName(category) {
    if (typeof category === "string") return category;

    return category?.name || category?.title || category?.description || "";
  }

  function getCategoryLink(category) {
    const id = category?._id || category?.id;

    if (!id) {
      return "/shop";
    }

    return `/shop?category=${encodeURIComponent(String(id))}`;
  }

  function handleSubscribe(event) {
    event.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    // Frontend demo only. This does not save emails to the database.
    setMessage("Thank you for subscribing!");
    setEmail("");
  }

  const footerLinks = {
    Explore: [
      { name: "Home", path: "/home" },
      { name: "Shop All", path: "/shop" },
      { name: "My Cart", path: "/cart" },
      { name: "My Orders", path: "/orders" },
    ],
    "Customer Support": [
      { name: "Contact Us", path: "/contact" },
      { name: "FAQs", path: "/faq" },
      { name: "Shipping Policy", path: "/shipping-policy" },
      { name: "Return Policy", path: "/return-policy" },
    ],
  };

  return (
    <footer className="bg-[#111111] text-white">
      {/* Newsletter */}
      <section className="border-b border-gray-800">
        <div className="mx-auto flex max-w-7xl justify-center px-5 py-16 md:px-8">
          <div className="w-full max-w-2xl text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-orange-500">
              Stay Connected
            </p>

            <h2 className="text-2xl font-bold sm:text-3xl">
              Get the latest from Shopora
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-400">
              Subscribe to our newsletter for new arrivals, special offers,
              product updates, and shopping inspiration.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mx-auto mt-7 flex w-full max-w-xl overflow-hidden rounded-full border border-gray-600 bg-[#1c1c1c] p-1.5 focus-within:border-orange-500"
            >
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setMessage("");
                }}
                placeholder="Enter your email address"
                aria-label="Email address"
                required
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500"
              />

              <button
                type="submit"
                className="shrink-0 rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                Subscribe
              </button>
            </form>

            {message && (
              <p role="status" className="mt-3 text-sm text-orange-400">
                {message}
              </p>
            )}

            <p className="mt-3 text-xs text-gray-500">
              By subscribing, you agree to receive Shopora updates.
            </p>
          </div>
        </div>
      </section>

      {/* Footer links */}
      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-5 py-14 sm:grid-cols-2 md:grid-cols-4 md:px-8">
        {/* Brand */}
        <div className="col-span-2 md:col-span-1">
          <Link to="/home" className="text-3xl font-extrabold">
            Shop<span className="text-orange-500">ora</span>
          </Link>

          <p className="mt-4 max-w-xs text-sm leading-7 text-gray-400">
            Your trusted destination for quality products and a better shopping
            experience.
          </p>

          <div className="mt-6 flex gap-4">
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="text-gray-400 transition hover:text-orange-500"
            >
              Facebook
            </a>

            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="text-gray-400 transition hover:text-orange-500"
            >
              Instagram
            </a>
          </div>
        </div>

        {/* Explore */}
        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider">
            Explore
          </h3>

          <ul className="space-y-3">
            {footerLinks.Explore.map((link) => (
              <li key={link.name}>
                <Link
                  to={link.path}
                  className="text-sm text-gray-400 transition hover:text-orange-500"
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Dynamic categories */}
        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider">
            Category
          </h3>

          <ul className="space-y-3">
            {categories.length > 0 ? (
              categories.map((category) => {
                const name = getCategoryName(category);
                const id = category?._id || category?.id;

                if (!name) return null;

                return (
                  <li key={id || name}>
                    <Link
                      to={getCategoryLink(category)}
                      className="text-sm text-gray-400 transition hover:text-orange-500"
                    >
                      {name}
                    </Link>
                  </li>
                );
              })
            ) : (
              <li className="text-sm text-gray-500">
                No categories available.
              </li>
            )}
          </ul>
        </div>

        {/* Customer Support */}
        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider">
            Customer Support
          </h3>

          <ul className="space-y-3">
            {footerLinks["Customer Support"].map((link) => (
              <li key={link.name}>
                <Link
                  to={link.path}
                  className="text-sm text-gray-400 transition hover:text-orange-500"
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Benefits */}
      <section className="border-t border-gray-800">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 py-8 text-center sm:grid-cols-3 md:px-8">
          <div>
            <h4 className="text-sm font-semibold">Quality Products</h4>
            <p className="mt-2 text-xs text-gray-500">
              Products selected for you
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Secure Shopping</h4>
            <p className="mt-2 text-xs text-gray-500">
              A simple shopping experience
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Customer Support</h4>
            <p className="mt-2 text-xs text-gray-500">We're here to help</p>
          </div>
        </div>
      </section>

      {/* Copyright */}
      <section className="border-t border-gray-800">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-center text-xs text-gray-500 sm:flex-row sm:text-left md:px-8">
          <p>© {new Date().getFullYear()} Shopora. All rights reserved.</p>

          <p>Designed with care by Shopora.</p>
        </div>
      </section>
    </footer>
  );
}
