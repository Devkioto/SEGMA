import api from "./api";

export const confirmPayment = (data) => api.post("/api/payment/confirm", data);
