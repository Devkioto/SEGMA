import { getStored, syncToStorage } from "./cookieUtils";



export const syncFavoriteCookie = (items) => {
  syncToStorage("favorite", items);
};

export const getFavoriteItemsFromCookie = () => {
  const cookie = getStored("favorite");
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
