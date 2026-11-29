import api from "./api";

export const getWatches = (params) => {
  const query =
    typeof params === "string"
      ? new URLSearchParams(params)
      : new URLSearchParams(params ?? {});
  if (!query.has("limit")) query.set("limit", "100");
  return api.get(`/api/watches?${query.toString()}`);
};
export const getWatch = (id) => api.get(`/api/watches/${id}`);
export const AddWatchInfo = (watch) => api.post("api/watches", watch,{
    headers: {
      "Content-Type": undefined, // Let Axios auto-set it (important!)
    },
  } );
export const deleteWatch = (id) => api.delete(`/api/watches/${id}`);
// flags: { is_exclusive?: boolean, is_new_arrival?: boolean }
export const updateWatchShowcase = (id, flags) =>
  api.patch(`/api/watches/${id}/showcase`, flags);
// -> { counts: { limit, is_exclusive, is_new_arrival } }
export const getWatchShowcaseSummary = () =>
  api.get(`/api/admin/watches/showcase`);
export const updateWatch = (id, watch) =>
  api.post(`/api/watches/${id}`, watch, {
    headers: {
      "Content-Type": undefined,
    },
  });
