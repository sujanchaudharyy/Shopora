import React, { useEffect, useMemo, useState } from "react";
import EmptyState from "./EmptyState.jsx";

const API_ORIGIN = "http://localhost:8000";
const ITEMS_PER_PAGE = 10;

function getImageUrl(image) {
  if (!image || typeof image !== "string") return "";

  if (/^https?:\/\//i.test(image)) return image;

  return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
}

function CategoryImage({ category }) {
  const [failed, setFailed] = useState(false);

  const image = Array.isArray(category.image)
    ? category.image[0]
    : category.image || category.images?.[0];

  const imageUrl = getImageUrl(image);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    return (
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-indigo-50 text-lg font-bold text-indigo-600">
        {category.name?.charAt(0)?.toUpperCase() || "C"}
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={category.name || "Category"}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white object-cover"
    />
  );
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

export default function CategoryList({
  categories = [],
  onEdit,
  onDelete,
  deletingId = null,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");

  const [sortConfig, setSortConfig] = useState({
    key: "name",
    direction: "asc",
  });

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return categories;

    return categories.filter((category) => {
      const name = String(category.name || "").toLowerCase();
      const description = String(category.description || "").toLowerCase();

      return name.includes(query) || description.includes(query);
    });
  }, [categories, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, categories]);

  const sortedCategories = useMemo(() => {
    const result = [...filteredCategories];

    result.sort((a, b) => {
      const first = String(a[sortConfig.key] || "");
      const second = String(b[sortConfig.key] || "");

      const comparison = first.localeCompare(second, undefined, {
        sensitivity: "base",
      });

      return sortConfig.direction === "asc" ? comparison : -comparison;
    });

    return result;
  }, [filteredCategories, sortConfig]);

  const totalPages = Math.ceil(sortedCategories.length / ITEMS_PER_PAGE);

  const safePage = Math.min(currentPage, Math.max(totalPages, 1));

  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(
    startIndex + ITEMS_PER_PAGE,
    sortedCategories.length,
  );

  const displayedCategories = sortedCategories.slice(startIndex, endIndex);

  function handleSort(key) {
    setSortConfig((previous) => ({
      key,
      direction:
        previous.key === key && previous.direction === "asc" ? "desc" : "asc",
    }));

    setCurrentPage(1);
  }

  function SortableHeading({ label, sortKey }) {
    const active = sortConfig.key === sortKey;

    return (
      <th
        scope="col"
        className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500"
      >
        <button
          type="button"
          onClick={() => handleSort(sortKey)}
          className="inline-flex items-center whitespace-nowrap transition-colors hover:text-orange-600"
          aria-label={`Sort by ${label}`}
        >
          {label}
          <SortIcon active={active} direction={sortConfig.direction} />
        </button>
      </th>
    );
  }

  if (!categories.length) {
    return (
      <EmptyState
        title="No categories found"
        message="You haven't added any categories yet. Add a category to organize your products."
      />
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Table heading */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900">All Categories</h2>

          <p className="mt-1 text-xs text-slate-500">
            {sortedCategories.length} categories found
          </p>
        </div>

        <div className="w-full sm:w-72">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories..."
            aria-label="Search categories"
            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {/* Category table */}
      {filteredCategories.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-2xl">
            🔎
          </div>

          <h3 className="mt-4 font-semibold text-slate-800">
            No matching categories
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Try searching with a different category name.
          </p>

          <button
            type="button"
            onClick={() => setSearch("")}
            className="mt-4 rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
          >
            Clear search
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] table-fixed text-left">
              <colgroup>
                <col className="w-[30%]" />
                <col className="w-[25%]" />
                <col className="w-[29%]" />
                <col className="w-[16%]" />
              </colgroup>

              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Image
                  </th>

                  <SortableHeading label="Category" sortKey="name" />

                  <SortableHeading label="Description" sortKey="description" />

                  <th className="px-5 py-4 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {displayedCategories.map((category) => (
                  <tr
                    key={category._id}
                    className="h-[88px] transition-colors hover:bg-slate-50/80"
                  >
                    {/* Image */}
                    <td className="px-5 py-3">
                      <CategoryImage category={category} />
                    </td>

                    {/* Category name */}
                    <td className="px-5 py-3">
                      <p
                        title={category.name}
                        className="truncate text-sm font-semibold text-slate-800"
                      >
                        {category.name || "Unnamed category"}
                      </p>
                    </td>

                    {/* Description */}
                    <td className="px-5 py-3">
                      <p
                        title={category.description || ""}
                        className="line-clamp-2 text-sm leading-5 text-slate-500"
                      >
                        {category.description || "No description available"}
                      </p>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-center gap-3">
                        {/* Edit - Pen icon */}
                        <button
                          type="button"
                          onClick={() => onEdit?.(category)}
                          title="Edit category"
                          aria-label={`Edit ${category.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600 transition hover:bg-blue-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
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
                          onClick={() => onDelete?.(category._id)}
                          disabled={deletingId === category._id}
                          title="Delete category"
                          aria-label={`Delete ${category.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-600 transition hover:bg-red-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-red-400 disabled:cursor-not-allowed disabled:opacity-50"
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
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-4 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {startIndex + 1}–{endIndex}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700">
                {sortedCategories.length}
              </span>{" "}
              categories
            </p>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={safePage === 1}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1,
                ).map((page) => (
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
                ))}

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
        </>
      )}
    </section>
  );
}
