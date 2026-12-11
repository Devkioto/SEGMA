import api from "./api";

// -> { average, count, distribution: {5..1}, ratings: [...], can_rate, my_rating }
export const getWatchRatings = (watchId) => api.get(`/api/watches/${watchId}/ratings`);

// Only customers who bought the watch; sending again updates their rating
export const rateWatch = (watchId, { rating, comment }) =>
  api.post(`/api/watches/${watchId}/ratings`, { rating, comment });
