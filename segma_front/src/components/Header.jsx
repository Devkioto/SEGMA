import React, { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faTimes,
  faSearch,
  faUser,
  faLanguage,
  faShoppingCart,
} from "@fortawesome/free-solid-svg-icons";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import "../components/Header.css";
import segma_logo from "/segma.svg";
import Header_Link from "./Header_Link";
import SideMenu_Link from "./SideMenu_Link";
import Header_IconLink from "./Header_IconLink";
import Badge from "./Badge";
import NotificationBell from "./NotificationBell";
import { useCart } from "../hooks/useCart";
import { useUser } from "../hooks/useUser";
import { useWatch } from "../hooks/useWatch";
import { useAuction } from "../hooks/useAuction";

function Header() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showNavbar, setShowNavbar] = useState(true);
  const [searchParams] = useSearchParams();
  const currentSearch = searchParams.get("search") ?? "";
  const [searchQuery, setSearchQuery] = useState(currentSearch);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [suggestionError, setSuggestionError] = useState("");
  const lastScrollY = useRef(0);
  const sidebarRef = useRef(null);
  const scrollTimeout = useRef(null);
  const searchBlurTimeout = useRef(null);
  const searchWatchesRequested = useRef(false);
  const { items } = useCart();
  const { user, isLoggedIn } = useUser();
  const { watches, allWatchesFetched } = useWatch();
  const { auctions } = useAuction();
  const navigate = useNavigate();
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const showSuggestions =
    isSearchFocused && normalizedSearchQuery.length >= 2;

  const watchSuggestions = showSuggestions
    ? watches.all
        .filter((watch) =>
          [watch.title, watch.brand].some(
            (value) =>
              typeof value === "string" &&
              value.toLowerCase().includes(normalizedSearchQuery)
          )
        )
        .slice(0, 4)
    : [];

  const auctionSuggestions = showSuggestions
    ? (auctions ?? [])
        .filter((a) =>
          a.watch?.title?.toLowerCase().includes(normalizedSearchQuery)
        )
        .slice(0, 2)
    : [];

  const searchSuggestions = watchSuggestions; // kept for backward compat

  useEffect(() => {
    setSearchQuery(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    if (normalizedSearchQuery.length < 2) {
      setSuggestionError("");
      return;
    }

    if (watches.all.length || searchWatchesRequested.current) return;

    searchWatchesRequested.current = true;
    setIsLoadingSuggestions(true);
    setSuggestionError("");

    allWatchesFetched()
      .unwrap()
      .catch(() => {
        searchWatchesRequested.current = false;
        setSuggestionError("Watch suggestions could not be loaded.");
      })
      .finally(() => setIsLoadingSuggestions(false));
  }, [allWatchesFetched, normalizedSearchQuery, watches.all.length]);

  useEffect(
    () => () => {
      if (searchBlurTimeout.current) {
        clearTimeout(searchBlurTimeout.current);
      }
    },
    []
  );

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    setIsSearchFocused(false);
    navigate(query ? `/catalogue?search=${encodeURIComponent(query)}` : "/catalogue");
  };

  const handleSuggestionClick = (event, watch) => {
    if (searchBlurTimeout.current) {
      clearTimeout(searchBlurTimeout.current);
    }

    const image = event.currentTarget.querySelector("img");
    const rect = image?.getBoundingClientRect();
    setIsSearchFocused(false);
    navigate(`/details/${watch.id}`, {
      state:
        rect && watch.main_img
          ? {
              rect: {
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              },
              src: watch.main_img,
              name: watch.title,
              price: watch.price,
            }
          : null,
    });
  };

  const handleSearchFocus = () => {
    if (searchBlurTimeout.current) {
      clearTimeout(searchBlurTimeout.current);
    }
    setIsSearchFocused(true);
  };

  const handleSearchBlur = () => {
    searchBlurTimeout.current = setTimeout(
      () => setIsSearchFocused(false),
      150
    );
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setIsSidebarOpen(false);
      }
    };

    if (isSidebarOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "hidden";
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "auto";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "auto";
    };
  }, [isSidebarOpen]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }

      if (currentScrollY > lastScrollY.current && currentScrollY > 50) {
        setShowNavbar(false);
      } else {
        setShowNavbar(true);
      }

      if (currentScrollY === 0) {
        setShowNavbar(true);
      }

      if (currentScrollY > 0) {
        scrollTimeout.current = setTimeout(() => {
          setShowNavbar(false);
        }, 5000);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }
    };
  }, []);

  return (
    <>
      {/* Header */}
      <motion.div
        id="header"
        className="h-14  shadow-md fixed w-full top-0 z-50 px-5 flex items-center justify-between select-none"
        animate={{ y: showNavbar ? 0 : -100 }}
        transition={{ duration: 0.5 }}>
        {/* Left Side */}
        <div className="flex items-center gap-4 mr-2">
          <motion.button
            className="text-[#C40D2E] text-xl cursor-pointer"
            onClick={toggleSidebar}>
            <motion.div
              animate={{
                rotate: isSidebarOpen ? 180 : 0,
                scale: isSidebarOpen ? 1.2 : 1,
              }}
              transition={{ duration: 0.3 }}>
              <FontAwesomeIcon className="w-6 h-6" icon={faBars} />
            </motion.div>
          </motion.button>

          <button className="text-[#C40D2E] text-xl cursor-pointer">
            <FontAwesomeIcon icon={faLanguage} />
          </button>
        </div>

        {/* Center Nav */}
        <ul className="absolute left-1/2 transform -translate-x-1/2 hidden lg:flex gap-6 text-[#C40D2E] text-sm font-semibold items-center">
          <Header_Link children="About Us" linkTo="/about_us" />
          <Header_Link children="Catalogue" linkTo="/catalogue" />
          <Header_Link linkTo="/">
            <img className="h-8" src={segma_logo} alt="Logo" />
          </Header_Link>
          <Header_Link children="Auctions" linkTo="/auctions" />
          <Header_Link children="Community" linkTo="/community" />
        </ul>

        {/* Right Side */}
        <div className="grow lg:grow-0 flex items-center gap-4 pr-4">
          <form
            className="ms-2.5 grow relative w-full md:w-40"
            onSubmit={handleSearchSubmit}
            role="search"
          >
            <input
              type="text"
              placeholder="Search..."
              aria-label="Search watches"
              className="border rounded-full w-full px-4 py-2 text-sm border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E] pr-10"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              aria-expanded={showSuggestions}
              aria-controls="navbar-watch-suggestions"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#C40D2E] cursor-pointer"
            >
              <FontAwesomeIcon icon={faSearch} />
            </button>
            {showSuggestions && (
              <div
                id="navbar-watch-suggestions"
                role="listbox"
                className="absolute right-0 top-full z-[60] mt-2 max-h-80 w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-gray-200 bg-white text-gray-800 shadow-xl"
              >
                {isLoadingSuggestions ? (
                  <p className="p-4 text-sm text-gray-500">Loading watches...</p>
                ) : suggestionError ? (
                  <p role="alert" className="p-4 text-sm text-red-600">
                    {suggestionError}
                  </p>
                ) : watchSuggestions.length || auctionSuggestions.length ? (
                  <>
                    {watchSuggestions.length > 0 && (
                      <>
                        <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                          Watches
                        </p>
                        {watchSuggestions.map((watch) => (
                          <button
                            key={watch.id}
                            type="button"
                            role="option"
                            aria-selected="false"
                            className="flex w-full items-center gap-3 p-3 text-left hover:bg-gray-50"
                            onClick={(event) => handleSuggestionClick(event, watch)}
                          >
                            {watch.main_img ? (
                              <img
                                src={watch.main_img}
                                alt=""
                                className="h-12 w-12 shrink-0 rounded object-cover"
                              />
                            ) : (
                              <span className="h-12 w-12 shrink-0 rounded bg-gray-100" />
                            )}
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium">
                                {watch.title}
                              </span>
                              {watch.brand && (
                                <span className="block truncate text-xs text-gray-500">
                                  {watch.brand}
                                </span>
                              )}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                    {auctionSuggestions.length > 0 && (
                      <>
                        <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-400 border-t border-gray-100">
                          Live Auctions
                        </p>
                        {auctionSuggestions.map((auction) => (
                          <button
                            key={auction.id}
                            type="button"
                            role="option"
                            aria-selected="false"
                            className="flex w-full items-center gap-3 p-3 text-left hover:bg-gray-50"
                            onClick={() => {
                              setIsSearchFocused(false);
                              navigate(`/auctions/${auction.id}`);
                            }}
                          >
                            {auction.watch?.main_img ? (
                              <img
                                src={auction.watch.main_img}
                                alt=""
                                className="h-12 w-12 shrink-0 rounded object-cover"
                              />
                            ) : (
                              <span className="h-12 w-12 shrink-0 rounded bg-gray-100" />
                            )}
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium">
                                {auction.watch?.title}
                              </span>
                              <span className="block truncate text-xs text-[#C40D2E] font-medium">
                                🔴 Live · Current bid ${Number(auction.current_bid).toLocaleString()}
                              </span>
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                  </>
                ) : (
                  <p className="p-4 text-sm text-gray-500">No results found.</p>
                )}
              </div>
            )}
          </form>
          {isLoggedIn && <NotificationBell />}
          <Header_IconLink linkTo="/mycart">
            <FontAwesomeIcon icon={faShoppingCart} />
            {items.length > 0 && <Badge num={items.length} />}
          </Header_IconLink>
          <Header_IconLink linkTo="/myprofile">
        
            {isLoggedIn ? (
              <div className="relative">
                {(user?.avatar || user?.profile_img_url || user?.profile_img) ? (
                  <img
                    src={user.avatar || user.profile_img_url || user.profile_img}
                    alt="Profile"
                    className="w-6 h-6 rounded-full object-center object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center">
                    <FontAwesomeIcon icon={faUser} className="w-3 h-3 text-gray-600" />
                  </span>
                )}
                {user?.is_pro && (
                  <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-[8px] font-bold rounded-full w-3 h-3 flex items-center justify-center" title="PRO Member">
                    ⭐
                  </span>
                )}
              </div>
            ) : (
              <FontAwesomeIcon icon={faUser}/>
            )}
          </Header_IconLink>
        </div>
      </motion.div>

      {/* Overlay & Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            {/* Dark Overlay */}
            <motion.div
              style={{
                backgroundColor: "#00000054",
                bottom: "-69.5781px",
                boxSizing: "border-box",
                left: "0px",
                position: "fixed",
                right: "0px",
                top: "0px",
                transition:
                  "opacity 0.3s cubic-bezier(0.39, 0.575, 0.565, 1), height, visibility, z-index",
                userSelect: "none",
                zIndex: 960,
              }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            {/* Sidebar */}
            <motion.aside
              ref={sidebarRef}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3 }}
              className="w-full h-screen sm:w-85 bg-white fixed z-960 p-6 shadow-md select-none">
              <div className="flex justify-end">
                <button
                  onClick={toggleSidebar}
                  className="text-[#C40D2E] text-2xl cursor-pointer">
                  <FontAwesomeIcon icon={faTimes} />
                </button>
              </div>
              <nav className="space-y-8 text-sm mt-6">
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold tracking-widest uppercase text-gray-600 cursor-default">
                    Segma spaces
                  </h2>
                  {[
                    ["Home", "/"],
                    ["Catalogue", "/catalogue"],
                    ["Auctions", "/auctions"],
                    ["Community", "/community"],
                    ["About Us", "/about_us"],
                  ].map((item, i) => (
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.1 }}
                      key={i}>
                      <SideMenu_Link
                        linkKey={i}
                        linkName={item[0]}
                        linkTo={item[1]}
                      />
                    </motion.div>
                  ))}
                </div>

                <div className="space-y-2">
                  <h2 className="text-sm font-semibold tracking-widest uppercase text-gray-600 cursor-default">
                    Dashboard
                  </h2>
                  {isLoggedIn && user?.is_admin && (
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.6 }}>
                      <SideMenu_Link
                        linkKey="dashboard"
                        linkName="Admin Dashboard"
                        linkTo="/dashboard"
                      />
                    </motion.div>
                  )}
                </div>
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default Header;
