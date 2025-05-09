import api from "./api";

export const restMyPassword = (credentials) => api.post("/reset-password",credentials);
export const forgetMypassword = (email) => api.post("/forgot-password", { email });
export const login = (credentials) => api.post("/login", credentials);
export const register = (credentials) => api.post("/register", credentials);
export const logout = () => api.post("/logout");