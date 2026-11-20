import api from "./api";

export const createProIntent = (plan) =>
  api.post("/api/pro/intent", { plan });

export const confirmProMembership = (payment_intent_id) =>
  api.post("/api/pro/confirm", { payment_intent_id });
