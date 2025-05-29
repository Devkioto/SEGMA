import api from "./api";

export const createPaymentIntent = (data) => api.post("/api/payment/intent", data);
export const confirmPayment = (data) => api.post("/api/payment/confirm", data);