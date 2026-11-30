import api from "./api";

export const getAuctions = () => api.get("/api/auctions");
export const getTopAuctions = () => api.get("/api/auctions/top");
export const getAuction = (id) => api.get(`/api/auctions/${id}`);
export const placeAmountBid = (auctionId, bidAmount) =>
  api.post(`/api/auctions/${auctionId}/bid`, { bid: bidAmount });
export const createAuction = (auction) =>
  api.post("/api/auctions", auction, {
    headers: {
      "Content-Type": undefined,
    },
  });
export const verifyAuction = (auctionId) =>
  api.post(`/api/auctions/${auctionId}/verify`);
export const startAuction = (auctionId, endsAt) =>
  api.post(
    `/api/auctions/${auctionId}/start`,
    endsAt ? { ends_at: endsAt } : {}
  );
// Admin: full details of one auction incl. OBS settings (stream key, RTMP URL)
export const getAdminAuction = (auctionId) => api.get(`/api/admin/auctions/${auctionId}`);
// Admin: edit (ends_at / extend_minutes / start_at / starting_bid / min_bid_increment / background_image)
export const updateAdminAuction = (auctionId, data) => {
  if (data instanceof FormData) {
    data.append("_method", "PATCH");
    return api.post(`/api/admin/auctions/${auctionId}`, data, { headers: { "Content-Type": undefined } });
  }
  return api.patch(`/api/admin/auctions/${auctionId}`, data);
};
// Admin: show/hide on the public site (reversible), or delete permanently
export const setAuctionVisibility = (auctionId, visible) =>
  api.patch(`/api/admin/auctions/${auctionId}/visibility`, { visible });
export const deleteAuction = (auctionId) =>
  api.delete(`/api/admin/auctions/${auctionId}`);
// Admin: every bid of an auction, and cancelling a fake one (reason required)
export const getAuctionBids = (auctionId) => api.get(`/api/admin/auctions/${auctionId}/bids`);
export const cancelAuctionBid = (auctionId, bidId, reason) =>
  api.post(`/api/admin/auctions/${auctionId}/bids/${bidId}/cancel`, { reason });
export const endAuction = (auctionId) =>
  api.post(`/api/auctions/${auctionId}/end`);
