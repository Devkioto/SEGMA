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
} from "@fortawesome/free-solid-svg-icons";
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
import "./AdminDashboard.css";

function AdminDashboard() {
  const [activeSection, setActiveSection] = useState("overview");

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
  };

  return (
    <Layout hideFooter>
      <div className="flex min-h-screen bg-gray-50 mt-14">
        {/* Sidebar */}
        <AdminSidebar activeSection={activeSection} setActiveSection={setActiveSection} />

        {/* Main Content */}
        <motion.div
          className="flex-1 p-8"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}>
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <motion.div
              className="mb-8"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                <FontAwesomeIcon icon={sections[activeSection].icon} className="mr-3 text-[#C40D2E]" />
                {sections[activeSection].label}
              </h1>
              <p className="text-gray-600">Manage your Segma platform</p>
            </motion.div>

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
