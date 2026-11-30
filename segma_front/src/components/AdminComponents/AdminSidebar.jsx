import React from "react";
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
  faLink,
  faIdCard,
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";
import { useUser } from "../../hooks/useUser";
import "./AdminSidebar.css";

function AdminSidebar({ activeSection, setActiveSection, isOpen = false, onClose = () => {} }) {
  const navigate = useNavigate();
  const { removeUser } = useUser();

  const menuItems = [
    { id: "overview", label: "Dashboard", icon: faTachometerAlt },
    { id: "watches", label: "Watches", icon: faPlus },
    { id: "straps", label: "Straps", icon: faLink },
    { id: "auctions", label: "Auctions", icon: faGavel },
    { id: "orders", label: "Orders", icon: faShoppingCart },
    { id: "catalogueOptions", label: "Catalogue Options", icon: faTags },
    { id: "community", label: "Community", icon: faComments },
    { id: "activity", label: "Activity Log", icon: faClipboardList },
    { id: "users", label: "Users", icon: faUsers },
    { id: "verifications", label: "Verifications", icon: faIdCard },
  ];

  const handleLogout = () => {
    removeUser();
    navigate("/");
  };

  const handleSelect = (id) => {
    setActiveSection(id);
    onClose();
  };

  return (
    <aside
      className={`
        fixed top-0 left-0 h-full z-40
        w-64 bg-gradient-to-b from-[#1a1a1a] to-[#2a2a2a] text-white p-6 shadow-2xl
        transform transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0 md:z-auto
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
      `}
    >
      {/* Mobile close button */}
      <div className="flex items-center justify-between mb-6 md:hidden">
        <div>
          <h2 className="text-2xl font-bold text-[#C40D2E]">SEGMA</h2>
          <p className="text-gray-400 text-xs">Admin Panel</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg text-gray-400 hover:bg-gray-700 transition-colors"
          aria-label="Close menu"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Logo/Header — desktop only */}
      <div className="hidden md:block mb-8">
        <h2 className="text-2xl font-bold text-[#C40D2E] mb-2">SEGMA</h2>
        <p className="text-gray-400 text-sm">Admin Panel</p>
      </div>

      {/* Menu Items */}
      <nav className="space-y-2 mb-8">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleSelect(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              activeSection === item.id
                ? "bg-[#C40D2E] text-white shadow-lg"
                : "text-gray-300 hover:bg-gray-700"
            }`}
          >
            <FontAwesomeIcon icon={item.icon} className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Divider */}
      <div className="border-t border-gray-700 my-4"></div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-red-900 hover:text-white transition-all duration-200"
      >
        <FontAwesomeIcon icon={faSignOutAlt} className="w-5 h-5" />
        <span className="font-medium">Logout</span>
      </button>
    </aside>
  );
}

export default AdminSidebar;
