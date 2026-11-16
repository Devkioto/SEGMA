import { useCallback, useEffect, useState } from "react";
import { getAdminOrders, updateOrderFulfillment } from "../../services/adminApi";
import { formatCurrency } from "../../utils/cartUtils";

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
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const loadOrders = useCallback(async (pageNumber) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const response = await getAdminOrders(pageNumber);
      const payload = response.data;
      const orderList = payload?.data ?? payload;
      if (!Array.isArray(orderList)) {
        throw new Error("The orders response was invalid.");
      }
      setOrders(orderList);
      setPage(payload?.current_page ?? pageNumber);
      setLastPage(payload?.last_page ?? 1);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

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
            ? { ...order, fulfillment_status: updatedOrder?.fulfillment_status ?? fulfillmentStatus }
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
                      onChange={(event) =>
                        handleStatusChange(order.id, event.target.value)
                      }
                      disabled={updatingId === order.id}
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
                  Total: {formatCurrency(Number(order.total_price) || 0)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page <= 1 || loading}
          className="rounded border px-4 py-2 disabled:opacity-50"
        >
          Previous
        </button>
        <span className="text-sm text-gray-600">Page {page} of {lastPage}</span>
        <button
          type="button"
          onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
          disabled={page >= lastPage || loading}
          className="rounded border px-4 py-2 disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </section>
  );
}

export default OrderManagement;
