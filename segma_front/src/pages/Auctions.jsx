import React, { useEffect, useState, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import Layout from "../components/Layout";
import Active_showBtn from "../components/Active_showBtn";
import Auction_Card from "../components/Auction_Card";
import { useAuction } from "../hooks/useAuction";
import Loading from "../components/Loading";
import PageMeta from "../components/PageMeta";
import { formatCurrency } from "../utils/cartUtils";
import { Outlet, useParams, useNavigate } from "react-router-dom";
import { useAuctionTimer } from "../hooks/useAuctionTimer";
import { showAuthGate } from "../utils/authGate";
import { useSelector } from "react-redux";

const auctionShowcaseImages = [
  "/auction_img/auction.png",
  "/auction_img/auction2.jpg",
  "/auction_img/auction_SimgO.webp",
];

const Auction_Show = ({
  id,
  title,
  cBid,
  tRemainig,
  auctionImg,
  index,
  activeIndex,
  dragConstraints,
  onDragEnd,
  onDragStart,
}) => {
  const navigate = useNavigate();
  const authUser = useSelector((s) => s.user?.user);
  const isActive = index === activeIndex;
  const direction = index > activeIndex ? 1 : -1;
  const Time = useAuctionTimer({ endsAt: tRemainig });
  const ended = new Date(tRemainig) < new Date();

  return (
    <motion.div
      className={`absolute top-0 w-full h-full`}
      initial={{ opacity: 0, x: `${direction * 100}%` }}
      animate={{
        opacity: isActive ? 1 : 0,
        x: isActive ? 0 : `${direction * 100}%`,
        zIndex: isActive ? 20 : 10,
      }}
      transition={{
        duration: 0.7,
        ease: [0.32, 0.72, 0, 1],
      }}
      drag="x"
      dragConstraints={dragConstraints}
      onDragEnd={onDragEnd}
      onDragStart={onDragStart}
      dragElastic={0.1}>
      <div className="absolute inset-0 z-0">
        <img
          className="w-full h-full object-cover object-center brightness-50"
          src={auctionImg}
          loading="lazy"
          alt={title}
        />
      </div>

      <motion.div
        className="h-1/2 md:h-1/3 md:w-[442px] m-8 flex flex-col justify-between text-white z-10 relative"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 20 }}
        transition={{ delay: isActive ? 0.3 : 0 }}>
        <h2 className="text-4xl font-bold">{title}</h2>
        <div className="flex gap-4">
          <div>
            <span className="text-[#D1D5DB]">Current bid</span>
            <p className="text-2xl font-bold">${cBid.toLocaleString()}</p>
          </div>
          <div>
            <span className="text-[#D1D5DB]">Time remaining</span>
            <p className={`text-2xl font-bold tabular-nums ${!ended && parseInt(Time.hours) === 0 ? "text-red-400" : ""}`}>
              {ended ? "Ended" : `${Time.hours}:${Time.minutes}:${Time.seconds}`}
            </p>
          </div>
        </div>
        <motion.button
          className="w-[151px] h-[48px] bg-[#C40D2E] rounded-sm text-base font-semibold"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => { if (!authUser) { showAuthGate("bid"); return; } navigate(`/auctions/${id}`); }}>
          Place Bid Now
        </motion.button>
      </motion.div>
    </motion.div>
  );
};

const Auctions = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [currentPrice, setCurrentPrice] = useState(500000);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [selectedCondition, setSelectedCondition] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef(null);

  const {
    auctions,
    allAuctions,
    topAuctions,
    loading,
    handleBrandChange,
    handlePriceChange,
    handleConditionChange,
    handleResetFilters: resetAuctionFilters,
  } = useAuction();

  const availableBrands = useMemo(
    () => [...new Set((allAuctions ?? []).map((a) => a.watch?.title).filter(Boolean))],
    [allAuctions]
  );
  const slideCount = topAuctions.length || auctionShowcaseImages.length;

  const handleResetFilters = () => {
    resetAuctionFilters();
    setCurrentPrice(500000);
    setSelectedBrands([]);
    setSelectedCondition(null);
  };

  const handleDragEnd = (event, info) => {
    setIsDragging(false);
    if (info.offset.x > 50) {
      // Swiped right
      setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
    } else if (info.offset.x < -50) {
      // Swiped left
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }
  };

  useEffect(() => {
    setActiveIndex((current) => current % slideCount);
    const interval = setInterval(() => {
      if (!isDragging) {
        setActiveIndex((prev) => (prev + 1) % slideCount);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isDragging, slideCount]);

  useEffect(() => {
    handleBrandChange(selectedBrands);
  }, [selectedBrands, handleBrandChange]);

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
      <div className="flex flex-col items-center gap-8 p-8 relative top-10">
        {/* Carousel / Showcases */}
        <div
          className="w-full h-[500px] rounded-lg relative overflow-hidden"
          ref={sliderRef}>
          <div className="h-2.5 w-[52px] flex justify-between items-center absolute bottom-8 left-1/2 -translate-x-1/2 z-40">
            {Array.from({ length: slideCount }, (_, i) => (
              <Active_showBtn
                key={i}
                active={activeIndex === i}
                onClick={() => setActiveIndex(i)}
              />
            ))}
          </div>
          {topAuctions.length > 0 ? (
            topAuctions.map((auction, index) => (
              <Auction_Show
                key={auction.id}
                id={auction.id}
                title={auction.watch.title}
                cBid={auction.current_bid}
                tRemainig={auction.ends_at}
                auctionImg={auction.background_image_url || auctionShowcaseImages[index % auctionShowcaseImages.length]}
                index={index}
                activeIndex={activeIndex}
                dragConstraints={sliderRef}
                onDragEnd={handleDragEnd}
                onDragStart={() => setIsDragging(true)}
              />
            ))
          ) : (
            <motion.div
              key={activeIndex}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <img
                className="h-full w-full object-cover object-center brightness-50"
                src={auctionShowcaseImages[activeIndex]}
                alt="Featured watch"
              />
              <div className="absolute inset-0 flex flex-col justify-center p-8 text-white">
                <h2 className="text-4xl font-bold">Watch Auctions</h2>
                <p className="mt-3 text-lg">New auctions will appear here when available.</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Filters + Auction Cards */}
        <div className="w-full mb-6 flex flex-wrap lg:flex-nowrap justify-center gap-6">
          {loading ? (
            <div className="w-full h-[450px] flex justify-center items-center">
              <Loading />
            </div>
          ) : (
            <>
              {/* Filters Sidebar */}
              <div className="w-full lg:w-2/8 p-6 bg-white rounded-sm shadow-md">
                <h3 className="text-[18px] text-center font-bold mb-4">
                  Filters
                </h3>

                {/* Brands */}
                <div className="mb-6">
                  <h4 className="text-[16px] font-semibold mb-2">Brands</h4>
                  {availableBrands.length === 0 ? (
                    <p className="text-sm text-gray-400">No brands available</p>
                  ) : (
                    availableBrands.map((brand) => (
                      <label
                        key={brand}
                        className="flex items-center mb-2 cursor-pointer">
                        <input
                          type="checkbox"
                          className="mr-2 w-4 h-4 rounded-sm border"
                          style={{ accentColor: "#C40D2E" }}
                          checked={selectedBrands.includes(brand)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setSelectedBrands((prev) =>
                              checked
                                ? [...prev, brand]
                                : prev.filter((b) => b !== brand)
                            );
                          }}
                        />
                        {brand}
                      </label>
                    ))
                  )}
                </div>

                {/* Price Range */}
                <div className="mb-6">
                  <h4 className="text-[16px] font-semibold mb-2">
                    Price Range
                  </h4>
                  <div className="flex justify-between text-[#6B7280] text-sm mb-1">
                    <span>$ 0</span>
                    <span className="text-black">
                      {formatCurrency(currentPrice)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="500000"
                    value={currentPrice}
                    className="w-full h-2 bg-gray-200 rounded-lg cursor-pointer"
                    style={{ accentColor: "#C40D2E" }}
                    onChange={(e) => {
                      const price = Number(e.target.value);
                      setCurrentPrice(price);
                      handlePriceChange([0, price]);
                    }}
                  />
                </div>

                {/* Condition */}
                <div className="mb-6">
                  <h4 className="text-[16px] font-semibold mb-2">Condition</h4>
                  {["new", "preOwned"].map((cond) => (
                    <label
                      key={cond}
                      className="flex items-center mb-2 cursor-pointer">
                      <input
                        type="radio"
                        name="condition"
                        className="mr-2 w-4 h-4 rounded-sm border"
                        style={{ accentColor: "#C40D2E" }}
                        checked={selectedCondition === cond}
                        onChange={() => {
                          handleConditionChange(cond);
                          setSelectedCondition(cond);
                        }}
                      />
                      {cond === "new" ? "New" : "PreOwned"}
                    </label>
                  ))}
                </div>

                <div className="border-t border-t-[#878d99] pb-0 p-2.5">
                  <button
                    type="button"
                    className="w-full bg-[#C40D2E] py-2 rounded-sm text-white cursor-pointer"
                    onClick={handleResetFilters}>
                    Reset Filter
                  </button>
                </div>
              </div>

              {/* Auction Cards */}
              <div className="w-full flex flex-col gap-4">
                <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
                  {auctions.length === 0 ? (
                    <div className="w-full min-h-[435px] flex flex-col gap-2 items-center justify-center">
                      <img src="/segma.svg" alt="segma logo" />
                      <span className="text-[#C40D2E]">
                        no auction available
                      </span>
                    </div>
                  ) : (
                    auctions.map((auction) => (
                      <Auction_Card
                        key={auction.id}
                        auction={auction}
                      />
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Auctions;
