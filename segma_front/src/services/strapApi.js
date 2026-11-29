import api from "./api";

// Admin strap library -> [{ id, name, description, reference, material, color_name, color_hex, clasp, image, watches_count }]
export const getStraps = () => api.get("/api/admin/straps");
export const createStrap = (formData) =>
  api.post("/api/admin/straps", formData, { headers: { "Content-Type": undefined } });
// Files require multipart, so updates are sent as POST + _method=PUT
export const updateStrap = (id, formData) => {
  formData.append("_method", "PUT");
  return api.post(`/api/admin/straps/${id}`, formData, { headers: { "Content-Type": undefined } });
};
export const deleteStrap = (id) => api.delete(`/api/admin/straps/${id}`);
