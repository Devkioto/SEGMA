import api from "./api";

export const getUser = () => api.get("/api/user");
// Admin: give (true) or remove (false) a user's PRO membership
export const setUserPro = (userId, isPro) =>
  api.patch(`/api/admin/users/${userId}/pro`, { is_pro: isPro });

export const getUsers = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== "" && value != null)
  );
  return api.get(`/api/users?${query.toString()}`);
};
