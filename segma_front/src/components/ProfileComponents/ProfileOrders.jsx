import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import ProfileLayout from "./ProfileLayout";
import { getUserOrders } from "../../services/OrderApi";
import { formatCurrency } from "../../utils/cartUtils";

const ORDER_STEPS = ["pending", "processing", "shipped", "delivered"];

const STEP_LABELS = {
  pending: "Order Placed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
};

const STEP_ICONS = {
  pending: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  processing: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  shipped: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
    </svg>
  ),
  delivered: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  ),
};

function OrderStepper({ status }) {
  const cancelled = status === "cancelled";
  const activeIndex = ORDER_STEPS.indexOf(status);

  if (cancelled) {
    return (
      <div className="flex items-center gap-2 mt-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Cancelled
        </span>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex items-center">
        {ORDER_STEPS.map((step, i) => {
          const done = i <= activeIndex;
          const current = i === activeIndex;
          return (
            <React.Fragment key={step}>
              {/* Circle */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    done
                      ? "bg-[#C40D2E] text-white"
                      : "bg-gray-200 text-gray-400"
                  } ${current ? "ring-2 ring-[#C40D2E] ring-offset-1" : ""}`}
                >
                  {STEP_ICONS[step]}
                </div>
                <span
                  className={`mt-1 text-[10px] font-medium text-center leading-tight max-w-[52px] ${
                    done ? "text-[#C40D2E]" : "text-gray-400"
                  }`}
                >
                  {STEP_LABELS[step]}
                </span>
              </div>
              {/* Connector line */}
              {i < ORDER_STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mb-4 mx-1 transition-colors ${
                    i < activeIndex ? "bg-[#C40D2E]" : "bg-gray-200"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

function OrderCard({ order }) {
  const refunded = order.status === "refunded" || order.payment?.status === "refunded";
  const paid = !refunded && (order.status === "paid" || order.payment?.status === "succeeded");
  const step = !order.fulfillment_status || order.fulfillment_status === "unfulfilled" ? "pending" : order.fulfillment_status;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
        <div>
          <span className="text-xs text-gray-400 font-medium">Order</span>
          <span className="ml-1 text-sm font-bold text-gray-700">#{order.id}</span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              refunded
                ? "bg-gray-200 text-gray-700"
                : paid
                ? "bg-green-100 text-green-700"
                : "bg-yellow-100 text-yellow-700"
            }`}
          >
            {refunded ? "Refunded" : paid ? "Paid" : "Unpaid"}
          </span>
          <span className="text-sm font-bold text-gray-800">
            {formatCurrency(Number(order.total) || 0)}
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="px-5 pt-4 space-y-3">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-3">
            {item.main_img && (
              <img
                src={item.main_img}
                alt={item.title}
                className="w-12 h-12 object-contain rounded-lg bg-gray-50 border border-gray-100 shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">
                {item.title || "Watch"}
              </p>
              {item.strap && <p className="text-xs text-gray-500 truncate">Strap: {item.strap}</p>}
              <p className="text-xs text-gray-400">
                Qty: {item.quantity} · {formatCurrency(Number(item.price) || 0)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Stepper */}
      <div className="px-5 pb-5">
        <OrderStepper status={step} />
      </div>
    </motion.div>
  );
}

function ProfileOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    getUserOrders()
      .then((res) => setOrders(res.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ProfileLayout>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">My Orders</h1>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 space-y-3 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-12 bg-gray-100 rounded" />
                <div className="h-8 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg font-medium">Could not load your orders.</p>
            <p className="text-sm mt-1">Please try again later.</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <svg className="w-14 h-14 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <p className="text-gray-600 font-semibold text-lg mb-1">No orders yet</p>
            <p className="text-gray-400 text-sm mb-6">Your purchases will appear here once you place an order.</p>
            <Link
              to="/catalogue"
              className="inline-block px-6 py-2 bg-[#C40D2E] text-white text-sm font-semibold rounded-lg hover:bg-[#a00a26] transition-colors"
            >
              Browse Catalogue
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </ProfileLayout>
  );
}

export default ProfileOrders;
