import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getAdminOrders, updateOrderFulfillment } from "../../services/adminApi";
import { formatCurrency } from "../../utils/cartUtils";
import { downloadAdminCsv } from "../../utils/adminCsv";
import {
  NEXT_ACTION,
  ORDER_STEPS,
  formatOrderDate,
  formatOrderTime,
  orderState,
  orderTotals,
} from "../../utils/orderStatus";
import Order_Progress from "../Order_Progress";
import AdminPagination from "./AdminPagination";

const FULFILLMENT_FILTERS = [
  ...ORDER_STEPS.map((s) => ({ value: s.key, label: s.key === "unfulfilled" ? "To prepare" : s.label })),
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_FILTERS = [
  { value: "succeeded", label: "Paid" },
  { value: "pending_payment", label: "Awaiting payment" },
  { value: "refunded", label: "Refunded" },
  { value: "failed", label: "Failed" },
];

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Something went wrong.";

const fieldClass =
  "h-11 border border-neutral-200 bg-white px-3 text-sm text-neutral-800 outline-none transition-colors focus:border-neutral-900";

function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [fulfillmentFilter, setFulfillmentFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const loadOrders = useCallback(async (pageNumber) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const response = await getAdminOrders(pageNumber, {
        search,
        payment_status: paymentFilter,
        fulfillment_status: fulfillmentFilter,
      });
      const payload = response.data;
      const orderList = payload?.data ?? payload;
      if (!Array.isArray(orderList)) {
        throw new Error("The orders response was invalid.");
      }
      setOrders(orderList);
      setPage(payload?.meta?.current_page ?? payload?.current_page ?? pageNumber);
      setLastPage(payload?.meta?.last_page ?? payload?.last_page ?? 1);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [fulfillmentFilter, paymentFilter, search]);

  useEffect(() => {
    loadOrders(page);
  }, [loadOrders, page]);

  const handleStatusChange = async (orderId, fulfillmentStatus) => {
    setUpdatingId(orderId);
    setErrorMessage("");
    try {
      const response = await updateOrderFulfillment(orderId, fulfillmentStatus);
      const updatedOrder = response.data?.order;
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? {
                ...order,
                fulfillment_status: updatedOrder?.fulfillment_status ?? fulfillmentStatus,
                status: updatedOrder?.status ?? order.status,
                payment: updatedOrder?.payment ?? order.payment,
              }
            : order
        )
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      await loadOrders(page);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const exportCsv = () =>
    downloadAdminCsv("orders-page.csv", [
      { label: "Order ID", value: (order) => order.id },
      { label: "Customer", value: (order) => order.user?.full_name ?? order.user?.first_name },
      { label: "Email", value: (order) => order.user?.email },
      { label: "Payment status", value: (order) => order.payment?.status ?? order.status },
      { label: "Fulfillment status", value: (order) => order.fulfillment_status },
      { label: "Total incl. VAT", value: (order) => order.total ?? order.total_price },
      { label: "Created", value: (order) => order.created_at },
    ], orders);

  return (
    <section className="space-y-6">
      {/* Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#C40D2E]">Admin</p>
          <h2 className="mt-1 text-3xl font-light tracking-wide text-neutral-900">Orders</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Move each order forward as you prepare it. The customer is emailed at every step.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!orders.length}
          className="h-10 border border-neutral-300 px-4 text-xs uppercase tracking-[0.15em] text-neutral-700 transition-colors hover:border-neutral-900 disabled:opacity-40"
        >
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <form onSubmit={handleSearch} className="flex flex-col gap-2 bg-white p-3 ring-1 ring-black/5 md:flex-row">
        <input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by order number, name or email"
          className={`${fieldClass} min-w-0 flex-1`}
        />
        <select
          value={paymentFilter}
          onChange={(event) => {
            setPaymentFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by payment"
          className={fieldClass}
        >
          <option value="">Any payment</option>
          {PAYMENT_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
        <select
          value={fulfillmentFilter}
          onChange={(event) => {
            setFulfillmentFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by progress"
          className={fieldClass}
        >
          <option value="">Any progress</option>
          {FULFILLMENT_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
        <button
          type="submit"
          className="h-11 bg-neutral-900 px-6 text-xs uppercase tracking-[0.15em] text-white transition-colors hover:bg-black"
        >
          Search
        </button>
      </form>

      {errorMessage && (
        <p role="alert" className="border-l-2 border-[#C40D2E] bg-white px-4 py-3 text-sm text-[#C40D2E] ring-1 ring-black/5">
          {errorMessage}
        </p>
      )}

      {loading && orders.length === 0 ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-56 animate-pulse bg-white ring-1 ring-black/5" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white py-16 text-center ring-1 ring-black/5">
          <p className="text-lg font-light text-neutral-700">No orders found</p>
          <p className="mt-1 text-sm text-neutral-400">Try another search or filter.</p>
        </div>
      ) : (
        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {orders.map((order) => (
            <AdminOrderCard
              key={order.id}
              order={order}
              busy={updatingId === order.id}
              onStatus={(status) => handleStatusChange(order.id, status)}
              onCancel={() => setConfirmCancel(order)}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {confirmCancel && (
          <CancelDialog
            order={confirmCancel}
            onClose={() => setConfirmCancel(null)}
            onConfirm={() => {
              const id = confirmCancel.id;
              setConfirmCancel(null);
              handleStatusChange(id, "cancelled");
            }}
          />
        )}
      </AnimatePresence>

      <AdminPagination page={page} lastPage={lastPage} onPageChange={setPage} loading={loading} />
    </section>
  );
}

function AdminOrderCard({ order, busy, onStatus, onCancel }) {
  const state = orderState(order);
  const { subtotal, vat, total } = orderTotals(order);
  const fulfillment = order.fulfillment_status || "unfulfilled";
  const closed = state.key === "cancelled" || state.key === "refunded";
  const canProgress = state.key === "paid" || state.key === "delivered";
  const next = canProgress ? NEXT_ACTION[fulfillment] : null;
  const customerName = order.user?.full_name?.trim() || order.payment?.billing_name || "Customer";

  return (
    <article className={`bg-white ring-1 ring-black/5 transition-opacity ${busy ? "opacity-70" : ""}`}>
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-neutral-900 text-sm font-light text-white">
            {customerName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-neutral-900 sm:text-base">
              <span className="font-medium">Order #{order.id}</span>
              <span className="mx-2 text-neutral-300">·</span>
              <span className="font-light">{customerName}</span>
            </p>
            <p className="mt-0.5 break-all text-sm text-neutral-500">{order.user?.email ?? order.payment?.email ?? "No email"}</p>
            <p className="mt-1 text-xs text-neutral-400">
              {formatOrderDate(order.created_at)} at {formatOrderTime(order.created_at)}
            </p>
          </div>
        </div>
        <span className={`px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] ${state.tone}`}>
          {state.label}
        </span>
      </header>

      {/* Body: items | shipping & totals */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_300px]">
        <ul className="min-w-0 divide-y divide-neutral-100 px-4 sm:px-6">
          {(order.items ?? []).map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-4 sm:gap-4">
              <div className="shrink-0 bg-[#f5f5f5] p-2">
                {item.main_img ? (
                  <img src={item.main_img} alt={item.title} className="h-14 w-14 object-contain" />
                ) : (
                  <div className="h-14 w-14" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-neutral-900 sm:truncate">{item.title}</p>
                {item.strap && <p className="truncate text-xs text-neutral-500">Strap · {item.strap}</p>}
                <p className="mt-0.5 text-xs text-neutral-400">Quantity {item.quantity}</p>
              </div>
              <p className="whitespace-nowrap text-sm text-neutral-900">{formatCurrency(Number(item.price) || 0)}</p>
            </li>
          ))}
        </ul>

        <aside className="space-y-5 border-t border-neutral-100 bg-[#f5f5f5] px-4 py-5 sm:px-6 md:border-l md:border-t-0">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-neutral-400">Ship to</p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-700">
              {order.payment?.billing_name && (
                <>
                  {order.payment.billing_name}
                  <br />
                </>
              )}
              {order.shipping_address || "Not provided"}
            </p>
          </div>
          <dl className="space-y-1 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between text-neutral-500">
              <dt>Subtotal</dt>
              <dd>{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-neutral-500">
              <dt>VAT (20%)</dt>
              <dd>{formatCurrency(vat)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-base font-medium text-neutral-900">
              <dt>Total</dt>
              <dd>{formatCurrency(total)}</dd>
            </div>
          </dl>
        </aside>
      </div>

      {/* Progress + actions */}
      <footer className="flex flex-col gap-5 border-t border-neutral-100 px-4 py-5 sm:px-6 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          {closed ? (
            <p className="text-sm text-neutral-500">
              {state.key === "refunded"
                ? "Cancelled and refunded through Stripe. Watches were put back in stock."
                : "This order was cancelled."}
            </p>
          ) : state.key === "unpaid" ? (
            <p className="text-sm text-neutral-500">Waiting for payment. It can't be prepared until it is paid.</p>
          ) : state.key === "review" ? (
            <p className="text-sm text-amber-700">The amount paid doesn't match the order total. Check it in Stripe before shipping.</p>
          ) : (
            <Order_Progress fulfillment={fulfillment} onSelect={onStatus} disabled={busy} />
          )}
        </div>

        {!closed && (
          <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="whitespace-nowrap text-[11px] uppercase tracking-[0.1em] text-neutral-400 sm:text-xs sm:tracking-[0.15em] underline-offset-4 transition-colors hover:text-[#C40D2E] hover:underline disabled:opacity-40"
            >
              {state.key === "unpaid" ? "Cancel order" : "Cancel & refund"}
            </button>
            {next && (
              <button
                type="button"
                onClick={() => onStatus(next.to)}
                disabled={busy}
                className="flex h-11 items-center gap-2 whitespace-nowrap bg-[#C40D2E] px-4 text-[11px] uppercase tracking-[0.1em] sm:px-6 sm:text-xs sm:tracking-[0.15em] text-white transition-colors hover:bg-[#a00a26] disabled:opacity-60"
              >
                {busy ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : null}
                {next.label}
                {!busy && <span aria-hidden>→</span>}
              </button>
            )}
            {canProgress && !next && (
              <span className="text-xs uppercase tracking-[0.15em] text-emerald-700">Completed</span>
            )}
          </div>
        )}
      </footer>
    </article>
  );
}

function CancelDialog({ order, onClose, onConfirm }) {
  const paid = orderState(order).key !== "unpaid";
  const { total } = orderTotals(order);

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-md bg-white p-8 shadow-2xl"
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[10px] uppercase tracking-[0.3em] text-[#C40D2E]">Order #{order.id}</p>
        <h3 className="mt-2 text-2xl font-light text-neutral-900">
          {paid ? "Cancel and refund?" : "Cancel this order?"}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
          {paid
            ? `${formatCurrency(total)} will be refunded to the customer's card through Stripe, the watches go back in stock and the customer is emailed. This cannot be undone.`
            : "This order was never paid, so nothing is refunded. It will be closed. This cannot be undone."}
        </p>
        <div className="mt-8 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 border border-neutral-300 px-5 text-xs uppercase tracking-[0.15em] text-neutral-700 hover:border-neutral-900"
          >
            Keep order
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-11 bg-[#C40D2E] px-5 text-xs uppercase tracking-[0.15em] text-white hover:bg-[#a00a26]"
          >
            {paid ? "Cancel & refund" : "Cancel order"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default OrderManagement;
