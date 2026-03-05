import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faUser, faStar } from "@fortawesome/free-solid-svg-icons";
import { getUsers } from "../../services/userApi";
import UserDetail from "./UserDetail";
import "./UserManagement.css";

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    const filtered = users.filter(
      (user) =>
        user.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredUsers(filtered);
  }, [searchTerm, users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await getUsers();
      const usersData = response.data?.data || response.data || [];
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch (error) {
      console.error("Error fetching users:", error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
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
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C40D2E]"
            />
          </div>
        </div>
        <div className="text-gray-600">
          Total Users: <span className="font-bold text-[#C40D2E]">{users.length}</span>
        </div>
      </motion.div>

      {/* Users Grid */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}>
        <AnimatePresence>
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user, index) => (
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
              <p className="text-gray-500 text-xl">No users found</p>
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
          <p className="text-gray-600 text-sm">Total Users</p>
          <p className="text-2xl font-bold text-[#C40D2E] mt-2">{users.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-lg">
          <p className="text-gray-600 text-sm">PRO Members</p>
          <p className="text-2xl font-bold text-yellow-500 mt-2">
            {users.filter((u) => u.is_pro).length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-lg">
          <p className="text-gray-600 text-sm">Active Users</p>
          <p className="text-2xl font-bold text-green-500 mt-2">{users.length}</p>
        </div>
      </motion.div>

      {/* User Detail Modal */}
      <AnimatePresence>
        {selectedUser && (
          <UserDetail
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default UserManagement;
