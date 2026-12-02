import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";

import { getProductById } from "../services/productService";
import {
  getProductReviews,
  createReview,
  updateReview,
} from "../services/reviewService";
import PaymentIcons from "../components/PaymentIcons";
import { useCart } from "../context/CartContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/api\/?$/, "");

const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];

const SHOE_SIZES = [
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
  "46",
];

function getImageUrl(image) {
  if (!image) return "";

  if (typeof image === "object") {
    image = image.url || image.image || image.path || "";
  }

  if (!image || typeof image !== "string") return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(image)) return image;

  return `${API_URL}${image.startsWith("/") ? "" : "/"}${image}`;
}

function getProductImages(product) {
  const candidates = [
    ...(Array.isArray(product?.images) ? product.images : []),
    product?.image,
    product?.thumbnail,
  ];

  const images = [
    ...new Set(candidates.map(getImageUrl).filter(Boolean)),
  ].slice(0, 5);

  return images.length ? images : [""];
}

function normalizeProductColors(colors) {
  if (!Array.isArray(colors)) return [];

  return colors
    .map((color) => {
      if (typeof color === "string") {
        return { name: color, hex: "#9CA3AF" };
      }

      if (!color?.name) return null;

      return {
        ...color,
        name: color.name,
        hex: /^#[0-9a-fA-F]{6}$/.test(color.hex || "") ? color.hex : "#9CA3AF",
      };
    })
    .filter(Boolean);
}

function getImagesForColor(product, color) {
  if (!color) return getProductImages(product);

  const colorImages = [
    color.image,
    ...(Array.isArray(color.images) ? color.images : []),
  ]
    .map(getImageUrl)
    .filter(Boolean);

  return colorImages.length
    ? [...new Set(colorImages)].slice(0, 5)
    : getProductImages(product);
}

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.reviews)) return data.reviews;
  if (Array.isArray(data?.data?.reviews)) return data.data.reviews;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function formatPrice(price) {
  return `Rs. ${Number(price || 0).toLocaleString("en-IN")}`;
}

function getProductSizeOptions(product) {
  if (!product) return [];

  if (Array.isArray(product.sizes) && product.sizes.length > 0) {
    return product.sizes
      .map((size) => {
        if (typeof size === "object") {
          return String(size.name || size.size || size.value || "");
        }

        return String(size);
      })
      .filter(Boolean);
  }

  if (typeof product.sizes === "string" && product.sizes.trim()) {
    return product.sizes
      .split(",")
      .map((size) => size.trim())
      .filter(Boolean);
  }

  const category =
    typeof product.category === "object"
      ? product.category?.name || product.category?.title || ""
      : product.category || "";

  const productType = [
    category,
    product.name || "",
    product.type || "",
    product.subCategory || "",
  ]
    .join(" ")
    .toLowerCase();

  const shoeKeywords = [
    "shoe",
    "shoes",
    "sneaker",
    "sneakers",
    "footwear",
    "boot",
    "boots",
    "sandal",
    "sandals",
    "slipper",
    "slippers",
  ];

  const clothingKeywords = [
    "clothing",
    "clothes",
    "shirt",
    "t-shirt",
    "tshirt",
    "trouser",
    "pants",
    "jeans",
    "jacket",
    "hoodie",
    "sweater",
    "dress",
    "coat",
    "shorts",
    "top",
    "fashion",
  ];

  if (shoeKeywords.some((word) => productType.includes(word))) {
    return SHOE_SIZES;
  }

  if (clothingKeywords.some((word) => productType.includes(word))) {
    return CLOTHING_SIZES;
  }

  return [];
}

function Stars({ rating = 0, size = "text-sm" }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${size}`}
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={
            star <= Math.round(Number(rating))
              ? "text-amber-400"
              : "text-gray-300"
          }
        >
          ★
        </span>
      ))}
    </span>
  );
}

function SectionHeading({ children }) {
  return <h2 className="mb-3 text-lg font-bold text-gray-900">{children}</h2>;
}

function ServiceItem({ icon, title, description }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-base">
        {icon}
      </div>

      <div className="min-w-0">
        <h4 className="text-base font-semibold text-gray-900">{title}</h4>

        <p className="mt-0.5 text-base leading-5 text-gray-500">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cartItems, addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewError, setReviewError] = useState("");

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [notice, setNotice] = useState("");

  const availableColors = normalizeProductColors(product?.colors);
  const availableSizes = getProductSizeOptions(product);

  const isShoe =
    availableSizes.length > 0 &&
    availableSizes.every((size) => /^\d+(\.\d+)?$/.test(size));

  const images = product ? getImagesForColor(product, selectedColor) : [""];

  const selectedColorName = selectedColor?.name || "";

  const stock = Math.max(0, Number(product?.stock || 0));

  const cartQuantity = cartItems
    .filter((item) => String(item._id) === String(product?._id))
    .reduce((total, item) => total + Number(item.quantity || 0), 0);

  const remainingStock = Math.max(0, stock - cartQuantity);

  const averageRating =
    reviews.length > 0
      ? reviews.reduce(
          (total, review) => total + Number(review.rating || 0),
          0,
        ) / reviews.length
      : Number(product?.rating || 0);

  const canReview = Boolean(getCurrentUser());

  // Load product
  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setError("");
      setNotice("");
      setSelectedImage(0);
      setQuantity(1);
      setSelectedSize("");

      try {
        const result = await getProductById(id);

        const productData =
          result?.product || result?.data?.product || result?.data || result;

        if (!productData?._id) {
          throw new Error("Product not found.");
        }

        if (!cancelled) {
          setProduct(productData);

          const colors = normalizeProductColors(productData.colors);

          setSelectedColor(colors[0] || null);
          setSelectedImage(0);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Unable to load this product.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Load reviews
  useEffect(() => {
    let cancelled = false;

    async function loadReviews() {
      setReviewsLoading(true);
      setReviewError("");

      try {
        const result = await getProductReviews(id);

        if (!cancelled) setReviews(getList(result));
      } catch (err) {
        if (!cancelled) {
          setReviewError(
            err?.response?.data?.message || "Reviews could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    }

    loadReviews();

    return () => {
      cancelled = true;
    };
  }, [id]);

  function validatePurchase() {
    setNotice("");
    setError("");

    if (stock <= 0) {
      setError("This product is currently out of stock.");
      return false;
    }

    if (availableSizes.length > 0 && !selectedSize) {
      setError("Please select a size before continuing.");

      document
        .getElementById("product-sizes")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });

      return false;
    }

    if (quantity > remainingStock) {
      setError(
        `Only ${remainingStock} more item(s) can be added to your cart.`,
      );
      return false;
    }

    return true;
  }

  function createCartProduct() {
    return {
      ...product,
      image: getImageUrl(
        images[selectedImage] || product.image || product.thumbnail || "",
      ),
      selectedColor: selectedColor
        ? {
            name: selectedColor.name,
            hex: selectedColor.hex,
            image: selectedColor.image || "",
            images: selectedColor.images || [],
          }
        : null,
      selectedSize: selectedSize || null,
      size: selectedSize || null,
    };
  }

  function handleAddToCart() {
    if (!product || !validatePurchase()) return;

    const cartProduct = createCartProduct();

    for (let i = 0; i < quantity; i += 1) {
      addToCart(cartProduct);
    }

    setNotice("Product added to your cart.");
  }

  function handleBuyNow() {
    if (!product || !validatePurchase()) return;

    const cartProduct = createCartProduct();

    for (let i = 0; i < quantity; i += 1) {
      addToCart(cartProduct);
    }

    navigate("/checkout");
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    setReviewError("");

    const user = getCurrentUser();

    if (!user) {
      navigate("/login");
      return;
    }

    if (!reviewComment.trim()) {
      setReviewError("Please write a comment for your review.");
      return;
    }

    setReviewSubmitting(true);

    try {
      const userId = user._id || user.id;

      const myReview = reviews.find((review) => {
        const reviewUserId =
          review.user?._id ||
          review.user?.id ||
          review.userId?._id ||
          review.userId ||
          review.author?._id ||
          review.author?.id;

        return (
          reviewUserId && userId && String(reviewUserId) === String(userId)
        );
      });

      const reviewData = {
        rating: reviewRating,
        comment: reviewComment.trim(),
      };

      if (myReview) {
        await updateReview(id, reviewData);
      } else {
        await createReview(id, reviewData);
      }

      const refreshedReviews = await getProductReviews(id);

      setReviews(getList(refreshedReviews));
      setReviewComment("");
      setReviewRating(5);
    } catch (err) {
      setReviewError(
        err?.response?.data?.message ||
          "Unable to submit your review. Please check your login and review API.",
      );
    } finally {
      setReviewSubmitting(false);
    }
  }

  // Loading
  if (loading) {
    return (
      <>
        <Navbar />

        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-gray-900" />
            <p className="mt-4 text-sm text-gray-500">Loading product...</p>
          </div>
        </div>
      </>
    );
  }

  // Product unavailable
  if (error && !product) {
    return (
      <>
        <Navbar />

        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-gray-900">
            Product unavailable
          </h1>

          <p className="mt-3 text-sm text-gray-500">{error}</p>

          <Link
            to="/shop"
            className="mt-6 inline-block rounded-lg bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-700"
          >
            Back to Shop
          </Link>
        </div>
      </>
    );
  }

  if (!product) return null;

  const specifications =
    product.specifications && typeof product.specifications === "object"
      ? product.specifications
      : null;

  const description =
    product.description || "No product description is available yet.";

  const category =
    typeof product.category === "object"
      ? product.category?.name || product.category?.title
      : product.category;

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white text-gray-900">
        {/* Breadcrumb */}
        <div className="border-b border-gray-100">
          <div className="mx-auto max-w-7xl px-4 py-3 text-xs text-gray-500 sm:px-6 lg:px-8">
            <Link to="/shop" className="hover:text-gray-900">
              Shop
            </Link>

            <span className="mx-2">/</span>

            {category && (
              <>
                <span>{category}</span>
                <span className="mx-2">/</span>
              </>
            )}

            <span className="text-gray-900">{product.name}</span>
          </div>
        </div>

        {/* PRODUCT GALLERY AND DETAILS */}
        <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {/* IMPORTANT:
              items-stretch makes both columns the same height.
              Do NOT change this to items-start. */}
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
            {/* LEFT COLUMN: STICKY IMAGE GALLERY */}
            <div className="relative min-w-0">
              {/* The sticky element stays at top-24 while the right column scrolls */}
              <div className="lg:sticky lg:top-24 lg:z-10">
                <div className="overflow-hidden rounded-2xl bg-gray-50">
                  <div className="flex h-[280px] items-center justify-center p-4 sm:h-[340px] lg:h-[420px]">
                    {images[selectedImage] ? (
                      <img
                        src={images[selectedImage]}
                        alt={product.name}
                        className="h-full w-full object-contain"
                        onError={(event) => {
                          event.currentTarget.style.visibility = "hidden";
                        }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-sm text-gray-400">
                        No image available
                      </div>
                    )}
                  </div>
                </div>

                {/* Thumbnails */}
                {images.filter(Boolean).length > 1 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
                    {images.filter(Boolean).map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => setSelectedImage(index)}
                        aria-label={`View product image ${index + 1}`}
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-gray-50 p-1 transition ${
                          selectedImage === index
                            ? "border-gray-900"
                            : "border-transparent hover:border-gray-300"
                        }`}
                      >
                        <img
                          src={image}
                          alt={`${product.name} ${index + 1}`}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {category && (
                  <p className="mt-3 text-xs text-gray-500">
                    Category:{" "}
                    <span className="font-semibold text-gray-800">
                      {category}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: PRODUCT INFORMATION */}
            <div className="min-w-0 space-y-4">
              {/* Title and rating */}
              <div>
                {product.brand && (
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-gray-500">
                    {typeof product.brand === "object"
                      ? product.brand.name
                      : product.brand}
                  </p>
                )}

                <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                  {product.name}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Stars rating={averageRating} size="text-base" />

                  <span className="text-sm font-medium text-gray-700">
                    {Number(averageRating).toFixed(1)}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById("product-reviews")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                    className="text-sm text-gray-500 underline underline-offset-4 hover:text-gray-900"
                  >
                    {reviews.length} review(s)
                  </button>
                </div>
              </div>

              {/* Price and stock */}
              <div className="border-b border-gray-200 pb-3">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl font-bold">
                    {formatPrice(product.price)}
                  </span>

                  {product.originalPrice &&
                    Number(product.originalPrice) > Number(product.price) && (
                      <span className="text-xl text-gray-400 line-through">
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}

                  {product.originalPrice &&
                    Number(product.originalPrice) > Number(product.price) && (
                      <span className="rounded-md bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-600">
                        {Math.round(
                          ((Number(product.originalPrice) -
                            Number(product.price)) /
                            Number(product.originalPrice)) *
                            100,
                        )}
                        % OFF
                      </span>
                    )}
                </div>

                <p
                  className={`mt-2 text-sm font-medium ${
                    stock > 0 ? "text-green-700" : "text-red-600"
                  }`}
                >
                  {stock > 0
                    ? `${stock} item(s) in stock`
                    : "Currently out of stock"}
                </p>

                {product.shortDescription && (
                  <p className="mt-2 text-xl leading-5 text-gray-600">
                    {product.shortDescription}
                  </p>
                )}
              </div>

              {/* Color selector */}
              {availableColors.length > 0 && (
                <section aria-label="Choose product color">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Color
                    </h2>

                    <span className="text-base text-gray-600">
                      {selectedColorName}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {availableColors.map((color) => {
                      const isSelected = selectedColor?.name === color.name;

                      return (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => {
                            setSelectedColor(color);
                            setSelectedImage(0);
                            setError("");
                            setNotice("");
                          }}
                          aria-label={`Select ${color.name}`}
                          aria-pressed={isSelected}
                          title={color.name}
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                            isSelected
                              ? "border-gray-900 ring-2 ring-gray-900 ring-offset-2"
                              : "border-gray-200 hover:border-gray-500"
                          }`}
                        >
                          <span
                            className="h-6 w-6 rounded-full border border-black/10"
                            style={{ backgroundColor: color.hex }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-2 text-sm text-gray-500">
                    Selected color:{" "}
                    <span className="font-medium text-gray-900">
                      {selectedColorName}
                    </span>
                  </p>
                </section>
              )}

              {/* Size selector */}
              {availableSizes.length > 0 && (
                <section id="product-sizes">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-gray-900">
                      {isShoe ? "Select Shoe Size" : "Select Clothing Size"}
                    </h2>

                    {selectedSize && (
                      <span className="text-base text-gray-600">
                        Selected: {selectedSize}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {availableSizes.map((size) => {
                      const isSelected = selectedSize === size;

                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => {
                            setSelectedSize(size);
                            setError("");
                            setNotice("");
                          }}
                          aria-pressed={isSelected}
                          className={`flex min-h-9 min-w-10 items-center justify-center rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                            isSelected
                              ? "border-gray-900 bg-gray-900 text-white"
                              : "border-gray-300 bg-white text-gray-800 hover:border-gray-900"
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-2 text-[16px] text-gray-500">
                    Please select your preferred size before adding this product
                    to your cart.
                  </p>
                </section>
              )}

              {/* Quantity */}
              <div>
                <label
                  htmlFor="product-quantity"
                  className="mb-2 block text-base font-semibold"
                >
                  Quantity
                </label>

                <div className="inline-flex items-center overflow-hidden rounded-lg border border-gray-300">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) => Math.max(1, current - 1))
                    }
                    disabled={quantity <= 1}
                    className="h-9 w-9 text-xl hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>

                  <span
                    id="product-quantity"
                    className="min-w-10 text-center text-lg font-semibold"
                  >
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) =>
                        Math.min(Math.max(1, remainingStock), current + 1),
                      )
                    }
                    disabled={quantity >= remainingStock}
                    className="h-9 w-9 text-xl hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Cart and Buy buttons */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={stock <= 0 || quantity > remainingStock}
                  className="rounded-2xl border border-gray-900 px-5 py-2.5 text-lg font-semibold text-gray-900 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Add to Cart
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={stock <= 0 || quantity > remainingStock}
                  className="rounded-xl bg-gray-900 px-5 py-2.5 text-lg font-semibold text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Buy Now
                </button>
              </div>

              {/* Success */}
              {notice && (
                <div
                  role="status"
                  className="rounded-lg bg-green-50 p-3 text-base text-green-800"
                >
                  {notice}{" "}
                  <Link to="/cart" className="font-semibold underline">
                    View cart
                  </Link>
                </div>
              )}

              {/* Error */}
              {error && (
                <p role="alert" className="text-base text-red-600">
                  {error}
                </p>
              )}

              {/* Shipping information */}
              <div className="rounded-3xl border border-gray-200 p-3 sm:p-4">
                <SectionHeading>Shipping Information</SectionHeading>

                <div className="space-y-5">
                  <ServiceItem
                    icon="🚚"
                    title="Delivery information"
                    description="Delivery options and estimated delivery details will be shown when available at checkout."
                  />

                  <ServiceItem
                    icon="📦"
                    title="Order tracking"
                    description="Check your order status and tracking details when they are available for your order."
                  />

                  <ServiceItem
                    icon="💳"
                    title="Shipping fee"
                    description="Your shipping fee is calculated at checkout."
                  />
                </div>
              </div>

              {/* Services and benefits */}
              <div className="rounded-2xl border border-gray-200 p-3 sm:p-4">
                <SectionHeading>Services &amp; Benefits</SectionHeading>

                <div className="space-y-3">
                  <ServiceItem
                    icon="📦"
                    title="Order tracking"
                    description="Follow your order status through the order information available in your account."
                  />

                  <ServiceItem
                    icon="↩️"
                    title="Returns"
                    description="Review the applicable return policy and eligibility before requesting a return."
                  />

                  <ServiceItem
                    icon="🛡️"
                    title="Warranty"
                    description="Warranty coverage depends on the product and its applicable warranty terms."
                  />

                  <ServiceItem
                    icon="💬"
                    title="Customer support"
                    description="Contact the store through its available customer support channel for assistance."
                  />
                </div>
              </div>

              {/* Payment methods */}
              <div className="border-t border-gray-200 pt-3">
                <p className="mb-2 text-base font-semibold text-gray-700">
                  Payment methods
                </p>

                <PaymentIcons />
              </div>

              {/* SKU and availability */}
              {(product.sku || product.stock !== undefined) && (
                <div className="border-t border-gray-200 pt-3 text-base text-gray-500">
                  {product.sku && (
                    <p>
                      SKU:{" "}
                      <span className="font-medium text-gray-800">
                        {product.sku}
                      </span>
                    </p>
                  )}

                  <p className="mt-2">
                    Availability:{" "}
                    <span className="font-medium text-gray-800">
                      {stock > 0 ? "In stock" : "Out of stock"}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* DESCRIPTION, SPECIFICATIONS AND REVIEWS
            This section stays OUTSIDE the sticky grid. */}
        <section className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            {/* Description */}
            <section id="product-description">
              <SectionHeading>Product Description</SectionHeading>

              <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <div className="whitespace-pre-line text-base leading-7 text-gray-600">
                  {description}
                </div>
              </div>
            </section>

            {/* Specifications */}
            {specifications && Object.keys(specifications).length > 0 && (
              <section>
                <SectionHeading>Specifications</SectionHeading>

                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                  <div className="divide-y divide-gray-100">
                    {Object.entries(specifications).map(([key, value]) => (
                      <div
                        key={key}
                        className="grid grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-3"
                      >
                        <span className="text-base font-semibold capitalize text-gray-800">
                          {key.replace(/([A-Z])/g, " $1")}
                        </span>

                        <span className="break-words text-base text-gray-600 sm:col-span-2">
                          {typeof value === "object"
                            ? JSON.stringify(value)
                            : String(value ?? "—")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Customer reviews */}
            <section id="product-reviews">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <SectionHeading>Customer Reviews</SectionHeading>

                  <div className="flex items-center gap-2">
                    <Stars rating={averageRating} size="text-lg" />

                    <span className="text-base font-semibold">
                      {Number(averageRating).toFixed(1)} / 5
                    </span>

                    <span className="text-sm text-gray-500">
                      ({reviews.length} review(s))
                    </span>
                  </div>
                </div>
              </div>

              {/* Review form */}
              <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <h3 className="text-base font-bold">Write a Review</h3>

                {!canReview ? (
                  <p className="mt-3 text-base leading-6 text-gray-600">
                    Please{" "}
                    <Link
                      to="/login"
                      className="font-semibold text-gray-900 underline underline-offset-4"
                    >
                      log in
                    </Link>{" "}
                    to write a review.
                  </p>
                ) : (
                  <form
                    onSubmit={handleReviewSubmit}
                    className="mt-4 space-y-4"
                  >
                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Your rating
                      </label>

                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`Rate ${star} out of 5`}
                            className={`text-3xl transition ${
                              star <= reviewRating
                                ? "text-amber-400"
                                : "text-gray-300"
                            }`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="review-comment"
                        className="mb-2 block text-base font-semibold"
                      >
                        Your review
                      </label>

                      <textarea
                        id="review-comment"
                        value={reviewComment}
                        onChange={(event) =>
                          setReviewComment(event.target.value)
                        }
                        rows={4}
                        maxLength={2000}
                        required
                        placeholder="Share your experience with this product..."
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
                      />
                    </div>

                    {reviewError && (
                      <p role="alert" className="text-base text-red-600">
                        {reviewError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={reviewSubmitting}
                      className="rounded-xl bg-gray-900 px-5 py-2.5 text-base font-semibold text-white transition hover:bg-gray-700 disabled:opacity-50"
                    >
                      {reviewSubmitting ? "Submitting..." : "Submit Review"}
                    </button>
                  </form>
                )}
              </div>

              {/* Review list */}
              {reviewsLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
                  Loading reviews...
                </div>
              ) : reviews.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white p-6 text-center">
                  <p className="text-base font-semibold">No reviews yet</p>

                  <p className="mt-2 text-sm text-gray-500">
                    Be the first to share your experience.
                  </p>

                  {reviewError && (
                    <p className="mt-3 text-xs text-red-600">{reviewError}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review, index) => {
                    const reviewer =
                      review.user?.name ||
                      review.user?.username ||
                      review.author?.name ||
                      review.name ||
                      "Customer";

                    return (
                      <article
                        key={review._id || review.id || index}
                        className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-bold text-gray-900">
                              {reviewer}
                            </h3>

                            <div className="mt-1">
                              <Stars rating={review.rating} size="text-sm" />
                            </div>
                          </div>

                          {review.createdAt && (
                            <time className="text-xs text-gray-500">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </time>
                          )}
                        </div>

                        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-gray-600">
                          {review.comment ||
                            review.text ||
                            "No written comment."}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </section>

        {/* Back to shop */}
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-black"
          >
            <span aria-hidden="true">←</span>
            Continue Shopping
          </Link>
        </div>
      </main>
    </>
  );
}
