import { getStored, syncToStorage } from "./cookieUtils";
import { logCookieData, logCartValidation } from "./debugCart";

export const formatCurrency = (value, currency = "USD") => {
  const symbols = {
    USD: "$",
    EUR: "€",
    MAD: "د.م",
  };

  const symbol = symbols[currency] || "$";

  return `${symbol} ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const calculateTotal = (items) =>
  items.reduce((acc, item) => {
    const itemTotal = (item.price || 0) * (item.quantity || 0);
    return acc + itemTotal;
  }, 0);

export const syncCartCookie = (items) => {
  syncToStorage("cart", items);
  logCookieData("cart", items);
};

/**
 * Retrieve and normalize cart items from cookie
 * Ensures all IDs are numeric and quantities are valid
 */
export const getCartItemsFromCookie = () => {
  const cookie = getStored("cart");
  try {
    if (!cookie) {
      syncCartCookie([]);
      return [];
    }
    
    let items = JSON.parse(cookie);

    if (!Array.isArray(items)) {
      console.warn("Cart cookie is not an array, resetting...");
      syncCartCookie([]);
      return [];
    }
    
    // Normalize items - ensure IDs are numeric and required fields exist
    items = items
      .map((item) => {
        if (!item || typeof item !== "object") {
          console.warn("Invalid item in cart:", item);
          return null;
        }

        return {
          ...item,
          id: parseInt(item.id, 10), // Convert ID to number
          quantity: Math.max(1, parseInt(item.quantity, 10) || 1), // Ensure quantity is at least 1
          price: parseFloat(item.price) || 0, // Ensure price is a number
        };
      })
      .filter((item) => item !== null && !isNaN(item.id) && item.id > 0); // Filter out invalid items

    logCartValidation(items);
    return items;
  } catch (e) {
    console.error("Error parsing cart cookie:", e);
    // Reset cookie if parsing fails
    syncCartCookie([]);
    return [];
  }
};
