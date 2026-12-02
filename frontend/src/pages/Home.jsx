import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Navbar from "../components/Navbar";

const API_ORIGIN = "http://localhost:8000";

function getArray(response, key) {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.[key])) return data.data[key];

  return [];
}

function getImageUrl(image) {
  if (!image) return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(image)) {
    return image;
  }

  return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
}

function getCategoryName(category) {
  if (!category) return "Shop";
  if (typeof category === "string") return category;

  return category.name || category.title || category.description || "Shop";
}

function formatPrice(price) {
  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(Number(price || 0));
}

function ProductCard({ product }) {
  const id = product._id || product.id;
  const name = product.name || product.title || "Product";
  const image = getImageUrl(product.image || product.imageUrl);

  return (
    <Link to={`/products/${id}`} className="group block min-w-0 text-gray-900">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-gray-100">
        {image ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400">
            No product image
          </div>
        )}
      </div>

      <div className="pt-4">
        <p className="mb-1 text-xs uppercase tracking-wider text-gray-500">
          {getCategoryName(product.category)}
        </p>

        <h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5 group-hover:text-orange-600 sm:text-base">
          {name}
        </h3>

        <p className="mt-2 font-semibold">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      setLoading(true);
      setError("");

      const results = await Promise.allSettled([
        api.get("/products"),
        api.get("/categories"),
      ]);

      if (!active) return;

      const productResult = results[0];
      const categoryResult = results[1];

      if (productResult.status === "fulfilled") {
        setProducts(getArray(productResult.value, "products"));
      } else {
        setError("Unable to load products. Please try again later.");
        console.error(productResult.reason);
      }

      if (categoryResult.status === "fulfilled") {
        setCategories(getArray(categoryResult.value, "categories"));
      } else {
        console.error(categoryResult.reason);
      }

      setLoading(false);
    }

    loadHomeData().catch((err) => {
      if (active) {
        setError("Unable to load the homepage.");
        setLoading(false);
      }
      console.error(err);
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <Navbar />

      {/* Hero banner */}
      <section className="px-4 py-6 sm:px-8 lg:px-12">
        <div className="relative mx-auto flex min-h-[380px] max-w-7xl items-center overflow-hidden rounded-2xl bg-[#f3f0eb] px-6 py-14 sm:min-h-[460px] sm:px-12 lg:px-20">
          <div className="relative z-10 max-w-xl">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-orange-600">
              Welcome to Shopora
            </p>

            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Find your next favorite.
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-gray-600 sm:text-base">
              Discover everyday essentials, explore new finds, and shop products
              you'll love.
            </p>

            <Link
              to="/shop"
              className="mt-8 inline-flex items-center gap-3 rounded-md bg-black px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Shop all products <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border-[40px] border-white/50 sm:-right-10 sm:h-96 sm:w-96"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 right-20 h-64 w-64 rounded-full bg-orange-200/40 blur-3xl"
          />
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:px-12">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">
              Explore
            </p>

            <h2 className="text-2xl font-bold sm:text-3xl">Shop by category</h2>
          </div>

          <Link
            to="/shop"
            className="shrink-0 text-sm font-semibold underline underline-offset-4 hover:text-orange-600"
          >
            View all
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {categories.slice(0, 8).map((category) => {
              const id = category._id || category.id;
              const name = getCategoryName(category);
              const image = getImageUrl(category.image || category.imageUrl);

              return (
                <Link
                  key={id || name}
                  to={`/shop?category=${encodeURIComponent(id || name)}`}
                  className="group relative flex min-h-32 items-end overflow-hidden rounded-xl bg-gray-100 p-4 sm:min-h-44 sm:p-6"
                >
                  {image && (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-contain transition duration-500 group-hover:scale-105"
                    />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />

                  <div className="relative z-10 flex w-full items-center justify-between gap-2 text-white">
                    <h3 className="font-semibold">{name}</h3>
                    <span aria-hidden="true">↗</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl bg-gray-50 p-6 text-sm text-gray-500">
            {loading ? "Loading categories..." : "No categories available yet."}
          </p>
        )}
      </section>

      {/* Featured products */}
      <section className="bg-gray-50 px-4 py-14 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">
                Handpicked for you
              </p>

              <h2 className="text-2xl font-bold sm:text-3xl">
                Featured products
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Discover products from our collection.
              </p>
            </div>

            <Link
              to="/shop"
              className="shrink-0 text-sm font-semibold underline underline-offset-4 hover:text-orange-600"
            >
              Shop all
            </Link>
          </div>

          {error && (
            <p
              role="alert"
              className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="animate-pulse">
                  <div className="aspect-[4/5] rounded-xl bg-gray-200" />
                  <div className="mt-4 h-4 w-3/4 rounded bg-gray-200" />
                  <div className="mt-3 h-4 w-1/3 rounded bg-gray-200" />
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
              {products.slice(0, 8).map((product) => (
                <ProductCard
                  key={product._id || product.id}
                  product={product}
                />
              ))}
            </div>
          ) : (
            !error && (
              <div className="rounded-xl bg-white p-10 text-center">
                <p className="font-medium">No products to display yet.</p>
                <p className="mt-2 text-sm text-gray-500">
                  Add products through your admin dashboard.
                </p>
              </div>
            )
          )}

          <div className="mt-10 text-center">
            <Link
              to="/shop"
              className="inline-flex items-center justify-center rounded-md border border-black px-7 py-3 text-sm font-semibold transition hover:bg-black hover:text-white"
            >
              Explore all products
            </Link>
          </div>
        </div>
      </section>

      {/* Promotional section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-8 lg:px-12">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#171717] px-6 py-10 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              Your next great find awaits.
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-300">
              Browse the Shopora collection and discover something new.
            </p>
          </div>

          <Link
            to="/shop"
            className="shrink-0 rounded-md bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-orange-500 hover:text-white"
          >
            Start shopping →
          </Link>
        </div>
      </section>
    </main>
  );
}
