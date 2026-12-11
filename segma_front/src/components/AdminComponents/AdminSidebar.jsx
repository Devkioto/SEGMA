import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartLine,
  faClock,
  faUsers,
  faArrowRightFromBracket,
  faGavel,
  faReceipt,
  faSliders,
  faComments,
  faClipboardList,
  faLink,
  faIdCard,
  faHandHoldingDollar,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useUser } from "../../hooks/useUser";
import "./AdminSidebar.css";

export const ADMIN_MENU = [
  {
    group: null,
    items: [{ id: "overview", label: "Dashboard", icon: faChartLine }],
  },
  {
    group: "Sales",
    items: [
      { id: "orders", label: "Orders", icon: faReceipt },
      { id: "auctions", label: "Auctions", icon: faGavel },
      { id: "listings", label: "Member listings", icon: faHandHoldingDollar },
    ],
  },
  {
    group: "Catalogue",
    items: [
      { id: "watches", label: "Watches", icon: faClock },
      { id: "straps", label: "Straps", icon: faLink },
      { id: "catalogueOptions", label: "Catalogue options", icon: faSliders },
    ],
  },
  {
    group: "People",
    items: [
      { id: "users", label: "Users", icon: faUsers },
      { id: "verifications", label: "Verifications", icon: faIdCard },
      { id: "community", label: "Community", icon: faComments },
    ],
  },
  {
    group: "System",
    items: [{ id: "activity", label: "Activity log", icon: faClipboardList }],
  },
];

function AdminSidebar({ activeSection, setActiveSection, isOpen = false, onClose = () => {} }) {
  const navigate = useNavigate();
  const { user, removeUser } = useUser();

  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Administrator";

  const handleLogout = () => {
    removeUser();
    navigate("/");
  };

  return (
    <aside
      className={`admin-sidebar fixed left-0 top-0 z-40 flex h-full w-64 shrink-0 flex-col bg-[#0e0e0e] text-white
        transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
        md:sticky md:top-14 md:z-auto md:h-[calc(100vh-3.5rem)] md:translate-x-0
        ${isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}`}
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-6 pb-6 pt-7">
        <div>
          <p className="text-lg font-light tracking-[0.45em] text-white">SEGMA</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.3em] text-[#C40D2E]">Admin</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center text-white/50 transition-colors hover:text-white md:hidden"
          aria-label="Close menu"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label="Admin sections">
        {ADMIN_MENU.map((section, si) => (
          <div key={section.group ?? si} className={si ? "mt-6" : ""}>
            {section.group && (
              <p className="mb-2 px-3 text-[10px] uppercase tracking-[0.28em] text-white/30">{section.group}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors ${
                        active ? "text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="admin-nav-active"
                          className="absolute inset-0 bg-white/[0.07]"
                          transition={{ type: "spring", stiffness: 500, damping: 40 }}
                        >
                          <span className="absolute inset-y-1.5 left-0 w-[2px] bg-[#C40D2E]" />
                        </motion.span>
                      )}
                      <FontAwesomeIcon
                        icon={item.icon}
                        className={`relative w-4 text-[13px] transition-colors ${
                          active ? "text-[#C40D2E]" : "text-white/40 group-hover:text-white/80"
                        }`}
                      />
                      <span className="relative whitespace-nowrap tracking-wide">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Signed-in admin */}
      <div className="flex items-center gap-3 border-t border-white/10 px-5 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#C40D2E] text-sm font-light">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-white">{name}</p>
          <p className="truncate text-[11px] text-white/40">{user?.email ?? "Admin"}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Log out"
          aria-label="Log out"
          className="flex h-8 w-8 items-center justify-center text-white/40 transition-colors hover:text-[#C40D2E]"
        >
          <FontAwesomeIcon icon={faArrowRightFromBracket} />
        </button>
      </div>
    </aside>
  );
}

export default AdminSidebar;
