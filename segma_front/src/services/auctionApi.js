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
export const endAuction = (auctionId) =>
  api.post(`/api/auctions/${auctionId}/end`);
