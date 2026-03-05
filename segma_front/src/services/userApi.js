import api from "./api";

export const getUser = () => api.get("/api/user");
export const getUsers = () => api.get("/api/users");
