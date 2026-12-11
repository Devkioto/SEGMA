import api from "./api";

// Members selling their own watches
export const getMyListings = () => api.get("/api/my/listings");
export const createListing = (formData) => api.post("/api/my/listings", formData);
export const updateListingPrice = (id, price) => api.patch(`/api/my/listings/${id}/price`, { price });
export const withdrawListing = (id) => api.post(`/api/my/listings/${id}/withdraw`);

// Admin
export const getAdminListings = (status) => api.get("/api/admin/listings", { params: status ? { status } : {} });
export const reviewListing = (id, action, note) => api.patch(`/api/admin/listings/${id}`, { action, note });
export const markListingPaidOut = (id) => api.post(`/api/admin/listings/${id}/paid-out`);
