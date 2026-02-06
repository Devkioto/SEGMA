/**
 * Debug utility functions for cart operations
 */

export const logCookieData = (cookieName, data) => {
  if (process.env.NODE_ENV === "development") {
    console.log(`[${cookieName} Cookie]`, data);
  }
};

export const logCartValidation = (items) => {
  if (process.env.NODE_ENV === "development") {
    console.log("[Cart Validation]", {
      itemCount: items.length,
      items: items,
      timestamp: new Date().toISOString(),
    });
  }
};
