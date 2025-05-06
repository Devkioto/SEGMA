import api from "./api";

export const restMyPassword = (credentials) => api.post("/reset-password",credentials);
export const forgetMypassword = (email) => api.post("/forgot-password", { email });
export const login = (credentials) => api.post("/login", credentials);