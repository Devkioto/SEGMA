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
// Admin: show/hide on the public site (reversible), or delete permanently
export const setAuctionVisibility = (auctionId, visible) =>
  api.patch(`/api/admin/auctions/${auctionId}/visibility`, { visible });
export const deleteAuction = (auctionId) =>
  api.delete(`/api/admin/auctions/${auctionId}`);
export const endAuction = (auctionId) =>
  api.post(`/api/auctions/${auctionId}/end`);
