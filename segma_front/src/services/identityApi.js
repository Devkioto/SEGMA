import api from "./api";

// --- User: identity verification (ID card / passport) needed before bidding ---
export const getMyIdentity = () => api.get("/api/identity-verification");
export const submitIdentity = (formData) =>
  api.post("/api/identity-verification", formData, { headers: { "Content-Type": undefined } });

// --- Admin ---
export const getIdentityVerifications = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== "" && value != null)
  );
  return api.get(`/api/admin/identity-verifications?${query.toString()}`);
};
export const getIdentityVerification = (id) => api.get(`/api/admin/identity-verifications/${id}`);
/** Document image as a Blob (front | back | selfie); never a public URL */
export const getIdentityDocument = (id, file) =>
  api.get(`/api/admin/identity-verifications/${id}/document/${file}`, { responseType: "blob" });
/** { status: "approved" | "rejected", rejection_reason?, bidding_limit?, grant_pro? } */
export const reviewIdentity = (id, data) => api.patch(`/api/admin/identity-verifications/${id}`, data);
