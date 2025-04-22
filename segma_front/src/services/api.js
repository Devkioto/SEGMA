import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL;
const api = axios.create({
  baseURL: baseURL, // or just '/api' in dev
//   withCredentials: true, // if you use cookies / sessions
  headers: {
    "Content-Type": "application/json",
    // send token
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
