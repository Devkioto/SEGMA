import api from "./api";

export const getAllWatches = () => api.get("/watches");
export const getWatch = (id) => api.get(`/watches/${id}`);
export const AddWatchInfo = (watch) => api.post("/watches", watch );
export const deleteWatch = (id) => api.delete(`/watches/${id}`);
export const updateWatch = (id, watch) => api.put(`/watches/${id}`, watch);
