import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrash, faEdit, faSearch, faGem, faStar } from "@fortawesome/free-solid-svg-icons";
import {
  getWatches,
  deleteWatch,
  updateWatchShowcase,
  getWatchShowcaseSummary,
} from "../../services/watchApi";
import { formatCurrency } from "../../utils/cartUtils";
import { downloadAdminCsv } from "../../utils/adminCsv";
import AddWatch from "./AddWatch";
import AdminPagination from "./AdminPagination";
import "./WatchManagement.css";

function WatchManagement() {
  const [watches, setWatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [stockStatus, setStockStatus] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingWatch, setEditingWatch] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  // "<watchId>:<flag>" keys currently being saved
  const [savingShowcase, setSavingShowcase] = useState(() => new Set());
  // How many watches each homepage section holds: { limit, is_exclusive, is_new_arrival }
  const [showcaseCounts, setShowcaseCounts] = useState(null);

  useEffect(() => {
    getWatchShowcaseSummary()
      .then((response) => setShowcaseCounts(response.data?.counts ?? null))
      .catch(() => setShowcaseCounts(null));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage("");
    getWatches({
      page,
      limit: 25,
      search: searchTerm,
      stock_status: stockStatus,
      include_drafts: 1, // admins also see draft (unpublished) watches
    })
      .then((response) => {
        const payload = response.data;
        if (!Array.isArray(payload?.data)) {
          throw new Error("The watches response was invalid.");
        }
        if (active) {
          setWatches(payload.data);
          setPage(payload.meta?.current_page ?? page);
          setLastPage(payload.meta?.last_page ?? 1);
          setTotal(payload.meta?.total ?? payload.data.length);
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Unable to load watches."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, searchTerm, stockStatus]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearchTerm(searchInput.trim());
  };

  const handleDeleteWatch = async (id) => {
    if (window.confirm("Are you sure you want to delete this watch?")) {
      try {
        setDeletingId(id);
        await deleteWatch(id);
        setWatches((current) => current.filter((watch) => watch.id !== id));
        setTotal((current) => Math.max(0, current - 1));
        if (watches.length === 1 && page > 1) setPage((current) => current - 1);
      } catch (error) {
        alert("Error deleting watch: " + error.message);
      } finally {
        setDeletingId(null);
      }
    }
  };

  // Toggle whether a watch appears in the homepage "Exclusive" / "New Arrivals" sections.
  // Optimistic: flip immediately, roll back if the request fails.
  const handleToggleShowcase = async (watch, flag) => {
    const key = `${watch.id}:${flag}`;
    if (savingShowcase.has(key)) return;
    const nextValue = !watch[flag];

    if (nextValue && showcaseCounts && showcaseCounts[flag] >= showcaseCounts.limit) {
      const section = flag === "is_exclusive" ? "Exclusive" : "New Arrivals";
      setErrorMessage(
        `${section} already has ${showcaseCounts.limit} watches. Remove one before adding another.`
      );
      return;
    }
    setErrorMessage("");
    const setFlag = (value) =>
      setWatches((current) =>
        current.map((w) => (w.id === watch.id ? { ...w, [flag]: value } : w))
      );

    setFlag(nextValue);
    setSavingShowcase((current) => new Set(current).add(key));
    try {
      const response = await updateWatchShowcase(watch.id, { [flag]: nextValue });
      if (response.data?.counts) setShowcaseCounts(response.data.counts);
    } catch (error) {
      setFlag(!nextValue);
      const fieldError = error.response?.data?.errors?.[flag]?.[0];
      setErrorMessage(
        fieldError ||
          error.response?.data?.message ||
          "Could not update the homepage selection."
      );
    } finally {
      setSavingShowcase((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
  };

  const handleWatchAdded = (newWatch) => {
    setWatches((current) => [newWatch, ...current]);
    setTotal((current) => current + 1);
    setShowAddModal(false);
  };

  const handleWatchUpdated = (updatedWatch) => {
    setWatches((current) =>
      current.map((watch) => (watch.id === updatedWatch.id ? updatedWatch : watch))
    );
    setEditingWatch(null);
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
        <form onSubmit={handleSearch} className="flex-1 w-full">
          <div className="relative">
            <FontAwesomeIcon
              icon={faSearch}
              className="absolute left-4 top-3 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search by title or brand..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C40D2E]"
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={stockStatus}
              onChange={(event) => {
                setStockStatus(event.target.value);
                setPage(1);
              }}
              aria-label="Filter watches by stock"
              className="rounded border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">All stock</option>
              <option value="available">Available</option>
              <option value="low">Low stock (1–3)</option>
              <option value="out">Out of stock</option>
            </select>
            <button type="submit" className="rounded border px-3 py-2 text-sm">
              Search
            </button>
            <button
              type="button"
              onClick={() =>
                downloadAdminCsv("watches-page.csv", [
                  { label: "ID", value: (watch) => watch.id },
                  { label: "Title", value: (watch) => watch.title },
                  { label: "Brand", value: (watch) => watch.brand },
                  { label: "Price", value: (watch) => watch.price },
                  { label: "Stock", value: (watch) => watch.stock },
                  { label: "Category", value: (watch) => watch.categories?.[0]?.name },
                ], watches)
              }
              disabled={!watches.length}
              className="rounded border px-3 py-2 text-sm disabled:opacity-50"
            >
              Export this page
            </button>
          </div>
        </form>
        <motion.button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-[#C40D2E] text-white px-6 py-2 rounded-lg font-medium hover:bg-[#a30e0e] transition-all whitespace-nowrap"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}>
          <FontAwesomeIcon icon={faPlus} /> Add Watch
        </motion.button>
      </motion.div>

      {showcaseCounts && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-gray-500">Homepage selection:</span>
          {[
            { flag: "is_exclusive", icon: faGem, label: "Exclusive" },
            { flag: "is_new_arrival", icon: faStar, label: "New Arrivals" },
          ].map(({ flag, icon, label }) => {
            const full = showcaseCounts[flag] >= showcaseCounts.limit;
            return (
              <span
                key={flag}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                  full ? "bg-[#C40D2E]/10 text-[#C40D2E]" : "bg-gray-100 text-gray-700"
                }`}>
                <FontAwesomeIcon icon={icon} />
                {label} {showcaseCounts[flag]}/{showcaseCounts.limit}
              </span>
            );
          })}
        </div>
      )}

      {errorMessage && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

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
                <th className="px-6 py-4 text-left text-gray-700 font-semibold">Homepage</th>
                <th className="px-6 py-4 text-left text-gray-700 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {watches.length > 0 ? (
                  watches.map((watch, index) => (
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
                          {watch.status === "draft" && (
                            <span
                              className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-600"
                              title="Saved but hidden from the site">
                              Draft
                            </span>
                          )}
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
                          {[
                            { flag: "is_exclusive", icon: faGem, label: "Exclusive" },
                            { flag: "is_new_arrival", icon: faStar, label: "New" },
                          ].map(({ flag, icon, label }) => {
                            const on = Boolean(watch[flag]);
                            const saving = savingShowcase.has(`${watch.id}:${flag}`);
                            const section = flag === "is_exclusive" ? "Exclusive" : "New Arrivals";
                            return (
                              <button
                                key={flag}
                                type="button"
                                onClick={() => handleToggleShowcase(watch, flag)}
                                disabled={saving}
                                aria-pressed={on}
                                title={on ? `Shown in homepage ${section}. Click to remove.` : `Click to show in homepage ${section}.`}
                                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors disabled:opacity-60 ${
                                  on
                                    ? "bg-[#C40D2E] text-white hover:bg-[#a30e0e]"
                                    : "border border-gray-300 text-gray-500 hover:border-[#C40D2E] hover:text-[#C40D2E]"
                                }`}>
                                <FontAwesomeIcon icon={icon} className={saving ? "animate-pulse" : ""} />
                                {label}
                              </button>
                            );
                          })}
                        </div>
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
                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                      {loading ? "Loading watches..." : "No watches found"}
                    </td>
                  </tr>
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </motion.div>

      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>{total} watches</span>
        <AdminPagination
          page={page}
          lastPage={lastPage}
          onPageChange={setPage}
          loading={loading}
        />
      </div>

      {/* Add and edit watch modal */}
      <AnimatePresence>
        {(showAddModal || editingWatch) && (
          <AddWatch
            watchToEdit={editingWatch}
            onClose={() => {
              setShowAddModal(false);
              setEditingWatch(null);
            }}
            onWatchAdded={handleWatchAdded}
            onWatchUpdated={handleWatchUpdated}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default WatchManagement;
