import Cookies from "js-cookie";

export const getCookie = (name) => Cookies.get(name) || null;

export const setCookie = (name, value, options = {expires : 7}) => {
  Cookies.set(name, value, { ...options, path: "/" });
}

export const deleteCookie = (name) => {
  Cookies.remove(name, { path: "/" });
};

