import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import ProfileLayout from "./ProfileLayout";
import Order_Progress from "../Order_Progress";
import { getUserOrders } from "../../services/OrderApi";
import { formatCurrency } from "../../utils/cartUtils";
import { formatOrderDate, orderState, orderTotals } from "../../utils/orderStatus";

const STATUS_COPY = {
  unfulfilled: "Your payment was received. We will start preparing your order shortly.",
  processing: "Our team is inspecting and packing your timepiece with care.",
  shipped: "Your order has left our workshop and is on its way to you.",
  delivered: "Delivered. We hope you enjoy your new timepiece.",
};

function OrderCard({ order, index }) {
  const state = orderState(order);
  const { subtotal, vat, total } = orderTotals(order);
  const closed = state.key === "cancelled" || state.key === "refunded";
  const items = order.items ?? [];

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden bg-white ring-1 ring-black/5"
    >
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-neutral-100 px-6 py-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-neutral-400">Order</p>
          <p className="mt-1 text-xl font-light tracking-wide text-neutral-900">#{order.id}</p>
        </div>
        <div className="text-right">
          <span className={`inline-block px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] ${state.tone}`}>
            {state.label}
          </span>
          <p className="mt-1.5 text-xs text-neutral-400">{formatOrderDate(order.created_at)}</p>
        </div>
      </header>

      {/* Progress */}
      <div className="border-b border-neutral-100 px-6 py-6">
        {closed ? (
          <p className="text-sm text-neutral-500">
            {state.key === "refunded"
              ? "This order was cancelled and your payment refunded. It can take 5–10 business days to appear on your card."
              : "This order was cancelled."}
          </p>
        ) : (
          <>
            <Order_Progress fulfillment={order.fulfillment_status} />
            <p className="mt-5 text-center text-sm text-neutral-500">
              {STATUS_COPY[order.fulfillment_status || "unfulfilled"]}
            </p>
          </>
        )}
      </div>

      {/* Items */}
      <ul className="divide-y divide-neutral-100 px-6">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-4">
            <Link to={`/details/${item.id}`} className="shrink-0 bg-[#f5f5f5] p-2">
              {item.main_img ? (
                <img src={item.main_img} alt={item.title} className="h-16 w-16 object-contain" />
              ) : (
                <div className="h-16 w-16" />
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-neutral-900">{item.title || "Watch"}</p>
              {item.strap && <p className="truncate text-xs text-neutral-500">Strap · {item.strap}</p>}
              <p className="mt-0.5 text-xs text-neutral-400">Quantity {item.quantity}</p>
            </div>
            <p className="whitespace-nowrap text-sm text-neutral-900">{formatCurrency(Number(item.price) || 0)}</p>
          </li>
        ))}
      </ul>

      {/* Footer */}
      <footer className="grid gap-6 bg-[#f5f5f5] px-6 py-5 sm:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-neutral-400">Shipping to</p>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
            {order.payment?.billing_name && (
              <>
                {order.payment.billing_name}
                <br />
              </>
            )}
            {order.shipping_address || "—"}
          </p>
        </div>
        <dl className="space-y-1 text-sm sm:text-right">
          <div className="flex justify-between gap-6 text-neutral-500 sm:justify-end">
            <dt>Subtotal</dt>
            <dd className="sm:w-28">{formatCurrency(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-6 text-neutral-500 sm:justify-end">
            <dt>VAT (20%)</dt>
            <dd className="sm:w-28">{formatCurrency(vat)}</dd>
          </div>
          <div className="flex justify-between gap-6 pt-1 text-base font-medium text-neutral-900 sm:justify-end">
            <dt>Total</dt>
            <dd className="sm:w-28">{formatCurrency(total)}</dd>
          </div>
        </dl>
      </footer>
    </motion.article>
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
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#C40D2E]">Your account</p>
          <h1 className="mt-2 text-3xl font-light tracking-wide text-neutral-900">My Orders</h1>
          {!loading && !error && orders.length > 0 && (
            <p className="mt-1 text-sm text-neutral-400">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </p>
          )}
        </div>

        {loading ? (
          <div className="space-y-5">
            {[1, 2].map((i) => (
              <div key={i} className="animate-pulse space-y-4 bg-white p-6 ring-1 ring-black/5">
                <div className="h-5 w-1/4 bg-neutral-100" />
                <div className="h-px bg-neutral-100" />
                <div className="h-16 bg-neutral-50" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white py-16 text-center ring-1 ring-black/5">
            <p className="text-lg font-light text-neutral-700">We couldn't load your orders.</p>
            <p className="mt-1 text-sm text-neutral-400">Please try again in a moment.</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white py-20 text-center ring-1 ring-black/5">
            <p className="text-xl font-light text-neutral-800">No orders yet</p>
            <p className="mx-auto mt-2 max-w-xs text-sm text-neutral-400">
              Your purchases will appear here once you place an order.
            </p>
            <Link
              to="/catalogue"
              className="mt-8 inline-block bg-[#C40D2E] px-8 py-3 text-xs uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#a00a26]"
            >
              Discover the collection
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order, i) => (
              <OrderCard key={order.id} order={order} index={i} />
            ))}
          </div>
        )}
      </div>
    </ProfileLayout>
  );
}

export default ProfileOrders;
