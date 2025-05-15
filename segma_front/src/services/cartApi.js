import api from "./api";

export const VerifyItems = (items) => api.post("api/cart/verify",{items});


