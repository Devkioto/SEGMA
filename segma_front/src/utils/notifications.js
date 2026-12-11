// Shared helpers for the notification bell, the Notifications page and toasts.

/** Icon per notification type */
export const NOTIFICATION_ICONS = {
  post_comment: "💬",
  comment_reply: "↩️",
  post_like: "❤️",
  outbid: "⚠️",
  auction_won: "🏆",
  auction_result: "🏆", // admin: an auction ended (who won)
  order_updated: "📦",
  pro_activated: "⭐",
  pro_revoked: "⭐",
  bid_cancelled: "🚫",
  identity_update: "🪪",
  identity_submitted: "🪪", // admin: a user sent their ID
  new_order: "🛒", // admin: a customer paid for an order
  listing_update: "⌚", // a member's watch was approved, rejected or sold
  listing_submitted: "⌚", // admin: a member listed a watch
};

export const notificationIcon = (type) => NOTIFICATION_ICONS[type] ?? "🔔";

/** Where clicking a notification should take the user */
export const notificationRoute = (notification) => {
  const data = notification?.data ?? {};
  // Admin auction results open the dashboard (Auctions → Manage shows the winner)
  if (notification?.type === "auction_result" || notification?.type === "identity_submitted" || notification?.type === "new_order") return "/dashboard";
  if (notification?.type === "identity_update") return "/verification";
  if (notification?.type === "listing_update") return "/watches";
  if (notification?.type === "listing_submitted") return "/dashboard";
  if (data.auction_id) return `/auctions/${data.auction_id}`;
  if (data.order_id) return "/orders";
  if (data.post_id) return "/community";
  if (notification?.type === "pro_activated" || notification?.type === "pro_revoked") return "/services";
  return null;
};

/** "just now", "5m ago", "3h ago", "2d ago", then a date */
export const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};
