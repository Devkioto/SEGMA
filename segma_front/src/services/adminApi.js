import api from "./api";

const buildQuery = (values) =>
  new URLSearchParams(
    Object.entries(values).filter(([, value]) => value !== "" && value != null)
  ).toString();

export const getAdminDashboardStats = (range = 30) => api.get(`/api/admin/dashboard?range=${range}`);
export const getAdminOrders = (page = 1, filters = {}) =>
  api.get(`/api/admin/orders?${buildQuery({ ...filters, page })}`);
export const updateOrderFulfillment = (orderId, fulfillmentStatus) =>
  api.patch(`/api/admin/orders/${orderId}/fulfillment`, {
    fulfillment_status: fulfillmentStatus,
  });
// Categories are watch collections; brandId links a collection to its brand.
export const createAdminCategory = (name, brandId = null) =>
  api.post("/api/admin/categories", { name, brand_id: brandId });
export const updateAdminCategoryBrand = (categoryId, brandId) =>
  api.patch(`/api/admin/categories/${categoryId}`, { brand_id: brandId });
export const deleteAdminCategory = (categoryId) =>
  api.delete(`/api/admin/categories/${categoryId}`);
export const createAdminBrand = (name) =>
  api.post("/api/admin/brands", { name });
export const deleteAdminBrand = (brandId) =>
  api.delete(`/api/admin/brands/${brandId}`);
export const createAdminCaseMaterial = (material) =>
  api.post("/api/admin/case-materials", material, {
    headers: { "Content-Type": undefined },
  });
export const deleteAdminCaseMaterial = (materialId) =>
  api.delete(`/api/admin/case-materials/${materialId}`);
export const getAdminPosts = (page = 1, filters = {}) =>
  api.get(`/api/admin/posts?${buildQuery({ ...filters, page })}`);
export const getAdminAuctions = (page = 1, filters = {}) =>
  api.get(`/api/admin/auctions?${buildQuery({ ...filters, page })}`);
export const getAdminActivity = (page = 1, filters = {}) => {
  return api.get(`/api/admin/activity?${buildQuery({ ...filters, page })}`);
};
export const deleteAdminPost = (postId) =>
  api.delete(`/api/admin/posts/${postId}`);
export const deleteAdminComment = (postId, commentId) =>
  api.delete(`/api/admin/posts/${postId}/comments/${commentId}`);
