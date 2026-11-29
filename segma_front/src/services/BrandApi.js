import api from "./api";

// -> [{ id, name, collections: [{ id, name }] }]
export const getBrands = () => api.get("/api/brands");
