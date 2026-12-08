import { useCallback, useEffect, useState } from "react";
import { getAdminOrders, updateOrderFulfillment } from "../../services/adminApi";
import { formatCurrency } from "../../utils/cartUtils";
import { downloadAdminCsv } from "../../utils/adminCsv";
import AdminPagination from "./AdminPagination";

const fulfillmentStatuses = [
  "unfulfilled",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Something went wrong.";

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

  if (loading && orders.length === 0) {
    return <p className="rounded-xl bg-white p-6 text-gray-600">Loading orders...</p>;
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Order management</h2>
        <p className="mt-1 text-sm text-gray-500">
          Review payment details and update fulfillment without changing payment status.
        </p>
      </div>
      <form onSubmit={handleSearch} className="flex flex-col gap-3 md:flex-row">
        <input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search order ID, customer, or email..."
          className="min-w-0 flex-1 rounded border border-gray-300 p-3"
        />
        <select
          value={paymentFilter}
          onChange={(event) => {
            setPaymentFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by payment status"
          className="rounded border border-gray-300 p-3"
        >
          <option value="">All payment statuses</option>
          <option value="succeeded">Succeeded</option>
          <option value="paid">Paid</option>
          <option value="pending_payment">Pending payment</option>
          <option value="failed">Failed</option>
        </select>
        <select
          value={fulfillmentFilter}
          onChange={(event) => {
            setFulfillmentFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by fulfillment status"
          className="rounded border border-gray-300 p-3"
        >
          <option value="">All fulfillment statuses</option>
          {fulfillmentStatuses.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <button type="submit" className="rounded border px-4 py-2">
          Search
        </button>
        <button
          type="button"
          onClick={() =>
            downloadAdminCsv("orders-page.csv", [
              { label: "Order ID", value: (order) => order.id },
              { label: "Customer", value: (order) => order.user?.first_name },
              { label: "Email", value: (order) => order.user?.email },
              { label: "Payment status", value: (order) => order.payment?.status ?? order.status },
              { label: "Fulfillment status", value: (order) => order.fulfillment_status },
              { label: "Total", value: (order) => order.total_price },
              { label: "Created", value: (order) => order.created_at },
            ], orders)
          }
          disabled={!orders.length}
          className="rounded border px-4 py-2 disabled:opacity-50"
        >
          Export this page
        </button>
      </form>
      {errorMessage && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      {orders.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-gray-600">No orders found.</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-xl bg-white p-5 shadow">
              <div className="flex flex-col justify-between gap-4 border-b pb-4 md:flex-row md:items-start">
                <div>
                  <h3 className="font-semibold text-gray-900">Order #{order.id}</h3>
                  <p className="text-sm text-gray-600">
                    {order.user?.first_name ?? "Customer"} ·{" "}
                    {order.user?.email ?? "No email"}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {order.created_at ? new Date(order.created_at).toLocaleString() : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 text-sm">
                  <span className="rounded-full bg-gray-100 px-3 py-1">
                    Payment: {order.payment?.status ?? order.status ?? "unknown"}
                  </span>
                  <label className="flex items-center gap-2">
                    <span className="font-medium">Fulfillment</span>
                    <select
                      value={order.fulfillment_status ?? "unfulfilled"}
                      onChange={(event) => {
                        const next = event.target.value;
                        // Cancelling a paid order refunds the buyer, so ask first
                        if (next === "cancelled" && order.status === "paid") {
                          setConfirmCancel(order);
                        } else {
                          handleStatusChange(order.id, next);
                        }
                      }}
                      disabled={updatingId === order.id || order.fulfillment_status === "cancelled"}
                      className="rounded border border-gray-300 p-2 disabled:opacity-60"
                    >
                      {fulfillmentStatuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              <div className="grid gap-3 py-4 sm:grid-cols-2">
                {(order.items ?? []).map((item) => (
                  <div key={item.id} className="flex items-center gap-3 text-sm">
                    {item.main_img && (
                      <img
                        src={item.main_img}
                        alt={item.title}
                        className="h-12 w-12 rounded object-cover"
                      />
                    )}
                    <div>
                      <p className="font-medium text-gray-800">{item.title}</p>
                      {item.strap && <p className="text-gray-500">Strap: {item.strap}</p>}
                      <p className="text-gray-500">
                          Qty {item.quantity} · Line total {formatCurrency(Number(item.price) || 0)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col justify-between gap-2 border-t pt-3 text-sm sm:flex-row">
                <p className="text-gray-600">
                  Ship to: {order.shipping_address || "Not provided"}
                </p>
                <p className="font-semibold text-gray-900">
                  Total: {formatCurrency(Number(order.total ?? order.total_price) || 0)}
                  <span className="ml-1 font-normal text-gray-500">incl. VAT</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
      {confirmCancel && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Cancel and refund order #{confirmCancel.id}?</h3>
            <p className="mt-2 text-sm text-gray-600">
              {formatCurrency(Number(confirmCancel.total ?? confirmCancel.total_price) || 0)} will be refunded to the
              customer's card through Stripe and the watches go back in stock. The customer is notified by email.
              This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmCancel(null)}
                className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-800"
              >
                Keep order
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmCancel.id;
                  setConfirmCancel(null);
                  handleStatusChange(id, "cancelled");
                }}
                className="rounded bg-[#C40D2E] px-4 py-2 text-sm text-white"
              >
                Cancel and refund
              </button>
            </div>
          </div>
        </div>
      )}
      <AdminPagination
        page={page}
        lastPage={lastPage}
        onPageChange={setPage}
        loading={loading}
      />
    </section>
  );
}

export default OrderManagement;
