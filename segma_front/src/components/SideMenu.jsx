import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faHouse,
  faClock,
  faTag,
  faGavel,
  faUsers,
  faCircleInfo,
  faUser,
  faBagShopping,
  faHeart,
  faPenToSquare,
  faShoppingCart,
  faGaugeHigh,
  faHeadset,
  faRightFromBracket,
  faChevronRight,
  faBell,
} from "@fortawesome/free-solid-svg-icons";
import segma_logo from "/segma.svg";
import { useUser } from "../hooks/useUser";
import { useCart } from "../hooks/useCart";
import { useAuction } from "../hooks/useAuction";
import { logout } from "../services/authApi";
import { getBrands } from "../services/BrandApi";

const EXPLORE = [
  { label: "Home", to: "/", icon: faHouse },
  { label: "Catalogue", to: "/catalogue", icon: faClock },
  { label: "From our members", to: "/catalogue?seller=members", icon: faTag },
  { label: "Auctions", to: "/auctions", icon: faGavel, live: true },
  { label: "Community", to: "/community", icon: faUsers },
  { label: "About Us", to: "/about_us", icon: faCircleInfo },
];

const BRANDS = ["Rolex", "Patek Philippe", "Audemars Piguet", "Omega", "Cartier"];

const listVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04, delayChildren: 0.1 } },
};
const itemVariants = {
  hidden: { opacity: 0, x: -16 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.25 } },
};

function SectionTitle({ children }) {
  return (
    <p className="px-3 mb-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-gray-400">
      {children}
    </p>
  );
}

function MenuLink({ to, icon, label, active, onClick, badge }) {
  return (
    <motion.div variants={itemVariants}>
      <Link
        to={to}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors ${
          active
            ? "bg-[#C40D2E]/5 text-[#C40D2E] font-semibold"
            : "text-gray-700 hover:bg-gray-50 hover:text-[#C40D2E]"
        }`}>
        {active && (
          <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#C40D2E]" />
        )}
        <FontAwesomeIcon icon={icon} className="w-4 h-4 shrink-0 opacity-80" />
        <span className="flex-1">{label}</span>
        {badge}
        <FontAwesomeIcon
          icon={faChevronRight}
          className="w-2.5 h-2.5 text-gray-300 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0"
        />
      </Link>
    </motion.div>
  );
}

/**
 * The left "SEGMA" side menu opened from the header's hamburger button.
 * menuRef is used by Header for click-outside-to-close.
 */
function SideMenu({ isOpen, onClose, menuRef }) {
  const { user, isLoggedIn, removeUser } = useUser();
  const { items } = useCart();
  const { auctions } = useAuction();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Real brands from the API (fallback: a static list)
  const [brands, setBrands] = useState(BRANDS);
  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    getBrands()
      .then((res) => {
        const names = (Array.isArray(res.data) ? res.data : []).map((b) => b.name);
        if (active && names.length) setBrands(names);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  const liveCount = (auctions ?? []).filter((a) => a.stream_status === "live").length;
  const cartCount = items?.length ?? 0;
  const avatar = user?.avatar || user?.profile_img_url || user?.profile_img;
  const firstName = user?.first_name || "Member";

  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  // Escape closes the menu
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
    removeUser();
    onClose();
    navigate("/", { replace: true });
  };

  const mySegma = [
    { label: "My Account", to: "/myprofile", icon: faUser },
    { label: "My Orders", to: "/orders", icon: faBagShopping },
    { label: "My Favourites", to: "/favorites", icon: faHeart },
    { label: "My Posts", to: "/post", icon: faPenToSquare },
    { label: "Notifications", to: "/notifications", icon: faBell },
    {
      label: "Cart",
      to: "/mycart",
      icon: faShoppingCart,
      badge: cartCount > 0 && (
        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#C40D2E] text-white text-[11px] font-bold flex items-center justify-center">
          {cartCount}
        </span>
      ),
    },
    ...(user?.is_admin ? [{ label: "Admin Dashboard", to: "/dashboard", icon: faGaugeHigh }] : []),
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop (click-outside is handled by Header via menuRef) */}
          <motion.div
            className="fixed inset-0 z-[960] bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-hidden="true"
          />

          <motion.aside
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="SEGMA menu"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "tween", duration: 0.3, ease: "easeOut" }}
            className="fixed top-0 left-0 z-[961] h-[100dvh] w-[86vw] max-w-[360px] bg-white shadow-2xl flex flex-col select-none">
            {/* Top bar: logo + close */}
            <div className="flex items-center justify-between px-5 h-14 border-b border-gray-100 shrink-0">
              <Link to="/" onClick={onClose} className="flex items-center gap-2" aria-label="SEGMA home">
                <img src={segma_logo} alt="" className="h-7 w-auto" />
                <span className="text-sm font-semibold tracking-[0.3em] text-gray-800">SEGMA</span>
              </Link>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-[#C40D2E] transition-colors"
                aria-label="Close menu">
                <FontAwesomeIcon icon={faTimes} className="w-4 h-4" />
              </button>
            </div>

            <motion.nav
              data-lenis-prevent
              className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
              variants={listVariants}
              initial="hidden"
              animate="visible">
              {/* Personal card */}
              <motion.div variants={itemVariants} className="mx-1 rounded-xl bg-[#f5f5f5] p-4">
                {isLoggedIn ? (
                  <Link to="/myprofile" onClick={onClose} className="flex items-center gap-3 group">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover ring-2 ring-white"
                      />
                    ) : (
                      <span className="w-11 h-11 rounded-full bg-[#C40D2E] text-white flex items-center justify-center font-semibold uppercase">
                        {firstName.charAt(0)}
                      </span>
                    )}
                    <span className="flex-1 min-w-0">
                      <span className="block text-[11px] uppercase tracking-[0.15em] text-gray-400">Welcome</span>
                      <span className="flex items-center gap-2 font-semibold text-gray-800 truncate">
                        <span className="truncate">{firstName}</span>
                        {user?.is_pro && (
                          <span className="shrink-0 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            ★ PRO
                          </span>
                        )}
                      </span>
                    </span>
                    <FontAwesomeIcon icon={faChevronRight} className="w-3 h-3 text-gray-400 group-hover:text-[#C40D2E]" />
                  </Link>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Welcome to SEGMA</p>
                    <p className="text-xs text-gray-500 mt-0.5">Sign in to bid, save favourites and track orders.</p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link
                        to="/login"
                        onClick={onClose}
                        className="rounded-lg bg-[#C40D2E] py-2 text-center text-sm font-medium text-white hover:bg-[#a30e0e] transition-colors">
                        Sign in
                      </Link>
                      <Link
                        to="/signup"
                        onClick={onClose}
                        className="rounded-lg border border-gray-300 py-2 text-center text-sm font-medium text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E] transition-colors">
                        Create account
                      </Link>
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Explore */}
              <div>
                <SectionTitle>Explore</SectionTitle>
                {EXPLORE.map((item) => (
                  <MenuLink
                    key={item.to}
                    {...item}
                    active={isActive(item.to)}
                    onClick={onClose}
                    badge={
                      item.live && liveCount > 0 && (
                        <span className="flex items-center gap-1 rounded-full bg-[#C40D2E] px-2 py-0.5 text-[10px] font-bold text-white">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          LIVE
                        </span>
                      )
                    }
                  />
                ))}
              </div>

              {/* My SEGMA (signed-in users) */}
              {isLoggedIn && (
                <div>
                  <SectionTitle>My SEGMA</SectionTitle>
                  {mySegma.map((item) => (
                    <MenuLink key={item.to} {...item} active={isActive(item.to)} onClick={onClose} />
                  ))}
                </div>
              )}

              {/* Popular brands */}
              <motion.div variants={itemVariants}>
                <SectionTitle>Brands</SectionTitle>
                <div className="flex flex-wrap gap-2 px-3">
                  {brands.map((brand) => (
                    <Link
                      key={brand}
                      to={`/catalogue?brand=${encodeURIComponent(brand)}`}
                      onClick={onClose}
                      className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-600 hover:border-[#C40D2E] hover:text-[#C40D2E] transition-colors">
                      {brand}
                    </Link>
                  ))}
                </div>
              </motion.div>
            </motion.nav>

            {/* Footer */}
            <div className="shrink-0 border-t border-gray-100 px-3 py-3 space-y-1">
              {isLoggedIn && (
                <Link
                  to="/services"
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-[#C40D2E] transition-colors">
                  <FontAwesomeIcon icon={faHeadset} className="w-4 h-4" />
                  Services &amp; help
                </Link>
              )}
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-red-50 hover:text-[#C40D2E] transition-colors">
                  <FontAwesomeIcon icon={faRightFromBracket} className="w-4 h-4" />
                  Log out
                </button>
              ) : (
                <p className="px-3 py-1 text-[11px] text-gray-400">© {new Date().getFullYear()} SEGMA · Luxury timepieces</p>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export default SideMenu;
