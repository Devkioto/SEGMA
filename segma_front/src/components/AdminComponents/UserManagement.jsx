import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faUser, faStar } from "@fortawesome/free-solid-svg-icons";
import { getUsers } from "../../services/userApi";
import UserDetail from "./UserDetail";
import { downloadAdminCsv } from "../../utils/adminCsv";
import AdminPagination from "./AdminPagination";
import "./UserManagement.css";

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [membership, setMembership] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage("");
    getUsers({ page, limit: 25, search: searchTerm, membership })
      .then((response) => {
        const payload = response.data;
        if (!Array.isArray(payload?.data)) {
          throw new Error("The users response was invalid.");
        }
        if (active) {
          setUsers(payload.data);
          setLastPage(payload.last_page ?? 1);
          setTotal(payload.total ?? payload.data.length);
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Unable to load users."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [membership, page, searchTerm]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearchTerm(searchInput.trim());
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
              placeholder="Search by name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C40D2E]"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <select
              value={membership}
              onChange={(event) => {
                setMembership(event.target.value);
                setPage(1);
              }}
              aria-label="Filter users by membership"
              className="rounded border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">All memberships</option>
              <option value="pro">PRO</option>
              <option value="standard">Standard</option>
            </select>
            <button type="submit" className="rounded border px-3 py-2 text-sm">
              Search
            </button>
            <button
              type="button"
              onClick={() =>
                downloadAdminCsv("users-page.csv", [
                  { label: "ID", value: (user) => user.id },
                  { label: "First name", value: (user) => user.first_name },
                  { label: "Last name", value: (user) => user.last_name },
                  { label: "Email", value: (user) => user.email },
                  { label: "PRO", value: (user) => user.is_pro ? "Yes" : "No" },
                  { label: "Joined", value: (user) => user.created_at },
                ], users)
              }
              disabled={!users.length}
              className="rounded border px-3 py-2 text-sm disabled:opacity-50"
            >
              Export this page
            </button>
          </div>
        </form>
        <div className="text-gray-600">
          Total Users: <span className="font-bold text-[#C40D2E]">{total}</span>
        </div>
      </motion.div>

      {errorMessage && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      {/* Users Grid */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}>
        <AnimatePresence>
          {users.length > 0 ? (
            users.map((user, index) => (
              <motion.div
                key={user.id}
                className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow border-l-4 border-[#C40D2E]"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {user.profile_img_url || user.profile_img ? (
                      <img
                        src={user.profile_img_url || user.profile_img}
                        alt={user.first_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center">
                        <FontAwesomeIcon icon={faUser} className="text-gray-600" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-gray-800">{user.first_name}</h3>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  {user.is_pro && (
                    <span
                      className="bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"
                      title="PRO Member">
                      <FontAwesomeIcon icon={faStar} /> PRO
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <p>
                    <span className="font-semibold">Joined:</span>{" "}
                    {user.created_at ? new Date(user.created_at).toLocaleDateString() : "N/A"}
                  </p>
                  <p>
                    <span className="font-semibold">Status:</span>{" "}
                    <span className="text-green-600">Active</span>
                  </p>
                </div>

                <motion.button
                  onClick={() => setSelectedUser(user)}
                  className="w-full mt-4 bg-gray-100 text-gray-800 py-2 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}>
                  View Profile
                </motion.button>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-xl">
                {loading ? "Loading users..." : "No users found"}
              </p>
            </div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Stats */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}>
        <div className="bg-white rounded-xl p-4 shadow-lg">
          <p className="text-gray-600 text-sm">Users on this page</p>
          <p className="text-2xl font-bold text-[#C40D2E] mt-2">{users.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-lg">
          <p className="text-gray-600 text-sm">PRO members on this page</p>
          <p className="text-2xl font-bold text-yellow-500 mt-2">
            {users.filter((u) => u.is_pro).length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-lg">
          <p className="text-gray-600 text-sm">Standard members on this page</p>
          <p className="text-2xl font-bold text-green-500 mt-2">
            {users.filter((user) => !user.is_pro).length}
          </p>
        </div>
      </motion.div>

      <AdminPagination
        page={page}
        lastPage={lastPage}
        onPageChange={setPage}
        loading={loading}
      />

      {/* User Detail Modal */}
      <AnimatePresence>
        {selectedUser && (
          <UserDetail
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
            onUserChange={(updated) => {
              const patch = { is_pro: updated.is_pro, bidding_limit: updated.bidding_limit ?? null };
              setUsers((list) => list.map((u) => (u.id === updated.id ? { ...u, ...patch } : u)));
              setSelectedUser((current) => (current ? { ...current, ...patch } : current));
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default UserManagement;
