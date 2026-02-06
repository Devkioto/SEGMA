import axios from "axios";
import { getCookie } from "../utils/cookieUtils";

const baseURL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL,
  withCredentials: true, // Send cookies with requests
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest", // Required for Sanctum
  },
  // Add timeout to prevent hanging requests
  timeout: 10000,
});

// ✅ Dynamically attach CSRF token before each request
api.interceptors.request.use((config) => {
  const token = getCookie("XSRF-TOKEN");
  if (token) {
    config.headers["X-XSRF-TOKEN"] = decodeURIComponent(token);
  }
  return config;
});

// ✅ Response interceptor for better error handling and performance
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle network errors
    if (!error.response) {
      console.error("Network error:", error.message);
    }
    
    // 401 = unauthorized: clear local auth state
    if (error.response?.status === 401) {
      const hadUser = !!localStorage.getItem("user");
      localStorage.removeItem("user");
      // Only redirect when session expired (we had a user), never when just browsing logged out
      // This prevents reload loop: fetchUser 401 → redirect → reload → fetchUser 401 → ...
      if (hadUser) {
        const path = window.location.pathname;
        const isAuthPage = ["/login", "/signup", "/forgot-password"].some((p) => path === p) || path.startsWith("/password-reset/");
        if (!isAuthPage) {
          window.location.href = "/login";
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
