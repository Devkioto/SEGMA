import Cookies from "js-cookie";

export const getCookie = (name) => Cookies.get(name) || null;

export const setCookie = (name, value, options = {expires : 7}) => {
  Cookies.set(name, value, { ...options, path: "/" });
}

export const deleteCookie = (name) => {
  Cookies.remove(name, { path: "/" });
};

// Cart and favorites live in localStorage: as cookies they were sent with every request
// and grew past nginx's header limit ("Request Header Or Cookie Too Large").
export const syncToStorage = (name, value) => {
  localStorage.setItem(name, JSON.stringify(value));
  deleteCookie(name);
};

// Falls back to the old cookie once, so carts saved before the switch aren't lost
export const getStored = (name) => localStorage.getItem(name) ?? getCookie(name);