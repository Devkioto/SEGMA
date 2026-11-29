import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import {
  fetchNotifications,
  readNotification,
  readAllNotifications,
} from "../features/notifications/notificationSlice";
import { useNavigate } from "react-router-dom";

// Map notification type → route to navigate to on click
const notificationRoute = (notification) => {
  const data = notification.data ?? {};
  if (data.auction_id) return `/auctions/${data.auction_id}`;
  if (data.order_id) return `/orders`;
  if (data.post_id) return `/community`;
  return null;
};

const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export default function NotificationBell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, unreadCount, hasFetched } = useSelector(
    (s) => s.notifications
  );
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  // Fetch on first open
  useEffect(() => {
    if (open && !hasFetched) {
      dispatch(fetchNotifications());
    }
  }, [open, hasFetched, dispatch]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleItemClick = (notification) => {
    if (!notification.read_at) dispatch(readNotification(notification.id));
    const route = notificationRoute(notification);
    if (route) navigate(route);
    setOpen(false);
  };

  const handleMarkAll = (e) => {
    e.stopPropagation();
    dispatch(readAllNotifications());
  };

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center justify-center w-8 h-8 text-gray-600 hover:text-[#C40D2E] transition-colors"
        aria-label="Notifications"
      >
        {/* Bell SVG */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V4a2 2 0 10-4 0v1.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {/* Unread badge */}
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#C40D2E] text-white text-[9px] font-bold flex items-center justify-center leading-none"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </motion.span>
        )}
      </button>

      {/* Dropdown panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            // Phones: pinned to the screen edges under the header so it can't overflow.
            // sm+: dropdown anchored under the bell, as before.
            className="fixed left-2 right-2 top-12 sm:absolute sm:left-auto sm:right-0 sm:top-10 sm:w-80 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-800">
                Notifications
                {unreadCount > 0 && (
                  <span className="ml-2 text-[#C40D2E]">({unreadCount})</span>
                )}
              </h3>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAll}
                  className="text-xs text-[#C40D2E] hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>

            {/* List */}
            <ul className="max-h-[60vh] sm:max-h-80 overflow-y-auto divide-y divide-gray-50">
              {items.length === 0 ? (
                <li className="py-10 text-center text-sm text-gray-400">
                  No notifications yet
                </li>
              ) : (
                items.map((n) => (
                  <li key={n.id}>
                    <button
                      onClick={() => handleItemClick(n)}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex gap-3 items-start ${
                        !n.read_at ? "bg-red-50/40" : ""
                      }`}
                    >
                      {/* Unread dot */}
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          !n.read_at ? "bg-[#C40D2E]" : "bg-transparent"
                        }`}
                      />
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium text-gray-800 leading-snug">
                          {n.title}
                        </span>
                        <span className="block text-xs text-gray-500 mt-0.5 leading-snug">
                          {n.message}
                        </span>
                        <span className="block text-[10px] text-gray-400 mt-1">
                          {timeAgo(n.created_at)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
