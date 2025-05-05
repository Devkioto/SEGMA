import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import Active_showBtn from "../components/Active_showBtn";
import Auction_Show from "../components/Auction_Show";
import Auction_Card from "../components/Auction_Card";
import { getImage } from "../utils/imgUtils";
import { useAuction } from "../hooks/useAuction";
import Loading from "../components/Loading";
import { formatCurrency } from "../utils/cartUtils";

const Auctions = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [currentPrice, setCurrentPrice] = useState(500000);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [selectedCondition, setSelectedCondition] = useState(null);

  const {
    auctions,
    loading,
    handleBrandChange,
    handlePriceChange,
    handleConditionChange,
    handleResetFilters: resetAuctionFilters,
  } = useAuction();

  const handleResetFilters = () => {
    resetAuctionFilters();
    setCurrentPrice(500000);
    setSelectedBrands([]);
    setSelectedCondition(null);
  };

  useEffect(() => {
    handleBrandChange(selectedBrands);
        // Set an interval to auto-move the slider
        const interval = setInterval(() => {
          setActiveIndex((prevIndex) => (prevIndex + 1) % 3); // Assuming you have 3 slides
        }, 5000); // Change every 5 seconds
    
        // Clear the interval when the component unmounts
        return () => clearInterval(interval);
  }, [selectedBrands]);

  return (
    <Layout>
      <div className="flex flex-col items-center gap-8 p-8 relative top-10">
        {/* Carousel / Showcases */}
        <div className="w-full h-[500px] rounded-lg relative overflow-hidden">
          <div className="h-2.5 w-[52px] flex justify-between items-center absolute bottom-8 left-1/2 -translate-x-1/2 z-40">
            {[0, 1, 2].map((i) => (
              <Active_showBtn
                key={i}
                active={activeIndex === i}
                onClick={() => setActiveIndex(i)}
              />
            ))}
          </div>
          <Auction_Show
            title="Patek Philippe Nautilus"
            cBid={1230}
            tRemainig={{ heure: 12, minute: "05" }}
            auctionImg={getImage("auction.png", "auction_img")}
            index={0}
            activeIndex={activeIndex}
          />
          <Auction_Show
            title="Segma Watch"
            cBid={2399}
            tRemainig={{ heure: 12, minute: 45 }}
            auctionImg={getImage("auction2.jpg", "auction_img")}
            index={1}
            activeIndex={activeIndex}
          />
          <Auction_Show
            title="Omega Speedmaster"
            cBid={1230}
            tRemainig={{ heure: 12, minute: "05" }}
            auctionImg={getImage("auction.png", "auction_img")}
            index={2}
            activeIndex={activeIndex}
          />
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
                  {["Rolex", "Patek Phillipe", "Audemars Peguet"].map(
                    (brand) => (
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
                    )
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
                    auctions.map((auction, idx) => (
                      <Auction_Card
                        key={idx}
                        imgAuction={getImage(auction.imgAuction, "auction_img")}
                        titleAuction={auction.titleAuction}
                        CBid={auction.CBid}
                        Time={{
                          heure: auction.Time.heure,
                          minute: auction.Time.minute,
                        }}
                        NBids={auction.NBids}
                        Verified={auction.Verified}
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
