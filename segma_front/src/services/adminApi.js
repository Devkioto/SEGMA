import api from "./api";

export const getAdminDashboardStats = () => api.get("/api/admin/dashboard");
export const getAdminOrders = (page = 1) =>
  api.get(`/api/admin/orders?page=${page}`);
export const updateOrderFulfillment = (orderId, fulfillmentStatus) =>
  api.patch(`/api/admin/orders/${orderId}/fulfillment`, {
    fulfillment_status: fulfillmentStatus,
  });
export const createAdminCategory = (name) =>
  api.post("/api/admin/categories", { name });
export const deleteAdminCategory = (categoryId) =>
  api.delete(`/api/admin/categories/${categoryId}`);
export const createAdminCaseMaterial = (material) =>
  api.post("/api/admin/case-materials", material, {
    headers: { "Content-Type": undefined },
  });
export const deleteAdminCaseMaterial = (materialId) =>
  api.delete(`/api/admin/case-materials/${materialId}`);
export const getAdminPosts = (page = 1) =>
  api.get(`/api/admin/posts?page=${page}`);
export const deleteAdminPost = (postId) =>
  api.delete(`/api/admin/posts/${postId}`);
export const deleteAdminComment = (postId, commentId) =>
  api.delete(`/api/admin/posts/${postId}/comments/${commentId}`);
