import api from "./api";

export const getUser = () => api.get("/api/user");
export const getUsers = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== "" && value != null)
  );
  return api.get(`/api/users?${query.toString()}`);
};
