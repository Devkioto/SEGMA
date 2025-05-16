import { getCookie, syncToCookie } from "./cookieUtils";



export const syncFavoriteCookie = (items) => {
  syncToCookie("favorite", items);
};

export const getFavoriteItemsFromCookie = () => {
  const cookie = getCookie("favorite");
  try {
    if (!cookie) {
      syncFavoriteCookie([]);
      return [];
    }
    return JSON.parse(cookie);
  } catch (e) {
    // Reset cookie if parsing fails
    return [];
  }
};