import { useEffect, useState } from "react";
import api from "../services/api.js";
import CategoryList from "./CategoryList.jsx";

const API_ORIGIN = "http://localhost:8000";

const EMPTY_FORM = {
  name: "",
  description: "",
  imageUrl: "",
};

function getImageUrl(image) {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
}

export default function CategoryManagement({
  categories: initialCategories = [],
  onRefresh,
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeImage, setRemoveImage] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    if (!imageFile) return undefined;

    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setImageFile(null);
    setImagePreview("");
    setRemoveImage(false);
    setEditingCategory(null);
    setShowForm(false);
    setError("");
  };

  const openAddForm = () => {
    setFormData(EMPTY_FORM);
    setImageFile(null);
    setImagePreview("");
    setRemoveImage(false);
    setEditingCategory(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const openEditForm = (category) => {
    setEditingCategory(category);

    setFormData({
      name: category.name || "",
      description: category.description || "",
      imageUrl: category.imageUrl || "",
    });

    setImageFile(null);
    setImagePreview(getImageUrl(category.image || category.imageUrl));
    setRemoveImage(false);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageUrlChange = (event) => {
    const value = event.target.value;

    setFormData((previous) => ({
      ...previous,
      imageUrl: value,
    }));

    // An uploaded file takes priority over a URL.
    if (!imageFile) {
      setImagePreview(value.trim() ? value.trim() : "");
    }

    setRemoveImage(false);
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
    setRemoveImage(false);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
    setFormData((previous) => ({
      ...previous,
      imageUrl: "",
    }));
    setRemoveImage(true);

    const fileInput = document.getElementById("category-image");

    if (fileInput) {
      fileInput.value = "";
    }
  };

  const loadCategories = async () => {
    const response = await api.get("/categories");
    const data = response.data?.categories || response.data;

    if (Array.isArray(data)) {
      setCategories(data);
    }
  };

  const refreshCategories = async () => {
    if (onRefresh) {
      await onRefresh();
    } else {
      await loadCategories();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = formData.name.trim();

    if (!name) {
      setError("Category name is required.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = new FormData();

      payload.append("name", name);
      payload.append("description", formData.description.trim());
      payload.append("imageUrl", formData.imageUrl.trim());

      if (imageFile) {
        payload.append("image", imageFile);
      }

      if (removeImage) {
        payload.append("removeImage", "true");
      }

      const wasEditing = Boolean(editingCategory);

      if (wasEditing) {
        await api.put(`/categories/${editingCategory._id}`, payload);
      } else {
        await api.post("/categories", payload);
      }

      await refreshCategories();

      setNotice(
        wasEditing
          ? "Category updated successfully."
          : "Category created successfully.",
      );

      resetForm();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save category. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`,
    );

    if (!confirmed) return;

    setDeletingId(category._id);
    setError("");
    setNotice("");

    try {
      await api.delete(`/categories/${category._id}`);

      await refreshCategories();

      setNotice("Category deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete category. Products may still use it.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Category Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Create, edit, and organize your product categories.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            + Add Category
          </button>
        )}
      </div>

      {/* Feedback messages */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && !showForm && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {notice}
        </div>
      )}

      {/* Add/Edit form */}
      {showForm ? (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {editingCategory ? "Edit Category" : "Add New Category"}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Provide the category details and an optional image.
              </p>
            </div>

            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              aria-label="Close category form"
              className="rounded-lg px-3 py-2 text-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-5 sm:p-7">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Category information */}
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="category-name"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Category Name <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="category-name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Electronics"
                    maxLength={100}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="category-description"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Description
                  </label>

                  <textarea
                    id="category-description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Describe this category..."
                    rows={5}
                    maxLength={1000}
                    className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />

                  <p className="mt-1 text-right text-xs text-gray-400">
                    {formData.description.length}/1000
                  </p>
                </div>
              </div>

              {/* Image URL and file upload */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="category-image-url"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Image URL
                  </label>

                  <input
                    id="category-image-url"
                    name="imageUrl"
                    type="url"
                    value={formData.imageUrl}
                    onChange={handleImageUrlChange}
                    placeholder="https://example.com/image.jpg"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />

                  <p className="mt-1 text-xs text-gray-500">
                    Paste a publicly accessible image URL.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="category-image"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Or Upload Image
                  </label>

                  <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-5 text-center">
                    <span className="text-3xl">🖼️</span>

                    <p className="mt-2 text-sm font-medium text-gray-700">
                      Choose an image from your device
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      PNG, JPG, WEBP · Maximum 5 MB
                    </p>

                    <input
                      id="category-image"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleImageChange}
                      className="mt-4 block w-full max-w-xs text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                    />

                    {imageFile && (
                      <p className="mt-2 break-all text-xs text-gray-500">
                        Selected: {imageFile.name}
                      </p>
                    )}
                  </div>
                </div>

                {/* Image preview */}
                {imagePreview && (
                  <div className="rounded-xl border border-gray-200 p-3">
                    <p className="mb-2 text-sm font-semibold text-gray-700">
                      Image Preview
                    </p>

                    <div className="flex h-48 items-center justify-center overflow-hidden rounded-lg bg-gray-50 p-2">
                      <img
                        src={
                          imageFile ? imagePreview : getImageUrl(imagePreview)
                        }
                        alt="Category preview"
                        className="h-full w-full object-contain"
                        onError={() => {
                          setError(
                            "The image could not be loaded. Check the URL or select another image.",
                          );
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="mt-3 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      Remove Image
                    </button>
                  </div>
                )}

                <p className="text-xs text-gray-500">
                  If you provide both an image URL and a file, the uploaded file
                  is used as the primary image.
                </p>
              </div>
            </div>

            {/* Form actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingCategory
                    ? "Save Changes"
                    : "Create Category"}
              </button>
            </div>
          </form>
        </section>
      ) : (
        <CategoryList
          categories={categories}
          search={search}
          onSearchChange={setSearch}
          onEdit={openEditForm}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      )}
    </div>
  );
}
