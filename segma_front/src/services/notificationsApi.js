import api from "./api";

// Latest notifications for the header bell (+ total unread count)
export const getNotifications = (limit = 3) =>
  api.get(`/api/notifications?limit=${limit}`);
// Full history: params { page, status: "unread", type }
export const getNotificationHistory = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)
  );
  return api.get(`/api/notifications/history?${query.toString()}`);
};
export const markNotificationRead = (id) =>
  api.patch(`/api/notifications/${id}/read`);
export const markAllNotificationsRead = () =>
  api.patch("/api/notifications/read-all");
export const deleteNotification = (id) =>
  api.delete(`/api/notifications/${id}`);
// Settings: -> { types: [{ key, label, description, group, essential, enabled }] }
export const getNotificationPreferences = () =>
  api.get("/api/notifications/preferences");
export const updateNotificationPreferences = (preferences) =>
  api.put("/api/notifications/preferences", { preferences });
