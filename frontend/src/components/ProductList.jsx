import React, { useEffect, useMemo, useState } from "react";

const API_ORIGIN = "http://localhost:8000";
const ITEMS_PER_PAGE = 10;

function getImageUrl(image) {
  if (!image || typeof image !== "string") return "";

  if (/^https?:\/\//i.test(image)) return image;

  return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
}

function ProductImage({ product }) {
  const [failed, setFailed] = useState(false);

  const image = Array.isArray(product.image)
    ? product.image[0]
    : product.image || product.images?.[0];

  const imageUrl = getImageUrl(image);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    return (
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-indigo-50 text-lg font-bold text-indigo-600">
        {product.name?.charAt(0)?.toUpperCase() || "P"}
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={product.name || "Product"}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white object-cover"
    />
  );
}

function getStock(product) {
  return Math.max(0, Number(product.stock) || 0);
}

function getStatus(stock) {
  if (stock <= 0) {
    return {
      label: "Out of stock",
      order: 1,
      style: "bg-red-50 text-red-700",
      dot: "bg-red-500",
    };
  }

  if (stock <= 5) {
    return {
      label: "Low stock",
      order: 2,
      style: "bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
    };
  }

  return {
    label: "In stock",
    order: 3,
    style: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  };
}

function getCategoryName(product) {
  if (typeof product.category === "object" && product.category !== null) {
    return product.category.name || "Uncategorized";
  }

  return "Uncategorized";
}

function SortIcon({ active, direction }) {
  return (
    <span className="ml-2 inline-flex flex-col text-[10px] leading-[8px]">
      <span
        className={
          active && direction === "asc" ? "text-orange-600" : "text-slate-300"
        }
      >
        ▲
      </span>
      <span
        className={
          active && direction === "desc" ? "text-orange-600" : "text-slate-300"
        }
      >
        ▼
      </span>
    </span>
  );
}

export default function ProductList({
  products = [],
  onEdit,
  onDelete,
  deletingId = null,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({
    key: "createdAt",
    direction: "desc",
  });

  // Return to page 1 when search/filter results change.
  useEffect(() => {
    setCurrentPage(1);
  }, [products]);

  const sortedProducts = useMemo(() => {
    const result = [...products];

    result.sort((a, b) => {
      const { key, direction } = sortConfig;
      let comparison = 0;

      switch (key) {
        case "name":
          comparison = String(a.name || "").localeCompare(
            String(b.name || ""),
            undefined,
            { sensitivity: "base" },
          );
          break;

        case "category":
          comparison = getCategoryName(a).localeCompare(
            getCategoryName(b),
            undefined,
            { sensitivity: "base" },
          );
          break;

        case "price":
          comparison = Number(a.price || 0) - Number(b.price || 0);
          break;

        case "stock":
          comparison = getStock(a) - getStock(b);
          break;

        case "status":
          comparison =
            getStatus(getStock(a)).order - getStatus(getStock(b)).order;
          break;

        case "createdAt":
          comparison =
            new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime();
          break;

        default:
          comparison = 0;
      }

      return direction === "asc" ? comparison : -comparison;
    });

    return result;
  }, [products, sortConfig]);

  const totalPages = Math.ceil(sortedProducts.length / ITEMS_PER_PAGE);

  const safePage = Math.min(currentPage, Math.max(totalPages, 1));

  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, sortedProducts.length);

  const displayedProducts = sortedProducts.slice(startIndex, endIndex);

  function handleSort(key) {
    setSortConfig((previous) => ({
      key,
      direction:
        previous.key === key && previous.direction === "asc" ? "desc" : "asc",
    }));

    setCurrentPage(1);
  }

  function SortableHeading({ label, sortKey, align = "left" }) {
    const active = sortConfig.key === sortKey;

    return (
      <th
        scope="col"
        className={`px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-500 ${
          align === "center" ? "text-center" : "text-left"
        }`}
      >
        <button
          type="button"
          onClick={() => handleSort(sortKey)}
          className="inline-flex items-center whitespace-nowrap transition-colors hover:text-orange-600"
          aria-label={`Sort by ${label} ${
            active && sortConfig.direction === "asc"
              ? "descending"
              : "ascending"
          }`}
        >
          {label}
          <SortIcon active={active} direction={sortConfig.direction} />
        </button>
      </th>
    );
  }

  if (products.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-indigo-50 text-3xl">
          📦
        </div>

        <h3 className="mt-4 font-semibold text-slate-800">No products found</h3>

        <p className="mt-1 text-sm text-slate-500">
          Add a product or change your search.
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Table heading */}
      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900">All Products</h2>

          <p className="mt-1 text-xs text-slate-500">
            {sortedProducts.length} products found
          </p>
        </div>

        <span className="w-fit rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
          Product Inventory
        </span>
      </div>

      {/* Product table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px] table-fixed text-left">
          <colgroup>
            <col className="w-[29%]" />
            <col className="w-[16%]" />
            <col className="w-[13%]" />
            <col className="w-[10%]" />
            <col className="w-[16%]" />
            <col className="w-[16%]" />
          </colgroup>

          <thead className="bg-slate-50">
            <tr>
              <SortableHeading label="Product" sortKey="name" />
              <SortableHeading label="Category" sortKey="category" />
              <SortableHeading label="Price" sortKey="price" />
              <SortableHeading label="Stock" sortKey="stock" align="center" />
              <SortableHeading label="Status" sortKey="status" align="center" />

              <th className="px-4 py-4 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {displayedProducts.map((product) => {
              const stock = getStock(product);
              const status = getStatus(stock);
              const categoryName = getCategoryName(product);

              return (
                <tr
                  key={product._id}
                  className="h-[88px] transition-colors hover:bg-slate-50/80"
                >
                  {/* Product */}
                  <td className="px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductImage product={product} />

                      <div className="min-w-0 flex-1">
                        <p
                          title={product.name}
                          className="truncate text-sm font-semibold text-slate-800"
                        >
                          {product.name || "Unnamed product"}
                        </p>

                        <p
                          title={product.description || ""}
                          className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500"
                        >
                          {product.description || "No description available"}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="px-4 py-3 text-left">
                    <span
                      title={categoryName}
                      className="block truncate text-sm text-slate-600"
                    >
                      {categoryName}
                    </span>
                  </td>

                  {/* Price */}
                  <td className="whitespace-nowrap px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Rs. {Number(product.price || 0).toLocaleString("en-IN")}
                  </td>

                  {/* Stock */}
                  <td className="px-4 py-3 text-center">
                    <span className="text-sm font-semibold text-slate-700">
                      {stock}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-flex min-w-[112px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold ${status.style}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`}
                      />
                      {status.label}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-3">
                      {/* Edit - Pen icon */}
                      <button
                        type="button"
                        onClick={() => onEdit?.(product)}
                        title="Edit product"
                        aria-label={`Edit ${product.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg
                 bg-blue-100 text-blue-600 transition
                 hover:bg-blue-600 hover:text-white
                 focus:outline-none focus:ring-2 focus:ring-blue-400"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                        </svg>
                      </button>

                      {/* Delete - Bin icon */}
                      <button
                        type="button"
                        onClick={() => onDelete?.(product._id)}
                        disabled={deletingId === product._id}
                        title="Delete product"
                        aria-label={`Delete ${product.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg
                 bg-red-100 text-red-600 transition
                 hover:bg-red-600 hover:text-white
                 focus:outline-none focus:ring-2 focus:ring-red-400
                 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="m19 6-1 14H6L5 6" />
                          <path d="M10 11v5" />
                          <path d="M14 11v5" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-4 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-700">
            {sortedProducts.length === 0 ? 0 : startIndex + 1}–{endIndex}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-700">
            {sortedProducts.length}
          </span>{" "}
          products
        </p>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={safePage === 1}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  aria-current={safePage === page ? "page" : undefined}
                  className={`h-9 min-w-9 rounded-lg border px-3 text-xs font-semibold transition ${
                    safePage === page
                      ? "border-orange-500 bg-orange-500 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {page}
                </button>
              ),
            )}

            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
              disabled={safePage === totalPages}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
