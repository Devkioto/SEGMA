import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrash, faEdit, faSearch } from "@fortawesome/free-solid-svg-icons";
import { getWatches, deleteWatch } from "../../services/WatchApi";
import { formatCurrency } from "../../utils/cartUtils";
import AddWatch from "./AddWatch";
import "./WatchManagement.css";

function WatchManagement() {
  const [watches, setWatches] = useState([]);
  const [filteredWatches, setFilteredWatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingWatch, setEditingWatch] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchWatches();
  }, []);

  useEffect(() => {
    const filtered = watches.filter(
      (watch) =>
        watch.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        watch.brand?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredWatches(filtered);
  }, [searchTerm, watches]);

  const fetchWatches = async () => {
    try {
      setLoading(true);
      const response = await getWatches();
      setWatches(response.data?.data || []);
    } catch (error) {
      console.error("Error fetching watches:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWatch = async (id) => {
    if (window.confirm("Are you sure you want to delete this watch?")) {
      try {
        setDeletingId(id);
        await deleteWatch(id);
        setWatches(watches.filter((w) => w.id !== id));
      } catch (error) {
        alert("Error deleting watch: " + error.message);
      } finally {
        setDeletingId(null);
      }
    }
  };

  const handleWatchAdded = (newWatch) => {
    setWatches([newWatch, ...watches]);
    setShowAddModal(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#C40D2E]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}>
        <div className="flex-1 w-full">
          <div className="relative">
            <FontAwesomeIcon
              icon={faSearch}
              className="absolute left-4 top-3 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search by title or brand..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C40D2E]"
            />
          </div>
        </div>
        <motion.button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-[#C40D2E] text-white px-6 py-2 rounded-lg font-medium hover:bg-[#a30e0e] transition-all whitespace-nowrap"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}>
          <FontAwesomeIcon icon={faPlus} /> Add Watch
        </motion.button>
      </motion.div>

      {/* Table */}
      <motion.div
        className="bg-white rounded-2xl shadow-lg overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-gray-700 font-semibold">Title</th>
                <th className="px-6 py-4 text-left text-gray-700 font-semibold">Brand</th>
                <th className="px-6 py-4 text-left text-gray-700 font-semibold">Price</th>
                <th className="px-6 py-4 text-left text-gray-700 font-semibold">Category</th>
                <th className="px-6 py-4 text-left text-gray-700 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filteredWatches.length > 0 ? (
                  filteredWatches.map((watch, index) => (
                    <motion.tr
                      key={watch.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                      className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={watch.main_img}
                            alt={watch.title}
                            className="w-10 h-10 rounded object-cover"
                          />
                          <span className="text-gray-800 font-medium">{watch.title}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{watch.brand || "-"}</td>
                      <td className="px-6 py-4 text-gray-800 font-semibold">
                        {formatCurrency(watch.price)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                          {watch.categories?.[0]?.name || "Uncategorized"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingWatch(watch)}
                            className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                            title="Edit">
                            <FontAwesomeIcon icon={faEdit} />
                          </button>
                          <motion.button
                            onClick={() => handleDeleteWatch(watch.id)}
                            disabled={deletingId === watch.id}
                            className="p-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors disabled:opacity-50"
                            title="Delete"
                            whileTap={{ scale: 0.95 }}>
                            <FontAwesomeIcon
                              icon={faTrash}
                              className={
                                deletingId === watch.id ? "animate-spin" : ""
                              }
                            />
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                      No watches found
                    </td>
                  </tr>
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Add Watch Modal */}
      <AnimatePresence>
        {showAddModal && (
          <AddWatch
            onClose={() => setShowAddModal(false)}
            onWatchAdded={handleWatchAdded}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default WatchManagement;
