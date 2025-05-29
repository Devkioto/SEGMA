import api from "./api";

export const getAuctions = () => api.get("/api/auctions");
export const getTopAuctions = () => api.get("/api/auctions/top");
export const getAuction = (id) => api.get(`/api/auctions/${id}`);
export const placeAmountBid = (auctionId, bidAmount) =>
  api.post(`/api/auctions/${auctionId}/bid`, { bid: bidAmount });
