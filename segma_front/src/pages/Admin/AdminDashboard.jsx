import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faUsers,
  faTachometerAlt,
  faGavel,
  faShoppingCart,
  faTags,
  faComments,
  faClipboardList,
  faLink,
  faIdCard,
} from "@fortawesome/free-solid-svg-icons";
import StrapManagement from "../../components/AdminComponents/StrapManagement";
import Layout from "../../components/Layout";
import AdminSidebar from "../../components/AdminComponents/AdminSidebar";
import DashboardOverview from "../../components/AdminComponents/DashboardOverview";
import WatchManagement from "../../components/AdminComponents/WatchManagement";
import UserManagement from "../../components/AdminComponents/UserManagement";
import AuctionManagement from "../../components/AdminComponents/AuctionManagement";
import OrderManagement from "../../components/AdminComponents/OrderManagement";
import CatalogueOptionsManagement from "../../components/AdminComponents/CatalogueOptionsManagement";
import CommunityModeration from "../../components/AdminComponents/CommunityModeration";
import AdminActivityLog from "../../components/AdminComponents/AdminActivityLog";
import IdentityVerifications from "../../components/AdminComponents/IdentityVerifications";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sections = {
    overview: {
      label: "Dashboard",
      icon: faTachometerAlt,
      component: <DashboardOverview />,
    },
    watches: {
      label: "Watches",
      icon: faPlus,
      component: <WatchManagement />,
    },
    straps: {
      label: "Straps",
      icon: faLink,
      component: <StrapManagement />,
    },
    auctions: {
      label: "Auctions",
      icon: faGavel,
      component: <AuctionManagement />,
    },
    orders: {
      label: "Orders",
      icon: faShoppingCart,
      component: <OrderManagement />,
    },
    catalogueOptions: {
      label: "Catalogue Options",
      icon: faTags,
      component: <CatalogueOptionsManagement />,
    },
    community: {
      label: "Community",
      icon: faComments,
      component: <CommunityModeration />,
    },
    activity: {
      label: "Activity Log",
      icon: faClipboardList,
      component: <AdminActivityLog />,
    },
    users: {
      label: "Users",
      icon: faUsers,
      component: <UserManagement />,
    },
    verifications: {
      label: "Verifications",
      icon: faIdCard,
      component: <IdentityVerifications />,
    },
  };

  return (
    <Layout hideFooter>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex min-h-screen bg-gray-50 mt-14">
        {/* Sidebar */}
        <AdminSidebar
          activeSection={activeSection}
          setActiveSection={(id) => { setActiveSection(id); setSidebarOpen(false); }}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Main Content */}
        <motion.div
          className="flex-1 p-4 md:p-8 min-w-0"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}>
          <div className="max-w-7xl mx-auto">
            {/* Mobile toggle */}
            <div className="md:hidden flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-lg bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 shadow-sm transition-colors"
                aria-label="Open menu"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <span className="text-sm font-semibold text-gray-700">Admin Panel</span>
            </div>

            {/* Header (Overview and Orders draw their own) */}
            {!["overview", "orders"].includes(activeSection) && (
              <motion.div
                className="mb-8"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-2xl md:text-4xl font-bold text-gray-800 mb-2">
                  <FontAwesomeIcon icon={sections[activeSection].icon} className="mr-3 text-[#C40D2E]" />
                  {sections[activeSection].label}
                </h1>
                <p className="text-gray-600">Manage your Segma platform</p>
              </motion.div>
            )}

            {/* Section Content */}
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}>
              {sections[activeSection].component}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}

export default AdminDashboard;
