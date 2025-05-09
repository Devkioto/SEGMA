import { getCookie } from "./cookieUtils";
import Cookies from "js-cookie";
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
  items.reduce((acc, item) => acc + item.price * item.quantity, 0);

export const syncToCookie = (items) => {
  Cookies.set("cart", JSON.stringify(items), { expires: 7, path: "/" });
};

export const getCartItemsFromCookie = () => {
  const cookie = getCookie("cart");
  try {
    if (!cookie) {
      syncToCookie([]);
      return [];
    }
    return JSON.parse(cookie);
  } catch (e) {
    // Reset cookie if parsing fails
    return [];
  }
};
