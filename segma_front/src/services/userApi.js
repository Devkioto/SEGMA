import api from "./api";

export const getUser = () => api.get("/api/user");
// Admin: give (true) or remove (false) a user's PRO membership
export const setUserPro = (userId, isPro) =>
  api.patch(`/api/admin/users/${userId}/pro`, { is_pro: isPro });

// Admin: the most a user may bid on one auction (null = cannot bid yet)
export const setUserBiddingLimit = (userId, biddingLimit) =>
  api.patch(`/api/admin/users/${userId}/bidding-limit`, { bidding_limit: biddingLimit });

export const getUsers = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== "" && value != null)
  );
  return api.get(`/api/users?${query.toString()}`);
};

// The signed-in user's own account
export const updateProfile = (data) => api.patch("/api/user/profile", data);
export const updatePassword = (data) => api.put("/api/user/password", data);
export const uploadAvatar = (file) => {
  const form = new FormData();
  form.append("avatar", file);
  return api.post("/api/user/avatar", form);
};
