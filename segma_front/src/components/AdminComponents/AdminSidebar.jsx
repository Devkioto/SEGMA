import React from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTachometerAlt,
  faPlus,
  faUsers,
  faSignOutAlt,
  faGavel,
  faShoppingCart,
  faTags,
  faComments,
  faClipboardList,
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";
import { useUser } from "../../hooks/useUser";
import "./AdminSidebar.css";

function AdminSidebar({ activeSection, setActiveSection }) {
  const navigate = useNavigate();
  const { removeUser } = useUser();

  const menuItems = [
    { id: "overview", label: "Dashboard", icon: faTachometerAlt },
    { id: "watches", label: "Watches", icon: faPlus },
    { id: "auctions", label: "Auctions", icon: faGavel },
    { id: "orders", label: "Orders", icon: faShoppingCart },
    { id: "catalogueOptions", label: "Catalogue Options", icon: faTags },
    { id: "community", label: "Community", icon: faComments },
    { id: "activity", label: "Activity Log", icon: faClipboardList },
    { id: "users", label: "Users", icon: faUsers },
  ];

  const handleLogout = () => {
    removeUser();
    navigate("/");
  };

  return (
    <motion.aside
      className="w-64 bg-gradient-to-b from-[#1a1a1a] to-[#2a2a2a] text-white p-6 shadow-2xl"
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}>
      {/* Logo/Header */}
      <motion.div
        className="mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#C40D2E] mb-2">SEGMA</h2>
        <p className="text-gray-400 text-sm">Admin Panel</p>
      </motion.div>

      {/* Menu Items */}
      <nav className="space-y-2 mb-8">
        {menuItems.map((item, index) => (
          <motion.button
            key={item.id}
            onClick={() => setActiveSection(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              activeSection === item.id
                ? "bg-[#C40D2E] text-white shadow-lg"
                : "text-gray-300 hover:bg-gray-700"
            }`}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}>
            <FontAwesomeIcon icon={item.icon} className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </motion.button>
        ))}
      </nav>

      {/* Divider */}
      <div className="border-t border-gray-700 my-4"></div>

      {/* Logout */}
      <motion.button
        onClick={handleLogout}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-red-900 hover:text-white transition-all duration-200"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}>
        <FontAwesomeIcon icon={faSignOutAlt} className="w-5 h-5" />
        <span className="font-medium">Logout</span>
      </motion.button>
    </motion.aside>
  );
}

export default AdminSidebar;
