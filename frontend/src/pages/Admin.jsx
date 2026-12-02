import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../services/productService.js";

import { getCategories } from "../services/categoryService.js";

import ProductForm from "../components/ProductForm.jsx";
import ProductList from "../components/ProductList.jsx";
import CategoryManagement from "../components/CategoryManagement.jsx";
import AdminOrders from "../components/AdminOrders";
import Navbar from "../components/Navbar";
import AdminOverview from "../components/admin/AdminOverview";
import SalesChart from "../components/admin/SalesChart.jsx";

const formatMoney = (amount) => `Rs. ${Number(amount).toLocaleString("en-IN")}`;

function getArray(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data?.[key])) return data.data[key];
  return [];
}

function Admin() {
  const [activeTab, setActiveTab] = useState("overview");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const loadData = useCallback(async () => {
    setError("");

    try {
      const [productData, categoryData] = await Promise.all([
        getProducts(),
        getCategories(),
      ]);

      setProducts(getArray(productData, "products"));
      setCategories(getArray(categoryData, "categories"));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load data. Check your backend and MongoDB connection.",
      );
      throw err;
    }
  }, []);

  useEffect(() => {
    loadData()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [loadData]);

  const stats = useMemo(() => {
    const inventoryValue = products.reduce(
      (total, product) =>
        total + Number(product.price || 0) * Number(product.stock || 0),
      0,
    );

    const lowStock = products.filter(
      (product) => Number(product.stock) > 0 && Number(product.stock) <= 5,
    ).length;

    const outOfStock = products.filter(
      (product) => Number(product.stock) === 0,
    ).length;

    return {
      totalProducts: products.length,
      totalCategories: categories.length,
      inventoryValue,
      lowStock,
      outOfStock,
    };
  }, [products, categories]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return products;

    return products.filter((product) => {
      const categoryName =
        typeof product.category === "object" && product.category !== null
          ? product.category.name || ""
          : "";

      return [product.name, product.description, categoryName].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      );
    });
  }, [products, search]);

  const openAddForm = () => {
    setEditingProduct(null);
    setNotice("");
    setError("");
    setShowForm(true);
  };

  const openEditForm = (product) => {
    if (!product?._id) {
      setError("Unable to edit this product: product ID is missing.");
      return;
    }

    setEditingProduct(product);
    setNotice("");
    setError("");
    setActiveTab("products");
    setShowForm(true);
  };

  const handleSaveProduct = async (formData) => {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (editingProduct) {
        await updateProduct(editingProduct._id, formData);
        setNotice("Product updated successfully.");
      } else {
        await createProduct(formData);
        setNotice("Product created successfully.");
      }

      setShowForm(false);
      setEditingProduct(null);
      setActiveTab("products");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save the product. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    const product = products.find((item) => item._id === id);

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product?.name || "this product"}"?`,
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await deleteProduct(id);
      setNotice("Product deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the product.");
    }
  };

  const handleRefreshCategories = async () => {
    try {
      const categoryData = await getCategories();
      setCategories(getArray(categoryData, "categories"));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to refresh categories.");
    }
  };

  const pageTitles = {
    overview: ["Dashboard Overview", "Here's what's happening in your store."],
    products: ["Product Management", "Manage your store inventory."],
    categories: ["Category Management", "Organize your product categories."],
    orders: ["Order Management", "View and manage customer orders."],
  };

  const currentTitle = pageTitles[activeTab] || pageTitles.overview;

  const changeTab = (tab) => {
    setActiveTab(tab);
    setShowForm(false);
    setEditingProduct(null);
    setError("");
    setNotice("");
  };

  const navigationItems = [
    { id: "overview", label: "Dashboard", icon: "▦" },
    { id: "products", label: "Products", icon: "□", count: products.length },
    {
      id: "categories",
      label: "Categories",
      icon: "◇",
      count: categories.length,
    },
    { id: "orders", label: "Orders", icon: "▤" },
  ];

  const statCards = [
    {
      label: "Total Products",
      value: stats.totalProducts.toLocaleString("en-IN"),
      description: "Products in your store",
      icon: "□",
      iconClass: "bg-blue-50 text-blue-600",
    },
    {
      label: "Categories",
      value: stats.totalCategories.toLocaleString("en-IN"),
      description: "Product categories",
      icon: "◇",
      iconClass: "bg-purple-50 text-purple-600",
    },
    {
      label: "Inventory Value",
      value: formatMoney(stats.inventoryValue),
      description: "Price × current stock",
      icon: "Rs.",
      iconClass: "bg-green-50 text-green-600",
    },
    {
      label: "Low Stock",
      value: stats.lowStock.toLocaleString("en-IN"),
      description: `${stats.outOfStock} out of stock`,
      icon: "!",
      iconClass: "bg-orange-50 text-orange-600",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="flex min-h-[calc(100vh-64px)] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:min-h-[calc(100vh-64px)] lg:w-64 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-500 text-xl font-extrabold text-white shadow-sm">
              M
            </div>

            <div>
              <strong className="block text-base font-bold text-slate-800">
                MyStore
              </strong>
              <small className="text-[10px] font-bold tracking-[1.5px] text-slate-400">
                ADMIN PANEL
              </small>
            </div>
          </div>

          <div className="px-3 py-4 lg:flex-1">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.5px] text-slate-400">
              MAIN MENU
            </p>

            <nav className="flex gap-2 overflow-x-auto lg:flex-col">
              {navigationItems.map((item) => {
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeTab(item.id)}
                    className={`flex min-w-fit items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-orange-50 text-orange-600"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    }`}
                  >
                    <span className="grid h-5 w-5 place-items-center text-lg">
                      {item.icon}
                    </span>

                    <span>{item.label}</span>

                    {item.count !== undefined && (
                      <span
                        className={`ml-auto rounded-md px-2 py-0.5 text-[11px] ${
                          isActive
                            ? "bg-white text-orange-600"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden items-center gap-3 border-t border-slate-100 px-5 py-5 lg:flex">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-slate-800 font-bold text-white">
              A
            </div>

            <div>
              <strong className="block text-sm text-slate-800">
                Store Admin
              </strong>
              <small className="text-xs text-slate-400">Administrator</small>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          <header className="border-b border-slate-200 bg-white px-4 py-5 sm:px-6 lg:px-8">
            <p className="mb-1 text-xs text-slate-400">
              MyStore <span className="mx-1">/</span> Admin
            </p>

            <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
              {currentTitle[0]}
            </h1>

            <p className="mt-1 text-sm text-slate-500">{currentTitle[1]}</p>
          </header>

          <div className="mx-auto w-full max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
            {/* Alerts */}
            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <p>{error}</p>

                <button
                  type="button"
                  aria-label="Dismiss error"
                  onClick={() => setError("")}
                  className="rounded px-2 text-xl leading-none hover:bg-red-100"
                >
                  ×
                </button>
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="flex items-start justify-between gap-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
              >
                <p>{notice}</p>

                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => setNotice("")}
                  className="rounded px-2 text-xl leading-none hover:bg-green-100"
                >
                  ×
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex min-h-52 items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-orange-500" />
                Loading your store data...
              </div>
            ) : (
              <>
                {/* Dashboard */}
                {activeTab === "overview" && (
                  <div className="space-y-6">
                    <AdminOverview />
                    <SalesChart />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                      {statCards.map((card) => (
                        <article
                          key={card.label}
                          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-medium text-slate-500">
                              {card.label}
                            </span>

                            <span
                              className={`grid h-10 min-w-10 place-items-center rounded-xl px-2 text-sm font-bold ${card.iconClass}`}
                            >
                              {card.icon}
                            </span>
                          </div>

                          <strong className="mt-4 block break-words text-2xl font-bold text-slate-800">
                            {card.value}
                          </strong>

                          <small className="mt-1 block text-xs text-slate-400">
                            {card.description}
                          </small>
                        </article>
                      ))}
                    </div>

                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
                        <div>
                          <h2 className="font-bold text-slate-800">
                            Recent Products
                          </h2>
                          <p className="mt-1 text-xs text-slate-400">
                            Your latest inventory items
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => changeTab("products")}
                          className="self-start rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 sm:self-auto"
                        >
                          View All
                        </button>
                      </div>

                      <ProductList
                        products={[...products]
                          .sort(
                            (a, b) =>
                              new Date(b.createdAt || 0) -
                              new Date(a.createdAt || 0),
                          )
                          .slice(0, 5)}
                        onEdit={openEditForm}
                        onDelete={handleDeleteProduct}
                      />
                    </section>
                  </div>
                )}

                {/* Product management */}
                {activeTab === "products" && (
                  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center">
                      <div>
                        <h2 className="font-bold text-slate-800">
                          All Products
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          {products.length} products total
                        </p>
                      </div>

                      {!showForm && (
                        <button
                          type="button"
                          onClick={openAddForm}
                          className="rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-300"
                        >
                          + Add Product
                        </button>
                      )}
                    </div>

                    {showForm ? (
                      <div className="p-4 sm:p-6">
                        <ProductForm
                          product={editingProduct}
                          categories={categories}
                          onSave={handleSaveProduct}
                          onCancel={() => {
                            setShowForm(false);
                            setEditingProduct(null);
                          }}
                          saving={saving}
                        />
                      </div>
                    ) : (
                      <>
                        <div className="border-b border-slate-100 p-4 sm:p-5">
                          <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search products or categories..."
                            aria-label="Search products or categories"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                          />
                        </div>

                        <ProductList
                          products={filteredProducts}
                          onEdit={openEditForm}
                          onDelete={handleDeleteProduct}
                        />
                      </>
                    )}
                  </section>
                )}

                {/* Category management */}
                {activeTab === "categories" && (
                  <section className="space-y-4">
                    <CategoryManagement
                      categories={categories}
                      onRefresh={handleRefreshCategories}
                    />
                  </section>
                )}

                {/* Order management */}
                {activeTab === "orders" && (
                  <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                    <AdminOrders />
                  </section>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default Admin;
