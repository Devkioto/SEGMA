import React, { useState, useEffect, useRef, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faTimes,
  faSearch,
  faUser,
  faShoppingCart,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import "../components/Header.css";
import segma_logo from "/segma.svg";
import Header_Link from "./Header_Link";
import SideMenu from "./SideMenu";
import { useMediaQuery } from "../hooks/useMediaQuery";
import Header_IconLink from "./Header_IconLink";
import Badge from "./Badge";
import NotificationBell from "./NotificationBell";
import { useCart } from "../hooks/useCart";
import { useUser } from "../hooks/useUser";
import { useWatch } from "../hooks/useWatch";
import { useAuction } from "../hooks/useAuction";

const SUGGESTIONS = [
  "Rolex", "Patek Philippe", "Audemars Piguet",
  "Richard Mille", "Omega", "Jaeger-LeCoultre",
  "IWC", "Breitling", "Hublot", "Cartier",
];

function Header() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showNavbar, setShowNavbar] = useState(true);
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const lastScrollY = useRef(0);
  const sidebarRef = useRef(null);
  const scrollTimeout = useRef(null);
  const searchWatchesRequested = useRef(false);
  const searchInputRef = useRef(null);
  const { items } = useCart();
  const { user, isLoggedIn } = useUser();
  const { watches, allWatchesFetched } = useWatch();
  const { auctions } = useAuction();
  const navigate = useNavigate();
  const q = searchQuery.trim().toLowerCase();
  const hasQuery = q.length >= 2;

  const watchResults = hasQuery
    ? watches.all
        .filter((w) =>
          [w.title, w.brand].some(
            (v) => typeof v === "string" && v.toLowerCase().includes(q)
          )
        )
        .slice(0, 6)
    : [];

  const auctionResults = hasQuery
    ? (auctions ?? [])
        .filter((a) => a.watch?.title?.toLowerCase().includes(q))
        .slice(0, 3)
    : [];

  const featuredWatches = watches.exclusive?.length
    ? watches.exclusive.slice(0, 4)
    : watches.all.slice(0, 4);

  // Large screens: clicking a suggestion previews its watches in the right panel
  // instead of leaving for the catalogue
  const isLargeScreen = useMediaQuery("(min-width: 1024px)");
  const [activeSuggestion, setActiveSuggestion] = useState(null);
  const SUGGESTION_PREVIEW_LIMIT = 6;
  const suggestionTerm = activeSuggestion?.toLowerCase() ?? "";
  const suggestionMatches = activeSuggestion
    ? watches.all.filter((w) =>
        [w.brand, w.title].some(
          (v) => typeof v === "string" && v.toLowerCase().includes(suggestionTerm)
        )
      )
    : [];
  const suggestionPreview = suggestionMatches.slice(0, SUGGESTION_PREVIEW_LIMIT);
  // Known brand → Catalogue brand filter; otherwise a text search
  const suggestionIsBrand = watches.all.some((w) => w.brand?.toLowerCase() === suggestionTerm);

  // Open / close search overlay
  const openSearch = () => {
    setIsSearchOpen(true);
    setSearchQuery("");
    setActiveSuggestion(null);
    document.body.style.overflow = "hidden";
    setTimeout(() => searchInputRef.current?.focus(), 80);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    document.body.style.overflow = "auto";
  };

  // Escape key closes overlay
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeSearch(); };
    if (isSearchOpen) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSearchOpen]);

  // Fetch all watches when the search opens (Featured needs them on pages that
  // did not load any), when a query starts, or when a suggestion is previewed
  useEffect(() => {
    if ((!isSearchOpen && !hasQuery && !activeSuggestion) || watches.all.length || searchWatchesRequested.current) return;
    searchWatchesRequested.current = true;
    setIsLoadingSuggestions(true);
    allWatchesFetched()
      .unwrap()
      .catch(() => { searchWatchesRequested.current = false; })
      .finally(() => setIsLoadingSuggestions(false));
  }, [isSearchOpen, hasQuery, activeSuggestion, allWatchesFetched, watches.all.length]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    closeSearch();
    navigate(`/catalogue?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleWatchClick = (watch) => {
    closeSearch();
    navigate(`/details/${watch.id}`);
  };

  const handleSuggestionClick = (term) => {
    if (isLargeScreen) {
      // Preview in the right panel; clicking the active one again goes back to Featured
      setActiveSuggestion((current) => (current === term ? null : term));
      return;
    }
    closeSearch();
    navigate(`/catalogue?search=${encodeURIComponent(term)}`);
  };

  const handleSuggestionShowMore = () => {
    if (!activeSuggestion) return;
    const param = suggestionIsBrand ? "brand" : "search";
    closeSearch();
    navigate(`/catalogue?${param}=${encodeURIComponent(activeSuggestion)}`);
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };
  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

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
        className="h-11 md:h-14 shadow-md fixed w-full top-0 z-50 px-3 md:px-5 flex items-center justify-between select-none"
        animate={{ y: showNavbar ? 0 : -100 }}
        transition={{ duration: 0.5 }}>
        {/* Left Side */}
        <div className="flex items-center gap-4 mr-2">
          <motion.button
            className="text-[#C40D2E] text-xl cursor-pointer"
            onClick={toggleSidebar}
            aria-label={isSidebarOpen ? "Close menu" : "Open menu"}
            aria-expanded={isSidebarOpen}>
            <motion.div
              animate={{
                rotate: isSidebarOpen ? 180 : 0,
                scale: isSidebarOpen ? 1.2 : 1,
              }}
              transition={{ duration: 0.3 }}>
              <FontAwesomeIcon className="w-6 h-6" icon={faBars} />
            </motion.div>
          </motion.button>

        </div>

        {/* Phones / tablets: the centre menu is hidden, so show the logo centred.
            Positioned by a wrapper div: Header.css forces "#header a { position: relative }",
            which would override absolute positioning on the link itself. */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 lg:hidden">
          <Link to="/" aria-label="SEGMA home" className="flex items-center">
            <img className="h-6 md:h-7" src={segma_logo} alt="" />
          </Link>
        </div>

        {/* Center Nav */}
        <ul className="absolute left-1/2 transform -translate-x-1/2 hidden lg:flex gap-6 text-[#C40D2E] text-sm font-semibold items-center">
          <Header_Link children="About Us" linkTo="/about_us" />
          <Header_Link children="Catalogue" linkTo="/catalogue" />
          <Header_Link linkTo="/" plain label="SEGMA home">
            <img className="h-8" src={segma_logo} alt="" />
          </Header_Link>
          <Header_Link children="Auctions" linkTo="/auctions" />
          <Header_Link children="Community" linkTo="/community" />
        </ul>

        {/* Right Side (tighter on phones so the centred logo stays clear) */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <button
            onClick={openSearch}
            aria-label="Open search"
            className="w-8 h-8 flex items-center justify-center text-[#C40D2E] hover:opacity-70 transition-opacity"
          >
            <FontAwesomeIcon icon={faSearch} className="w-4 h-4" />
          </button>
          {isLoggedIn && <NotificationBell />}
          <Header_IconLink
            linkTo="/mycart"
            label={items.length > 0 ? `Cart, ${items.length} item${items.length === 1 ? "" : "s"}` : "Cart"}>
            <FontAwesomeIcon icon={faShoppingCart} className="h-4 w-4" />
            {items.length > 0 && <Badge num={items.length} />}
          </Header_IconLink>
          <Header_IconLink linkTo="/myprofile" label={isLoggedIn ? "My account" : "Sign in"}>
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
              <FontAwesomeIcon icon={faUser} />
            )}
          </Header_IconLink>
        </div>
      </motion.div>

      {/* ── Full-page search overlay ── */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            className="fixed inset-0 bg-white z-[200] flex flex-col overflow-hidden"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {/* Search bar row */}
            <div className="border-b border-gray-200 px-6 md:px-12 flex items-center gap-4 h-16 md:h-20 flex-shrink-0">
              <FontAwesomeIcon icon={faSearch} className="text-gray-400 w-4 h-4 flex-shrink-0" />
              <form onSubmit={handleSearchSubmit} className="flex-1">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search watches, brands, collections…"
                  className="w-full text-lg md:text-2xl font-light text-gray-800 placeholder-gray-300 outline-none bg-transparent"
                  aria-label="Search"
                />
              </form>
              <button
                onClick={closeSearch}
                aria-label="Close search"
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors text-gray-500 flex-shrink-0"
              >
                <FontAwesomeIcon icon={faTimes} className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto">
              {!hasQuery ? (
                /* ── Default: suggestions + featured ── */
                <div className="flex flex-col md:flex-row h-full">

                  {/* Left — Suggestions */}
                  <div className="md:w-64 lg:w-72 flex-shrink-0 px-6 md:px-10 py-8 border-b md:border-b-0 md:border-r border-gray-100">
                    <p className="text-[11px] font-semibold tracking-[3px] uppercase text-gray-400 mb-5">
                      Suggestions
                    </p>
                    <ul className="space-y-1">
                      {SUGGESTIONS.map((term) => {
                        const active = isLargeScreen && activeSuggestion === term;
                        return (
                          <li key={term}>
                            <button
                              onClick={() => handleSuggestionClick(term)}
                              aria-pressed={isLargeScreen ? active : undefined}
                              className={`w-full text-left py-2 text-sm transition-colors flex items-center gap-2 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C40D2E]/30 ${
                                active ? "text-[#C40D2E] font-semibold" : "text-gray-600 hover:text-[#C40D2E]"
                              }`}
                            >
                              <span className={`h-px bg-[#C40D2E] transition-all ${active ? "w-4" : "w-0"}`} />
                              {term}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* Right — suggestion preview (large screens) or Featured watches */}
                  {isLargeScreen && activeSuggestion ? (
                    <div className="flex-1 px-10 py-8 flex flex-col">
                      <div className="flex items-baseline justify-between mb-6">
                        <p className="text-[11px] font-semibold tracking-[3px] uppercase text-gray-800">
                          {activeSuggestion}
                          {suggestionMatches.length > 0 && (
                            <span className="ml-2 text-gray-400">({suggestionMatches.length})</span>
                          )}
                        </p>
                        <button
                          onClick={() => setActiveSuggestion(null)}
                          className="text-[11px] font-semibold tracking-[2px] uppercase text-gray-400 hover:text-[#C40D2E] transition-colors"
                        >
                          ← Featured
                        </button>
                      </div>

                      {watches.all.length === 0 ? (
                        <p className="text-sm text-gray-400">Loading…</p>
                      ) : suggestionPreview.length === 0 ? (
                        <p className="text-sm text-gray-400">No {activeSuggestion} watches yet.</p>
                      ) : (
                        // Same grid and card size as "Featured": 4 per row
                        <div className="grid grid-cols-4 gap-4">
                          {suggestionPreview.map((watch) => (
                            <button
                              key={watch.id}
                              onClick={() => handleWatchClick(watch)}
                              className="text-left group"
                            >
                              <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-3">
                                {watch.main_img ? (
                                  <img
                                    src={watch.main_img}
                                    alt={watch.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gray-100" />
                                )}
                              </div>
                              <p className="text-xs font-semibold text-gray-800 leading-snug line-clamp-2 group-hover:text-[#C40D2E] transition-colors">
                                {watch.title}
                              </p>
                              {watch.brand && (
                                <p className="text-[11px] text-gray-400 mt-0.5">{watch.brand}</p>
                              )}
                              <p className="text-xs text-[#C40D2E] font-medium mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                Details →
                              </p>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Bottom centre: open the full list in the catalogue */}
                      <div className="mt-auto pt-8 flex justify-center">
                        <button
                          onClick={handleSuggestionShowMore}
                          className="inline-flex items-center gap-2 rounded-full border border-gray-300 px-6 py-2.5 text-xs font-semibold tracking-[2px] uppercase text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E] transition-colors"
                        >
                          Show more <FontAwesomeIcon icon={faArrowRight} className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                  <div className="flex-1 px-6 md:px-10 py-8">
                    <p className="text-[11px] font-semibold tracking-[3px] uppercase text-gray-400 mb-6">
                      Featured
                    </p>
                    {featuredWatches.length === 0 ? (
                      <p className="text-sm text-gray-400">Loading…</p>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {featuredWatches.map((watch) => (
                          <button
                            key={watch.id}
                            onClick={() => handleWatchClick(watch)}
                            className="text-left group"
                          >
                            <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-3">
                              {watch.main_img ? (
                                <img
                                  src={watch.main_img}
                                  alt={watch.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full bg-gray-100" />
                              )}
                            </div>
                            <p className="text-xs font-semibold text-gray-800 leading-snug line-clamp-2 group-hover:text-[#C40D2E] transition-colors">
                              {watch.title}
                            </p>
                            {watch.brand && (
                              <p className="text-[11px] text-gray-400 mt-0.5">{watch.brand}</p>
                            )}
                            <p className="text-xs text-[#C40D2E] font-medium mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              Details →
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  )}
                </div>
              ) : (
                /* ── Results ── */
                <div className="flex flex-col md:flex-row">

                  {/* Left — matching watch titles */}
                  <div className="md:w-64 lg:w-72 flex-shrink-0 px-6 md:px-10 py-8 border-b md:border-b-0 md:border-r border-gray-100">
                    <p className="text-[11px] font-semibold tracking-[3px] uppercase text-gray-400 mb-5">
                      Matches
                    </p>
                    {isLoadingSuggestions ? (
                      <p className="text-sm text-gray-400">Loading…</p>
                    ) : watchResults.length === 0 && auctionResults.length === 0 ? (
                      <p className="text-sm text-gray-400">No matches found</p>
                    ) : (
                      <ul className="space-y-1">
                        {watchResults.map((w) => (
                          <li key={w.id}>
                            <button
                              onClick={() => handleWatchClick(w)}
                              className="w-full text-left py-2 text-sm text-gray-700 hover:text-[#C40D2E] transition-colors truncate"
                            >
                              {w.title}
                            </button>
                          </li>
                        ))}
                        {auctionResults.map((a) => (
                          <li key={a.id}>
                            <button
                              onClick={() => { closeSearch(); navigate(`/auctions/${a.id}`); }}
                              className="w-full text-left py-2 text-sm text-gray-700 hover:text-[#C40D2E] transition-colors flex items-center gap-2"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C40D2E] flex-shrink-0 animate-pulse" />
                              {a.watch?.title}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {(watchResults.length > 0 || auctionResults.length > 0) && (
                      <button
                        onClick={handleSearchSubmit}
                        className="mt-6 text-xs font-semibold text-[#C40D2E] hover:underline flex items-center gap-1"
                      >
                        See all results <FontAwesomeIcon icon={faArrowRight} className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>

                  {/* Right — watch cards */}
                  <div className="flex-1 px-6 md:px-10 py-8">
                    <p className="text-[11px] font-semibold tracking-[3px] uppercase text-gray-400 mb-6">
                      Watches
                    </p>
                    {watchResults.length === 0 ? (
                      <p className="text-sm text-gray-400">No watches found for "{searchQuery}"</p>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {watchResults.map((watch) => (
                          <button
                            key={watch.id}
                            onClick={() => handleWatchClick(watch)}
                            className="text-left group"
                          >
                            <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-3">
                              {watch.main_img ? (
                                <img
                                  src={watch.main_img}
                                  alt={watch.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full bg-gray-100" />
                              )}
                            </div>
                            <p className="text-xs font-semibold text-gray-800 leading-snug line-clamp-2 group-hover:text-[#C40D2E] transition-colors">
                              {watch.title}
                            </p>
                            {watch.brand && (
                              <p className="text-[11px] text-gray-400 mt-0.5">{watch.brand}</p>
                            )}
                            <p className="text-xs text-[#C40D2E] font-medium mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              Details →
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side menu (hamburger) */}
      <SideMenu
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
        menuRef={sidebarRef}
      />
    </>
  );
}

export default Header;
