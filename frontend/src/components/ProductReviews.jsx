import { useCallback, useEffect, useState } from "react";
import api from "../services/api.js";

const StarDisplay = ({ rating = 0 }) => (
  <span
    className="text-amber-500"
    aria-label={`${Number(rating).toFixed(1)} out of 5 stars`}
  >
    {"★".repeat(Math.round(rating))}
    <span className="text-gray-300">
      {"★".repeat(5 - Math.round(rating))}
    </span>
  </span>
);

export default function ProductReviews({ productId, onReviewChanged }) {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  let currentUser = null;

  try {
    currentUser = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    currentUser = null;
  }

  const currentUserId = currentUser?._id || currentUser?.id;

  const myReview = reviews.find(
    (review) =>
      String(review.user?._id || review.user) === String(currentUserId)
  );

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(`/reviews/product/${productId}`);
      const data = response.data;

      setReviews(data.reviews || []);
      setAverageRating(Number(data.averageRating || 0));
      setReviewCount(Number(data.reviewCount || 0));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load reviews."
      );
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    if (myReview && !editing) {
      setRating(myReview.rating);
      setComment(myReview.comment);
    }
  }, [myReview, editing]);

  const startEditing = () => {
    setRating(myReview?.rating || 5);
    setComment(myReview?.comment || "");
    setEditing(true);
    setError("");
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = { rating, comment };

      const response = myReview
        ? await api.put(`/reviews/product/${productId}`, payload)
        : await api.post(`/reviews/product/${productId}`, payload);

      setMessage(response.data.message || "Review saved.");
      setEditing(false);

      await loadReviews();
      onReviewChanged?.();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save your review."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-5 border-t border-gray-200 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-bold text-gray-900">Customer Reviews</h4>

        <div className="text-sm">
          <StarDisplay rating={averageRating} />
          <span className="ml-2 font-semibold text-gray-700">
            {averageRating > 0 ? averageRating.toFixed(1) : "No ratings"}
          </span>
          <span className="ml-1 text-gray-500">
            ({reviewCount})
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="mt-3 text-sm text-emerald-700">
          {message}
        </p>
      )}

      {token && (!myReview || editing) && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Your rating
            </label>

            <div className="flex gap-1" role="group" aria-label="Choose rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  aria-pressed={rating === star}
                  className={`text-2xl transition ${
                    star <= rating ? "text-amber-500" : "text-gray-300"
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor={`review-comment-${productId}`}
              className="mb-1 block text-sm font-semibold text-gray-700"
            >
              Your review
            </label>

            <textarea
              id={`review-comment-${productId}`}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              minLength={3}
              maxLength={1000}
              required
              rows={3}
              placeholder="Share your experience with this product..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : myReview
                  ? "Update Review"
                  : "Submit Review"}
            </button>

            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError("");
                }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {!token && (
        <p className="mt-3 text-sm text-gray-500">
          Log in to submit a product review.
        </p>
      )}

      {token && myReview && !editing && (
        <button
          type="button"
          onClick={startEditing}
          className="mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          Edit your review
        </button>
      )}

      <div className="mt-4 space-y-4">
        {loading ? (
          <p className="text-sm text-gray-500">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-gray-500">
            No reviews yet. Be the first to review this product.
          </p>
        ) : (
          reviews.map((review) => (
            <article
              key={review._id}
              className="rounded-lg bg-gray-50 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-gray-800">
                  {review.user?.name || "Shopora customer"}
                </p>

                <StarDisplay rating={review.rating} />
              </div>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                {review.comment}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                {review.createdAt
                  ? new Date(review.createdAt).toLocaleDateString()
                  : ""}
                {review.updatedAt &&
                review.createdAt &&
                new Date(review.updatedAt).getTime() >
                  new Date(review.createdAt).getTime() + 1000
                  ? " · Edited"
                  : ""}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
};
