import { useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import StrapManagement from "../../components/AdminComponents/StrapManagement";
import Layout from "../../components/Layout";
import AdminSidebar, { ADMIN_MENU } from "../../components/AdminComponents/AdminSidebar";
import DashboardOverview from "../../components/AdminComponents/DashboardOverview";
import WatchManagement from "../../components/AdminComponents/WatchManagement";
import UserManagement from "../../components/AdminComponents/UserManagement";
import AuctionManagement from "../../components/AdminComponents/AuctionManagement";
import OrderManagement from "../../components/AdminComponents/OrderManagement";
import CatalogueOptionsManagement from "../../components/AdminComponents/CatalogueOptionsManagement";
import CommunityModeration from "../../components/AdminComponents/CommunityModeration";
import AdminActivityLog from "../../components/AdminComponents/AdminActivityLog";
import IdentityVerifications from "../../components/AdminComponents/IdentityVerifications";
import MemberListings from "../../components/AdminComponents/MemberListings";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const components = {
    overview: <DashboardOverview />,
    watches: <WatchManagement />,
    straps: <StrapManagement />,
    auctions: <AuctionManagement />,
    orders: <OrderManagement />,
    catalogueOptions: <CatalogueOptionsManagement />,
    community: <CommunityModeration />,
    activity: <AdminActivityLog />,
    users: <UserManagement />,
    verifications: <IdentityVerifications />,
    listings: <MemberListings />,
  };
  const current = ADMIN_MENU.flatMap((g) => g.items).find((i) => i.id === activeSection);

  return (
    <Layout hideFooter>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex min-h-screen bg-[#f7f7f7] mt-11 md:mt-14">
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
            <div className="md:hidden flex items-center gap-3 mb-6 pb-4 border-b border-neutral-200">
              <button
                onClick={() => setSidebarOpen(true)}
                className="flex h-10 w-10 items-center justify-center bg-neutral-900 text-white"
                aria-label="Open menu"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <span className="text-xs uppercase tracking-[0.25em] text-neutral-500">{current?.label}</span>
            </div>

            {/* Header (Overview and Orders draw their own) */}
            {!["overview", "orders", "catalogueOptions"].includes(activeSection) && (
              <motion.div
                className="mb-8"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#C40D2E]">
                  <FontAwesomeIcon icon={current?.icon} className="mr-2" />
                  Admin
                </p>
                <h1 className="mt-1 text-3xl font-light tracking-wide text-neutral-900">{current?.label}</h1>
              </motion.div>
            )}

            {/* Section Content */}
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}>
              {components[activeSection]}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}

export default AdminDashboard;
