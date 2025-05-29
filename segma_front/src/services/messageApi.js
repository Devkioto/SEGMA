import api from "./api";

export const getMessages = (auctionId) => api.get(`/api/auctions/${auctionId}/messages`);
export const sendMessage = (auctionId, message) => api.post('/api/messages',{content: message, auction_id: auctionId});