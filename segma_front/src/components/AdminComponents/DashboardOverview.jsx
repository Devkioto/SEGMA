import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClock,
  faShoppingCart,
  faUsers,
  faDollarSign,
  faGavel,
  faBoxesStacked,
} from "@fortawesome/free-solid-svg-icons";
import { getAdminDashboardStats } from "../../services/adminApi";
import { formatCurrency } from "../../utils/cartUtils";
import "./DashboardOverview.css";

function DashboardOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    getAdminDashboardStats()
      .then((response) => {
        if (active) setStats(response.data);
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.response?.data?.error ||
              error.message ||
              "Unable to load dashboard statistics."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-gray-600">Loading dashboard...</p>;
  }

  if (errorMessage || !stats) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 p-6 text-red-700">
        {errorMessage || "Dashboard statistics are unavailable."}
      </p>
    );
  }

  const statCards = [
    { title: "Total Watches", value: stats.total_watches, icon: faClock, color: "bg-blue-500", bg: "bg-blue-50" },
    { title: "Total Orders", value: stats.total_orders, icon: faShoppingCart, color: "bg-green-500", bg: "bg-green-50" },
    { title: "Total Users", value: stats.total_users, icon: faUsers, color: "bg-purple-500", bg: "bg-purple-50" },
    { title: "Successful Payment Revenue", value: formatCurrency(Number(stats.total_revenue) || 0), icon: faDollarSign, color: "bg-yellow-500", bg: "bg-yellow-50" },
    { title: "Live Auctions", value: stats.live_auctions, icon: faGavel, color: "bg-red-500", bg: "bg-red-50" },
    { title: "Low Stock Watches", value: stats.low_stock_watches.length, icon: faBoxesStacked, color: "bg-orange-500", bg: "bg-orange-50" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card, index) => (
          <motion.div
            key={card.title}
            className={`${card.bg} rounded-2xl border-l-4 ${card.color.replace("bg-", "border-")} p-6 shadow-lg`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-600">{card.title}</p>
                <p className="mt-2 text-2xl font-bold text-gray-800">{card.value}</p>
              </div>
              <div className={`${card.color} rounded-full p-4`}>
                <FontAwesomeIcon icon={card.icon} className="text-xl text-white" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-8 shadow-lg">
          <h2 className="mb-6 text-xl font-bold text-gray-800">Watches by Category</h2>
          <div className="space-y-4">
            {stats.category_counts.length ? stats.category_counts.map((category, index) => {
              const percentage = stats.total_watches
                ? Math.min((category.watches_count / stats.total_watches) * 100, 100)
                : 0;
              return (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.08 }}
                >
                  <div className="mb-2 flex justify-between">
                    <span className="font-medium text-gray-700">{category.name}</span>
                    <span className="text-sm text-gray-600">{category.watches_count} watches</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#C40D2E] to-[#a30e0e]"
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.8 }}
                    />
                  </div>
                </motion.div>
              );
            }) : <p className="py-8 text-center text-gray-500">No category data available.</p>}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow-lg">
          <h2 className="mb-6 text-xl font-bold text-gray-800">Store snapshot</h2>
          <div className="space-y-4">
            <div className="rounded-xl bg-green-50 p-4">
              <p className="text-sm font-medium text-gray-700">Successful payments</p>
              <p className="mt-2 text-2xl font-bold text-green-700">
                {stats.successful_payments}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-sm font-medium text-gray-700">Average watch price</p>
              <p className="mt-2 text-2xl font-bold text-blue-700">
                {formatCurrency(Number(stats.average_watch_price) || 0)}
              </p>
            </div>
            <div className="rounded-xl bg-purple-50 p-4">
              <p className="text-sm font-medium text-gray-700">Inventory units</p>
              <p className="mt-2 text-2xl font-bold text-purple-700">
                {stats.inventory_units}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-lg">
          <h2 className="mb-4 text-xl font-bold text-gray-800">Low stock</h2>
          {stats.low_stock_watches.length ? (
            <ul className="divide-y">
              {stats.low_stock_watches.map((watch) => (
                <li key={watch.id} className="flex justify-between py-3">
                  <span>{watch.title}</span>
                  <span className="font-semibold text-orange-600">{watch.stock} left</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-gray-500">No watches are low on stock.</p>}
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-lg">
          <h2 className="mb-4 text-xl font-bold text-gray-800">Recent orders</h2>
          {stats.recent_orders.length ? (
            <ul className="divide-y">
              {stats.recent_orders.map((order) => (
                <li key={order.id} className="flex justify-between gap-3 py-3">
                  <span>Order #{order.id} · {order.user?.first_name ?? "Customer"}</span>
                  <span className="font-semibold">
                    {formatCurrency(Number(order.total_price) || 0)}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-gray-500">No orders yet.</p>}
        </div>
      </div>
    </div>
  );
}

export default DashboardOverview;
