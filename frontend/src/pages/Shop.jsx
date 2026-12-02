import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getProducts } from "../services/productService";

import Navbar from "../components/Navbar";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";
import getErrorMessage from "../utils/getErrorMessage";
import ChatBot from "../components/ChatBot";

const API_ORIGIN = "http://localhost:8000";

// Format price in Nepalese Rupees
const formatPrice = (price) => {
  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(Number(price) || 0);
};

// Get correct product image URL
const getImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(image)) {
    return image;
  }

  return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
};

// Get category name
const getCategoryName = (category) => {
  if (!category) return "";

  if (typeof category === "string") {
    return category;
  }

  return category.name || category.title || "";
};

// Get category ID
const getCategoryId = (category) => {
  if (!category) return "";

  if (typeof category === "string") {
    return category;
  }

  return String(category._id || category.id || "");
};

// Handle different API response formats
const getProductArray = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.products)) return data.data.products;

  return [];
};

// Product card matching the Home page
function ProductCard({ product }) {
  const productId = product._id || product.id;
  const name = product.name || product.title || "Product";

  const image = getImageUrl(
    product.image ||
      product.imageUrl ||
      product.images?.[0] ||
      product.thumbnail,
  );

  return (
    <Link
      to={`/products/${productId}`}
      className="group block min-w-0 text-gray-900"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-gray-100">
        {image ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            No product image
          </div>
        )}
      </div>

      <div className="pt-4">
        <p className="mb-1 text-xs uppercase tracking-wider text-gray-500">
          {getCategoryName(product.category) || "Product"}
        </p>

        <h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5 group-hover:text-orange-600 sm:text-base">
          {name}
        </h3>

        <p className="mt-2 font-semibold">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const selectedCategory = searchParams.get("category") || "";
  const urlSearch = searchParams.get("search") || "";

  // Keep search input synchronized with URL search
  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  // Scroll to top when category or search URL changes
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, [selectedCategory, urlSearch]);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getProducts(selectedCategory);
      setProducts(getProductArray(response));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Create categories from fetched products
  const categories = useMemo(() => {
    const categoryMap = new Map();

    products.forEach((product) => {
      const category = product.category;

      if (!category) return;

      const id = getCategoryId(category);
      const name = getCategoryName(category);

      if (!id || !name) return;

      if (!categoryMap.has(id)) {
        categoryMap.set(id, { id, name });
      }
    });

    return Array.from(categoryMap.values());
  }, [products]);

  // Filter products by category and search
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const categoryId = getCategoryId(product.category);
      const categoryName = getCategoryName(product.category);

      const matchesCategory =
        !selectedCategory ||
        categoryId === selectedCategory ||
        categoryName.toLowerCase() === selectedCategory.toLowerCase();

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        product.name?.toLowerCase().includes(searchText) ||
        product.title?.toLowerCase().includes(searchText) ||
        product.description?.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  // Change category
  const handleCategoryChange = (categoryId) => {
    const params = new URLSearchParams(searchParams);

    if (categoryId) {
      params.set("category", categoryId);
    } else {
      params.delete("category");
    }

    setSearchParams(params);
  };

  // Search products
  const handleSearch = (event) => {
    setSearch(event.target.value);
  };

  const selectedCategoryName = categories.find(
    (category) => category.id === selectedCategory,
  )?.name;

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white px-4 py-8 text-gray-900 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Page heading */}
          <div className="mb-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">
              Shopora Collection
            </p>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Discover Our Products
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Find the products you love at the best prices.
            </p>
          </div>

          {/* Search */}
          <div className="mb-7">
            <input
              type="search"
              value={search}
              onChange={handleSearch}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full rounded-xl border border-gray-200 bg-white px-5 py-3 text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 sm:max-w-md"
            />
          </div>

          {/* Categories */}
          <section className="mb-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Shop by Category</h2>

              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => handleCategoryChange("")}
                  className="text-sm font-semibold text-orange-600 hover:text-orange-700"
                >
                  Clear filter
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleCategoryChange("")}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  !selectedCategory
                    ? "bg-orange-500 text-white"
                    : "border border-gray-200 bg-white text-gray-700 hover:border-orange-500 hover:text-orange-600"
                }`}
              >
                All Products
              </button>

              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleCategoryChange(category.id)}
                  className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                    selectedCategory === category.id
                      ? "bg-orange-500 text-white"
                      : "border border-gray-200 bg-white text-gray-700 hover:border-orange-500 hover:text-orange-600"
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </section>

          {/* Product heading */}
          <div className="mb-5">
            <h2 className="text-xl font-bold">
              {selectedCategoryName || "All Products"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {filteredProducts.length} product
              {filteredProducts.length !== 1 ? "s" : ""} found
            </p>
          </div>

          {/* Loading */}
          {loading && <Loading />}

          {/* Error */}
          {!loading && error && (
            <ErrorMessage message={error} onRetry={fetchProducts} />
          )}

          {/* Empty state */}
          {!loading && !error && filteredProducts.length === 0 && (
            <EmptyState
              title="No products found"
              message={
                selectedCategory || search
                  ? "Try another category or search term."
                  : "There are currently no products available."
              }
            />
          )}

          {/* Product grid */}
          {!loading && !error && filteredProducts.length > 0 && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product._id || product.id}
                  product={product}
                />
              ))}
            </div>
          )}
        </div>
      </main>
      <ChatBot />
    </>
  );
}
