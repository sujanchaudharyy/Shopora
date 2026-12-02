
import api from "./api.js";

export const getReviewSummary = async () => {
  const response = await api.get("/reviews/summary");
  return response.data;
};

export const getProductReviews = async (productId) => {
  const response = await api.get(`/reviews/product/${productId}`);
  return response.data;
};

export const createReview = async (productId, reviewData) => {
  const response = await api.post(
    `/reviews/product/${productId}`,
    reviewData
  );
  return response.data;
};

export const updateReview = async (productId, reviewData) => {
  const response = await api.put(
    `/reviews/product/${productId}`,
    reviewData
  );
  return response.data;
};
