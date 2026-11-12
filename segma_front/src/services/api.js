import axios from "axios";
import { getCookie } from "../utils/cookieUtils";
import { getStore } from "../utils/storeInjector";
import { clearUser } from "../features/user/userSlice";
import { logger } from "../utils/loggingService";

const baseURL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = getCookie("XSRF-TOKEN");
  if (token) {
    config.headers["X-XSRF-TOKEN"] = decodeURIComponent(token);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      logger.error("Network error", error.message);
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      const store = getStore();
      if (store) {
        store.dispatch(clearUser());
      }
      const hadUser = !!localStorage.getItem("user");
      localStorage.removeItem("user");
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
