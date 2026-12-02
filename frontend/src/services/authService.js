import api from "./api";

// Register customer
export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

// Login customer
export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

// Get logged-in user
export const getMe = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

// Update profile
export const updateProfile = async (profileData) => {
  const response = await api.patch("/auth/profile", profileData);
  return response.data;
};

// Change password
export const changePassword = async (passwordData) => {
  const response = await api.patch("/auth/change-password", passwordData);
  return response.data;
};
