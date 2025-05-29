import api from "./api";

export const createOrder = (orderData) => api.post('/api/orders', orderData);
export const completeOrder = (orderId) => api.put(`/api/orders/${orderId}/complete`);
export const getUserOrders = () => api.get('/api/orders/user');

