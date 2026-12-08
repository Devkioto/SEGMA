// Shared order status helpers for the customer and admin order screens.

export const ORDER_STEPS = [
  { key: "unfulfilled", label: "Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export const stepIndex = (fulfillment) => {
  const i = ORDER_STEPS.findIndex((s) => s.key === (fulfillment || "unfulfilled"));
  return i === -1 ? 0 : i;
};

export const NEXT_ACTION = {
  unfulfilled: { to: "processing", label: "Start processing" },
  processing: { to: "shipped", label: "Mark as shipped" },
  shipped: { to: "delivered", label: "Mark as delivered" },
};

// Overall state of an order, combining payment and fulfillment
export const orderState = (order) => {
  const paymentStatus = order.payment?.status;
  if (order.status === "refunded" || paymentStatus === "refunded") {
    return { key: "refunded", label: "Refunded", tone: "bg-neutral-200 text-neutral-700" };
  }
  if (order.fulfillment_status === "cancelled") {
    return { key: "cancelled", label: "Cancelled", tone: "bg-neutral-200 text-neutral-700" };
  }
  if (order.status === "amount_mismatch") {
    return { key: "review", label: "Needs review", tone: "bg-amber-100 text-amber-800" };
  }
  const paid = order.status === "paid" || paymentStatus === "succeeded";
  if (!paid) {
    return { key: "unpaid", label: "Awaiting payment", tone: "bg-amber-100 text-amber-800" };
  }
  if (order.fulfillment_status === "delivered") {
    return { key: "delivered", label: "Delivered", tone: "bg-emerald-50 text-emerald-700" };
  }
  return { key: "paid", label: "Paid", tone: "bg-emerald-50 text-emerald-700" };
};

export const orderTotals = (order) => {
  const subtotal = (order.items ?? []).reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const total = Number(order.total) || subtotal * 1.2;
  return { subtotal, vat: total - subtotal, total };
};

export const formatOrderDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : "";

export const formatOrderTime = (value) =>
  value ? new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "";
