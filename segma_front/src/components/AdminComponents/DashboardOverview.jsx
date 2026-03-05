import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClock, faShoppingCart, faUsers, faDollarSign } from "@fortawesome/free-solid-svg-icons";
import { getWatches } from "../../services/WatchApi";
import "./DashboardOverview.css";

function DashboardOverview() {
  const [stats, setStats] = useState({
    totalWatches: 0,
    categoryCounts: {},
    totalRevenue: 0,
    totalOrders: 0,
    totalUsers: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await getWatches();
        const watches = response.data?.data || [];

        // Calculate category counts
        const categoryCounts = {};
        let totalRevenue = 0;

        watches.forEach((watch) => {
          if (watch.categories && Array.isArray(watch.categories)) {
            watch.categories.forEach((cat) => {
              const catName = cat.name || "Uncategorized";
              categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
            });
          }
          totalRevenue += parseFloat(watch.price) || 0;
        });

        setStats({
          totalWatches: watches.length,
          categoryCounts,
          totalRevenue,
          totalOrders: Math.floor(watches.length * 0.6), // Mock data
          totalUsers: Math.floor(watches.length * 1.2), // Mock data
        });
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      title: "Total Watches",
      value: stats.totalWatches,
      icon: faClock,
      color: "bg-blue-500",
      bgLight: "bg-blue-50",
      textColor: "text-blue-600",
    },
    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: faShoppingCart,
      color: "bg-green-500",
      bgLight: "bg-green-50",
      textColor: "text-green-600",
    },
    {
      title: "Total Users",
      value: stats.totalUsers,
      icon: faUsers,
      color: "bg-purple-500",
      bgLight: "bg-purple-50",
      textColor: "text-purple-600",
    },
    {
      title: "Total Revenue",
      value: `$${(stats.totalRevenue / 1000).toFixed(1)}K`,
      icon: faDollarSign,
      color: "bg-yellow-500",
      bgLight: "bg-yellow-50",
      textColor: "text-yellow-600",
    },
  ];

  return (
    <div className="space-y-8 ">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <motion.div
            key={index}
            className={`${card.bgLight} rounded-2xl p-6 shadow-lg border-l-4 ${card.color.replace('bg-', 'border-')}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.05 }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">{card.title}</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{card.value}</p>
              </div>
              <div className={`${card.color} p-4 rounded-full`}>
                <FontAwesomeIcon icon={card.icon} className="text-white text-xl" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Section */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}>
        {/* Category Distribution */}
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Watches by Category</h2>
          <div className="space-y-4">
            {Object.entries(stats.categoryCounts).length > 0 ? (
              Object.entries(stats.categoryCounts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([category, count], index) => {
                  const percentage = (count / stats.totalWatches) * 100;
                  return (
                    <motion.div
                      key={category}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.1 }}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-700 font-medium">{category}</span>
                        <span className="text-gray-600 text-sm">{count} watches</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <motion.div
                          className="bg-gradient-to-r from-[#C40D2E] to-[#a30e0e] h-full rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          transition={{ duration: 1, delay: 0.6 + index * 0.1 }}
                        />
                      </div>
                    </motion.div>
                  );
                })
            ) : (
              <p className="text-gray-500 text-center py-8">No data available</p>
            )}
          </div>
        </div>

        {/* Revenue Summary */}
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Financial Summary</h2>
          <div className="space-y-4">
            <motion.div
              className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-xl"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}>
              <p className="text-gray-700 text-sm font-medium">Total Revenue</p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                ${(stats.totalRevenue / 1000).toFixed(2)}K
              </p>
            </motion.div>

            <motion.div
              className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-xl"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 }}>
              <p className="text-gray-700 text-sm font-medium">Average Watch Price</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">
                ${(stats.totalRevenue / stats.totalWatches).toFixed(2)}
              </p>
            </motion.div>

            <motion.div
              className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-xl"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.7 }}>
              <p className="text-gray-700 text-sm font-medium">Items in Inventory</p>
              <p className="text-3xl font-bold text-purple-600 mt-2">{stats.totalWatches}</p>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default DashboardOverview;
