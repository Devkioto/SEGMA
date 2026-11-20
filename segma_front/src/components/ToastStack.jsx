import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { subscribeToToasts } from "../utils/toast";

const AUTO_DISMISS_MS = 5000;

export default function ToastStack() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    return subscribeToToasts((toast) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, ...toast }]);
      setTimeout(
        () => setToasts((prev) => prev.filter((t) => t.id !== id)),
        AUTO_DISMISS_MS
      );
    });
  }, []);

  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto max-w-xs bg-white border border-gray-200 rounded-xl shadow-2xl px-4 py-3 flex items-start gap-3"
          >
            {t.icon && <span className="text-xl shrink-0 mt-0.5">{t.icon}</span>}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 leading-snug">
                {t.title}
              </p>
              {t.message && (
                <p className="text-xs text-gray-500 mt-0.5 leading-snug">
                  {t.message}
                </p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="shrink-0 text-gray-300 hover:text-gray-500 text-xs leading-none mt-0.5"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
