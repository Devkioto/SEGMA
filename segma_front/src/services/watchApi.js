import api from "./api";

export const getWatches = (params) => api.get(`/api/watches${params?`?${params}&limit=100`:`?limit=100`}`);
export const getWatch = (id) => api.get(`/api/watches/${id}`);
export const AddWatchInfo = (watch) => api.post("api/watches", watch,{
    headers: {
      "Content-Type": undefined, // Let Axios auto-set it (important!)
    },
  } );
export const deleteWatch = (id) => api.delete(`/watches/${id}`);
export const updateWatch = (id, watch) => api.put(`/watches/${id}`, watch);
