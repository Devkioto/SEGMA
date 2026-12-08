import api from "./api";

export const checkoutQuote = (items) => api.post("/api/checkout/quote", { items });
export const checkout = (data) => api.post("/api/checkout", data);
export const getUserOrders = () => api.get("/api/user/orders");
