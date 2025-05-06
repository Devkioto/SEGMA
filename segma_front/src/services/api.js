import axios from "axios";
import { getCookie } from "../utils/cookieUtils";
console.log("Cookie value:", getCookie("XSRF-TOKEN"));
const baseURL = import.meta.env.VITE_API_URL;
const api = axios.create({
  baseURL: baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-XSRF-TOKEN": decodeURIComponent(getCookie("XSRF-TOKEN")),
  },
});

// Optional: global response error handler

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API error:", error);
    return Promise.reject(error);
  }
);

export default api;
