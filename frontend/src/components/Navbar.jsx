import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import api from "../services/api.js";

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function Navbar() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState(readStoredUser);

  const navigate = useNavigate();
  const accountRef = useRef(null);

  const token = localStorage.getItem("token");
  const loggedIn = Boolean(token && user);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const response = await api.get("/categories");
        const data = response.data;

        const list = Array.isArray(data)
          ? data
          : data?.categories || data?.data || [];

        if (!cancelled) {
          setCategories(Array.isArray(list) ? list : []);
        }
      } catch (error) {
        console.error("Failed to load categories:", error);
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync the account after login/logout in another tab.
  useEffect(() => {
    const syncUser = () => setUser(readStoredUser());

    window.addEventListener("storage", syncUser);
    window.addEventListener("focus", syncUser);

    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("focus", syncUser);
    };
  }, []);

  // Close account dropdown when clicking outside.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (!accountRef.current?.contains(event.target)) {
        setAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const closeMenus = useCallback(() => {
    setMenuOpen(false);
    setCategoriesOpen(false);
    setAccountOpen(false);
  }, []);

  const getCategoryName = (category) =>
    category.name || category.title || category.description || "Category";

  const getCategoryId = (category) => category._id || category.id;

  function handleSearch(event) {
    event.preventDefault();

    const query = search.trim();

    closeMenus();

    if (!query) {
      navigate("/shop");
      return;
    }

    navigate(`/shop?search=${encodeURIComponent(query)}`);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    closeMenus();

    navigate("/login", { replace: true });
  }

  const linkClass = ({ isActive }) =>
    `relative flex min-h-11 items-center whitespace-nowrap text-sm font-medium transition-colors hover:text-orange-600 ${
      isActive ? "text-orange-600" : "text-neutral-700"
    } after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-orange-500 ${
      isActive ? "after:w-full" : "after:w-0"
    }`;

  const initials = (user?.name || "User")
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const AccountMenu = () => (
    <div className="relative" ref={accountRef}>
      <button
        type="button"
        onClick={() => setAccountOpen((open) => !open)}
        aria-label="Open account menu"
        aria-expanded={accountOpen}
        className="flex min-w-10 flex-col items-center justify-center gap-1 rounded-lg p-1.5 text-neutral-700 transition hover:bg-orange-50 hover:text-orange-600"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-current">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
          </svg>
        </span>

        <span className="max-w-20 truncate text-[10px] leading-tight">
          {loggedIn ? "Profile" : "Sign in"}
        </span>
      </button>

      {accountOpen && (
        <div className="absolute right-0 top-full z-[70] mt-2 w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-gray-200 bg-white text-left shadow-xl">
          {loggedIn ? (
            <>
              <div className="border-b border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-100 font-bold text-orange-700">
                    {initials || "U"}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">
                      {user.name || "Shopora user"}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {user.email || ""}
                    </p>
                    <p className="mt-1 text-xs font-semibold capitalize text-orange-600">
                      {user.role || "customer"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-2">
                <Link
                  to="/profile"
                  onClick={closeMenus}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-orange-50 hover:text-orange-700"
                >
                  My Profile
                </Link>

                <Link
                  to="/orders"
                  onClick={closeMenus}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-orange-50 hover:text-orange-700"
                >
                  My Orders
                </Link>

                {user.role === "admin" && (
                  <Link
                    to="/admin"
                    onClick={closeMenus}
                    className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-orange-700 hover:bg-orange-50"
                  >
                    Admin Dashboard
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 w-full rounded-lg border-t border-gray-100 px-3 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Log Out
                </button>
              </div>
            </>
          ) : (
            <div className="p-4">
              <p className="font-semibold text-gray-900">Welcome to Shopora</p>

              <p className="mt-1 text-sm text-gray-500">
                Sign in to view your account and orders.
              </p>

              <Link
                to="/login"
                onClick={closeMenus}
                className="mt-4 block rounded-lg bg-orange-500 px-4 py-2.5 text-center font-semibold text-white hover:bg-orange-600"
              >
                Sign In
              </Link>

              <Link
                to="/register"
                onClick={closeMenus}
                className="mt-3 block text-center text-sm font-semibold text-orange-600 hover:underline"
              >
                Create an account
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const CartLink = ({ mobile = false }) => (
    <Link
      to="/cart"
      onClick={closeMenus}
      aria-label="Shopping cart"
      className={`flex min-w-10 flex-col items-center justify-center gap-1 rounded-lg p-1.5 text-neutral-700 transition hover:bg-orange-50 hover:text-orange-600 ${
        mobile ? "md:hidden" : ""
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <path d="M3 3h2l2.4 11.5a2 2 0 0 0 2 1.5h8.8a2 2 0 0 0 2-1.6L22 8H6" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </svg>

      <span className="text-[10px] leading-tight">Cart</span>
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-200 bg-white text-neutral-900 shadow-sm">
      {/* Announcement bar */}
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-neutral-950 px-3 py-2 text-center text-xs text-white">
        <span>Discover something you'll love.</span>

        <Link
          to="/shop"
          onClick={closeMenus}
          className="font-semibold underline underline-offset-4 hover:text-orange-300"
        >
          Shop all products →
        </Link>
      </div>

      {/* Main header: separate mobile and desktop layouts */}
      <div className="mx-auto max-w-[1440px] px-3 py-3 sm:px-6 md:px-8">
        {/* Mobile layout */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((open) => !open);
              setCategoriesOpen(false);
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-2xl text-neutral-800 hover:bg-neutral-100"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? "×" : "☰"}
          </button>

          <Link
            to="/"
            onClick={closeMenus}
            className="justify-self-center whitespace-nowrap text-2xl font-extrabold tracking-tight sm:text-3xl"
            aria-label="Shopora home"
          >
            shopora<span className="text-orange-500">.</span>
          </Link>

          <div className="flex shrink-0 items-center justify-end gap-1">
            <AccountMenu />
            <CartLink mobile />
          </div>
        </div>

        {/* Mobile search gets its own row to prevent overlap */}
        <form
          onSubmit={handleSearch}
          role="search"
          className="mt-3 flex min-w-0 md:hidden"
        >
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="h-10 min-w-0 flex-1 rounded-l-lg border border-gray-300 px-3 text-sm outline-none focus:border-orange-500"
          />

          <button
            type="submit"
            className="h-10 shrink-0 rounded-r-lg bg-orange-500 px-3 text-sm font-semibold text-white hover:bg-orange-600"
          >
            Search
          </button>
        </form>

        {/* Desktop layout */}
        <div className="hidden grid-cols-[180px_minmax(0,1fr)_auto] items-center gap-6 md:grid">
          <Link
            to="/"
            onClick={closeMenus}
            className="justify-self-start whitespace-nowrap text-3xl font-extrabold tracking-tight"
            aria-label="Shopora home"
          >
            shopora<span className="text-orange-500">.</span>
          </Link>

          <form onSubmit={handleSearch} role="search" className="flex min-w-0">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="h-10 min-w-0 flex-1 rounded-l-lg border border-gray-300 px-4 text-sm outline-none focus:border-orange-500"
            />

            <button
              type="submit"
              className="h-10 shrink-0 rounded-r-lg bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Search
            </button>
          </form>

          <div className="flex items-center justify-end gap-3 lg:gap-5">
            <AccountMenu />
            <CartLink />
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className={`${
          menuOpen ? "block" : "hidden"
        } border-t border-neutral-100 md:block`}
      >
        <div className="mx-auto flex max-w-[1440px] flex-col px-4 pb-3 sm:px-6 md:flex-row md:items-center md:gap-8 md:px-8 md:pb-0">
          <NavLink to="/" end className={linkClass} onClick={closeMenus}>
            Home
          </NavLink>

          <NavLink to="/shop" className={linkClass} onClick={closeMenus}>
            All Products
          </NavLink>

          <div
            className="relative"
            onMouseEnter={() => {
              if (window.matchMedia("(min-width: 768px)").matches) {
                setCategoriesOpen(true);
              }
            }}
            onMouseLeave={() => setCategoriesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCategoriesOpen((open) => !open)}
              aria-expanded={categoriesOpen}
              className="flex min-h-11 w-full items-center justify-between gap-2 text-sm font-medium text-neutral-700 hover:text-orange-600 md:w-auto"
            >
              Categories
              <span aria-hidden="true">{categoriesOpen ? "⌃" : "⌄"}</span>
            </button>

            {categoriesOpen && (
              <div className="relative z-20 border-t border-neutral-100 bg-white py-2 md:absolute md:left-0 md:top-full md:w-72 md:rounded-lg md:border md:shadow-xl">
                <p className="border-b border-gray-100 px-4 py-3 text-xs font-bold tracking-widest text-gray-500">
                  SHOP BY CATEGORY · {categories.length}
                </p>

                {categories.length ? (
                  categories.map((category) => {
                    const id = getCategoryId(category);

                    return (
                      <Link
                        key={id}
                        to={`/shop?category=${encodeURIComponent(id)}`}
                        onClick={closeMenus}
                        className="block border-b border-gray-100 px-4 py-3 text-sm hover:bg-orange-50 hover:text-orange-700"
                      >
                        {getCategoryName(category)}
                      </Link>
                    );
                  })
                ) : (
                  <p className="px-4 py-3 text-sm text-gray-500">
                    No categories available.
                  </p>
                )}
              </div>
            )}
          </div>

          <NavLink
            to="/cart"
            className={`${linkClass} md:hidden`}
            onClick={closeMenus}
          >
            Your Cart
          </NavLink>

          {/* Keep the mobile account actions in the navigation order */}
          <div className="mt-2 flex flex-col gap-1 border-t border-neutral-100 pt-2 md:hidden">
            {loggedIn ? (
              <>
                <Link
                  to="/profile"
                  onClick={closeMenus}
                  className="flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-neutral-700 hover:bg-orange-50 hover:text-orange-700"
                >
                  My Profile
                </Link>

                <Link
                  to="/orders"
                  onClick={closeMenus}
                  className="flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-neutral-700 hover:bg-orange-50 hover:text-orange-700"
                >
                  My Orders
                </Link>

                {user.role === "admin" && (
                  <Link
                    to="/admin"
                    onClick={closeMenus}
                    className="flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"
                  >
                    Admin Dashboard
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 items-center rounded-lg px-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeMenus}
                  className="flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-neutral-700 hover:bg-orange-50 hover:text-orange-700"
                >
                  Sign In
                </Link>

                <Link
                  to="/register"
                  onClick={closeMenus}
                  className="flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-neutral-700 hover:bg-orange-50 hover:text-orange-700"
                >
                  Create an Account
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
