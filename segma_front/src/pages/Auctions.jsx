import { useEffect, useState, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import Layout from "../components/Layout";
import Active_showBtn from "../components/Active_showBtn";
import Auction_Card from "../components/Auction_Card";
import { useAuction } from "../hooks/useAuction";
import Loading from "../components/Loading";
import PageMeta from "../components/PageMeta";
import { formatCurrency } from "../utils/cartUtils";
import { Outlet, useParams, useNavigate } from "react-router-dom";
import { showAuthGate } from "../utils/authGate";
import { useSelector } from "react-redux";
import { useNow, formatDuration, getAuctionState } from "../utils/auctionStatus";

const auctionShowcaseImages = [
  "/auction_img/auction.png",
  "/auction_img/auction2.jpg",
  "/auction_img/auction_SimgO.webp",
];

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "live", label: "Live" },
  { value: "upcoming", label: "Upcoming" },
  { value: "ended", label: "Ended" },
];

const SORT_OPTIONS = [
  { value: "status", label: "Live first" },
  { value: "ending", label: "Ending soon" },
  { value: "price_desc", label: "Highest bid" },
  { value: "price_asc", label: "Lowest bid" },
  { value: "newest", label: "Newest" },
];

const STATE_ORDER = { live: 0, upcoming: 1, ended: 2 };

/** Round a price up to a "nice" slider maximum (e.g. 3,000,000 → 3,000,000; 14,760 → 15,000) */
function niceMax(value) {
  if (!value || value <= 0) return 10000;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

const Auction_Show = ({ auction, fallbackImg, index, activeIndex, dragConstraints, onDragEnd, onDragStart }) => {
  const navigate = useNavigate();
  const authUser = useSelector((s) => s.user?.user);
  const now = useNow(1000);
  const isActive = index === activeIndex;
  const direction = index > activeIndex ? 1 : -1;
  const { state, msLeft, msUntilStart } = getAuctionState(auction, now);
  const watch = auction.watch ?? {};

  const handleOpen = () => {
    if (!authUser) {
      showAuthGate("bid");
      return;
    }
    navigate(`/auctions/${auction.id}`);
  };

  return (
    <motion.div
      className="absolute top-0 w-full h-full"
      initial={{ opacity: 0, x: `${direction * 100}%` }}
      animate={{ opacity: isActive ? 1 : 0, x: isActive ? 0 : `${direction * 100}%`, zIndex: isActive ? 20 : 10 }}
      transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
      drag="x"
      dragConstraints={dragConstraints}
      onDragEnd={onDragEnd}
      onDragStart={onDragStart}
      dragElastic={0.1}>
      <div className="absolute inset-0 z-0">
        <img
          className="w-full h-full object-cover object-center brightness-50"
          src={auction.background_image_url || fallbackImg}
          loading="lazy"
          alt=""
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />
      </div>

      <motion.div
        className="relative z-10 flex h-full max-w-xl flex-col justify-end gap-5 p-6 pb-16 text-white md:justify-center md:p-12"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 20 }}
        transition={{ delay: isActive ? 0.3 : 0 }}>
        <div className="flex items-center gap-3">
          <span
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              state === "live" ? "bg-[#C40D2E]" : state === "upcoming" ? "bg-amber-500" : "bg-white/20"
            }`}>
            {state === "live" && <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />}
            {state === "live" ? "Live now" : state === "upcoming" ? "Upcoming" : "Ended"}
          </span>
          {watch.brand && <span className="text-xs uppercase tracking-[0.25em] text-white/70">{watch.brand}</span>}
        </div>

        <h2 className="text-3xl font-bold leading-tight md:text-5xl">{watch.title ?? "Auction"}</h2>

        <div className="flex gap-8">
          <div>
            <span className="text-xs uppercase tracking-wider text-white/60">
              {state === "ended" ? "Final bid" : "Current bid"}
            </span>
            <p className="text-2xl font-bold md:text-3xl">{formatCurrency(auction.current_bid)}</p>
          </div>
          <div>
            <span className="text-xs uppercase tracking-wider text-white/60">
              {state === "live" ? "Time left" : state === "upcoming" ? "Starts in" : "Status"}
            </span>
            <p className={`text-2xl font-bold tabular-nums md:text-3xl ${state === "live" && msLeft !== null && msLeft < 3600000 ? "text-red-300" : ""}`}>
              {state === "ended"
                ? "Ended"
                : state === "live"
                  ? msLeft !== null ? formatDuration(msLeft, true) : "Now"
                  : msUntilStart ? formatDuration(msUntilStart) : "Soon"}
            </p>
          </div>
        </div>

        {state !== "upcoming" && (
          <motion.button
            className={`w-fit rounded-sm px-6 py-3 text-sm font-semibold ${
              state === "live" ? "bg-[#C40D2E] hover:bg-[#a30e0e]" : "bg-white/15 hover:bg-white/25 backdrop-blur"
            }`}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleOpen}>
            {state === "live" ? "Place a bid now" : "View results"}
          </motion.button>
        )}
      </motion.div>
    </motion.div>
  );
};

const Auctions = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false); // mobile only
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [status, setStatus] = useState("");
  const [maxPrice, setMaxPrice] = useState(null); // null = no limit
  const [sortBy, setSortBy] = useState("status");
  const sliderRef = useRef(null);
  const now = useNow(30000);

  const { allAuctions, topAuctions, loading } = useAuction();
  const list = useMemo(() => allAuctions ?? [], [allAuctions]);

  // Brand options from the watches being auctioned
  const availableBrands = useMemo(
    () => [...new Set(list.map((a) => a.watch?.brand).filter(Boolean))].sort(),
    [list]
  );
  const priceCeiling = useMemo(
    () => niceMax(Math.max(0, ...list.map((a) => Number(a.current_bid) || 0))),
    [list]
  );

  const filtered = useMemo(() => {
    const withState = list.map((a) => ({ auction: a, ...getAuctionState(a, now) }));
    const result = withState.filter(({ auction, state }) => {
      const brandOk = selectedBrands.length === 0 || selectedBrands.includes(auction.watch?.brand);
      const statusOk = !status || state === status;
      const priceOk = maxPrice === null || Number(auction.current_bid) <= maxPrice;
      return brandOk && statusOk && priceOk;
    });

    const bid = (x) => Number(x.auction.current_bid) || 0;
    const sorters = {
      status: (a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || bid(b) - bid(a),
      ending: (a, b) =>
        STATE_ORDER[a.state] - STATE_ORDER[b.state] ||
        (a.msLeft ?? Infinity) - (b.msLeft ?? Infinity),
      price_desc: (a, b) => bid(b) - bid(a),
      price_asc: (a, b) => bid(a) - bid(b),
      newest: (a, b) => b.auction.id - a.auction.id,
    };
    return result.sort(sorters[sortBy]).map((x) => x.auction);
  }, [list, now, selectedBrands, status, maxPrice, sortBy]);

  const counts = useMemo(() => {
    const c = { live: 0, upcoming: 0, ended: 0 };
    list.forEach((a) => { c[getAuctionState(a, now).state] += 1; });
    return c;
  }, [list, now]);

  const activeFilterCount = selectedBrands.length + (status ? 1 : 0) + (maxPrice !== null ? 1 : 0);

  const handleResetFilters = () => {
    setSelectedBrands([]);
    setStatus("");
    setMaxPrice(null);
    setSortBy("status");
  };

  // Hero slider
  const slideCount = topAuctions.length || auctionShowcaseImages.length;
  const handleDragEnd = (event, info) => {
    setIsDragging(false);
    if (info.offset.x > 50) setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
    else if (info.offset.x < -50) setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  useEffect(() => {
    setActiveIndex((current) => current % slideCount);
    const interval = setInterval(() => {
      if (!isDragging) setActiveIndex((prev) => (prev + 1) % slideCount);
    }, 6000);
    return () => clearInterval(interval);
  }, [isDragging, slideCount]);

  const id = useParams().id;
  if (id) {
    return <Outlet />;
  }

  return (
    <Layout hideFooter>
      <PageMeta
        title="Live Auctions"
        description="Bid on exclusive, limited-edition luxury watches in real-time. Live auctions updated every second."
      />
      <div className="relative top-10 flex flex-col items-center gap-8 px-4 py-8 md:px-8">
        {/* Hero slider */}
        <div className="relative h-[420px] w-full overflow-hidden rounded-xl md:h-[500px]" ref={sliderRef}>
          <div className="absolute bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2">
            {Array.from({ length: slideCount }, (_, i) => (
              <Active_showBtn key={i} active={activeIndex === i} onClick={() => setActiveIndex(i)} />
            ))}
          </div>
          {topAuctions.length > 0 ? (
            topAuctions.map((auction, index) => (
              <Auction_Show
                key={auction.id}
                auction={auction}
                fallbackImg={auctionShowcaseImages[index % auctionShowcaseImages.length]}
                index={index}
                activeIndex={activeIndex}
                dragConstraints={sliderRef}
                onDragEnd={handleDragEnd}
                onDragStart={() => setIsDragging(true)}
              />
            ))
          ) : (
            <motion.div key={activeIndex} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
              <img className="h-full w-full object-cover object-center brightness-50" src={auctionShowcaseImages[activeIndex]} alt="" />
              <div className="absolute inset-0 flex flex-col justify-center p-8 text-white">
                <h2 className="text-4xl font-bold">Watch Auctions</h2>
                <p className="mt-3 text-lg">New auctions will appear here when available.</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Filters + results */}
        {loading ? (
          <div className="flex h-[450px] w-full items-center justify-center">
            <Loading />
          </div>
        ) : (
          <div className="mb-6 flex w-full flex-col gap-6 lg:flex-row lg:items-start">
            {/* Filters sidebar */}
            <aside className="w-full rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5 lg:sticky lg:top-20 lg:w-72 lg:shrink-0">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  className="flex items-center gap-2 text-lg font-bold lg:pointer-events-none"
                  onClick={() => setFiltersOpen((o) => !o)}
                  aria-expanded={filtersOpen}
                  aria-controls="auction__filters">
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C40D2E] px-1.5 text-[11px] text-white">
                      {activeFilterCount}
                    </span>
                  )}
                  <svg className={`h-4 w-4 transition-transform lg:hidden ${filtersOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {activeFilterCount > 0 && (
                  <button type="button" onClick={handleResetFilters} className="text-sm text-[#C40D2E] hover:underline">
                    Reset
                  </button>
                )}
              </div>

              <div id="auction__filters" className={`${filtersOpen ? "block" : "hidden"} lg:block mt-5 space-y-6`}>
                {/* Status */}
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-gray-500">Status</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {STATUS_OPTIONS.map((opt) => {
                      const count = opt.value ? counts[opt.value] : list.length;
                      const active = status === opt.value;
                      return (
                        <button
                          key={opt.value || "all"}
                          type="button"
                          onClick={() => setStatus(opt.value)}
                          aria-pressed={active}
                          className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm transition-colors ${
                            active ? "border-[#C40D2E] bg-[#C40D2E] text-white" : "border-gray-200 text-gray-700 hover:border-[#C40D2E]"
                          }`}>
                          <span className="flex items-center gap-1.5">
                            {opt.value === "live" && <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white" : "bg-[#C40D2E]"} animate-pulse`} />}
                            {opt.label}
                          </span>
                          <span className={`text-xs ${active ? "text-white/80" : "text-gray-400"}`}>{count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Brands */}
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-gray-500">Brand</h4>
                  {availableBrands.length === 0 ? (
                    <p className="text-sm text-gray-400">No brands yet</p>
                  ) : (
                    <div className="space-y-2">
                      {availableBrands.map((brand) => (
                        <label key={brand} className="flex cursor-pointer items-center justify-between text-sm">
                          <span className="flex items-center">
                            <input
                              type="checkbox"
                              className="mr-2 h-4 w-4"
                              style={{ accentColor: "#C40D2E" }}
                              checked={selectedBrands.includes(brand)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setSelectedBrands((prev) => (checked ? [...prev, brand] : prev.filter((b) => b !== brand)));
                              }}
                            />
                            {brand}
                          </span>
                          <span className="text-xs text-gray-400">
                            {list.filter((a) => a.watch?.brand === brand).length}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Max current bid */}
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-gray-500">Max current bid</h4>
                  <div className="mb-1 flex justify-between text-sm text-gray-500">
                    <span>{formatCurrency(0)}</span>
                    <span className="font-medium text-gray-900">
                      {maxPrice === null ? "Any" : formatCurrency(maxPrice)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={priceCeiling}
                    step={Math.max(1, Math.round(priceCeiling / 100))}
                    value={maxPrice ?? priceCeiling}
                    className="h-2 w-full cursor-pointer rounded-lg bg-gray-200"
                    style={{ accentColor: "#C40D2E" }}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      setMaxPrice(value >= priceCeiling ? null : value);
                    }}
                    aria-label="Maximum current bid"
                  />
                </div>
              </div>
            </aside>

            {/* Results */}
            <section className="min-w-0 flex-1">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">{filtered.length}</span>{" "}
                  {filtered.length === 1 ? "auction" : "auctions"}
                  {counts.live > 0 && (
                    <span className="ml-2 inline-flex items-center gap-1 text-[#C40D2E]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C40D2E] animate-pulse" />
                      {counts.live} live now
                    </span>
                  )}
                </p>
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  Sort by
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800">
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              {filtered.length === 0 ? (
                <div className="flex min-h-[360px] w-full flex-col items-center justify-center gap-3 rounded-xl bg-white p-8 text-center ring-1 ring-black/5">
                  <img src="/segma.svg" alt="" className="h-10 opacity-80" />
                  <p className="font-semibold text-gray-700">
                    {list.length === 0 ? "No auctions yet" : "No auctions match your filters"}
                  </p>
                  <p className="text-sm text-gray-500">
                    {list.length === 0 ? "New auctions will appear here." : "Try another status or brand."}
                  </p>
                  {activeFilterCount > 0 && (
                    <button type="button" onClick={handleResetFilters} className="mt-1 rounded-md bg-[#C40D2E] px-4 py-2 text-sm font-semibold text-white">
                      Reset filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filtered.map((auction) => (
                    <Auction_Card key={auction.id} auction={auction} />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Auctions;
