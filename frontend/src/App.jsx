import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";

import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Cart from "./pages/Cart";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import Checkout from "./pages/Checkout";
import OrderHistory from "./pages/OrderHistory";
import OrderDetails from "./pages/OrderDetails";
import ProductDetails from "./pages/ProductDetails";

import "./App.css";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import ShippingPolicy from "./pages/ShippingPolicy";
import ReturnPolicy from "./pages/ReturnPolicy";
import ScrollToTop from "./components/ScrollToTop";
import ChatBot from "./components/ChatBot";

// 404 Not Found Page
function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center bg-gray-50 px-4 py-20 text-center">
      <h1 className="text-6xl font-extrabold text-orange-500">404</h1>

      <p className="mt-4 text-lg font-semibold text-gray-800">Page not found</p>

      <p className="mt-2 text-gray-500">
        Sorry, the page you're looking for doesn't exist.
      </p>

      <Link
        to="/shop"
        className="mt-7 rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition hover:bg-orange-600"
      >
        Back to Shop
      </Link>
    </main>
  );
}

// Main Application Content
function AppContent() {
  const location = useLocation();

  // Hide the public footer on the admin dashboard.
  const isAdminPage = location.pathname.startsWith("/admin");

  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* ================= PUBLIC PAGES ================= */}

        {/* Home */}
        <Route path="/" element={<Navigate to="/home" replace />} />

        <Route path="/home" element={<Home />} />

        {/* Shop */}
        <Route path="/shop" element={<Shop />} />

        {/* Product Details */}
        <Route path="/products/:id" element={<ProductDetails />} />

        {/* Cart */}
        <Route path="/cart" element={<Cart />} />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/shipping-policy" element={<ShippingPolicy />} />
        <Route path="/return-policy" element={<ReturnPolicy />} />

        {/* ================= PROTECTED PAGES ================= */}

        {/* Customer and Admin Profile */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Customer Order History */}
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrderHistory />
            </ProtectedRoute>
          }
        />

        {/* Individual Order Details */}
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute>
              <OrderDetails />
            </ProtectedRoute>
          }
        />

        {/* Checkout */}
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />

        {/* ================= ADMIN PAGE ================= */}

        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <Admin />
            </ProtectedRoute>
          }
        />

        {/* ================= 404 PAGE ================= */}

        <Route path="*" element={<NotFound />} />
      </Routes>

      {/* ================= SHOPORA AI CHATBOT ================= */}

      {!isAdminPage && <ChatBot />}

      {/* ================= FOOTER ================= */}

      {!isAdminPage && <Footer />}
    </>
  );
}

// App Component
export default function App() {
  return <AppContent />;
}
