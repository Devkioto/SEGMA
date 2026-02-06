import api from "./api";

/**
 * Verify cart items with the backend
 * Ensures all items are available and in stock
 * @param {Array} items - Array of cart items with id and quantity
 */
export const VerifyItems = (items) => {
  // Ensure items are in correct format before sending
  const normalizedItems = items.map((item) => ({
    id: parseInt(item.id, 10),
    quantity: Math.max(1, parseInt(item.quantity, 10) || 1),
  }));

  if (import.meta.env.DEV) {
    console.log("📤 Sending to verify:", normalizedItems);
  }

  return api.post("api/cart/verify", { items: normalizedItems });
};


