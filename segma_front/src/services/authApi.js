import api from "./api";

export const restMyPassword = (credentials) => api.post("/reset-password",credentials);
export const forgetMypassword = (email) => api.post("/forgot-password", { email });
export const login = (credentials) => api.post("/login", credentials);
export const register = (formData) =>
  api.post("/register", formData, {
    headers: {
      "Content-Type": undefined, // Let Axios auto-set it (important!)
    },
  });
export const logout = () => api.post("/logout");