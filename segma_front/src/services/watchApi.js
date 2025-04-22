import api from "./api";

export const getAllWatches = () => api.get("/watches");
export const getWatch = (id) => api.get(`/watches/${id}`);
