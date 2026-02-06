import api from "./api";

export const restMyPassword = (credentials) => api.post("/api/auth/reset-password",credentials);
export const forgetMypassword = (email) => api.post("/api/auth/forgot-password", { email });
export const login = (credentials) => api.post("/api/auth/login", credentials);
export const register = (formData) =>
  api.post("/api/auth/register", formData, {
    headers: {
      "Content-Type": undefined, // Let Axios auto-set it (important!)
    },
  });
export const logout = () => api.post("/api/auth/logout");