import React from "react";
import { formatCurrency } from "../utils/cartUtils";
import { Link } from "react-router-dom";
import { useAuctionTimer } from "../hooks/useAuctionTimer";

const Auction_Card = ({ auction }) => {
  const Time = useAuctionTimer({ endsAt: auction.ends_at });
  return (
    <div className="h-[432px] w-full md:w-[300px]  flex flex-col justify-between bg-white rounded-sm shadow-sm overflow-hidden">
      <div className="w-full h-[192px]">
        <img
          className=" w-full h-full inset-0 object-cover object-center"
          loading="lazy"
          src={auction.watch.main_img}
          alt=""
        />
      </div>
      <div className="w-full  flex flex-col items-center justify-between p-4 ">
        <div className="w-full h-[28px] mb-1.5 flex items-center justify-between gap-2">
          <h3 className="text-[18px] font-bold">{auction.watch.title}</h3>
          <span
            className={` h-full flex-none flex items-center justify-center px-2 py-1 ${
              auction.verified
                ? "bg-[#DCFCE7]  text-[#166534]"
                : "bg-[#fcdcdc]  text-[#651616]"
            } rounded-sm  font-medium tracking-wide`}>
            {auction.verified ? "Verified" : "Unverified"}
          </span>
        </div>
        <div className="w-full h-[148px] flex flex-col items-center justify-around">
          <div className="w-full h-[20px] flex justify-between ">
            <span className="text-[#6B7280]">Current Bid</span>
            <span className="font-semibold ">
              {formatCurrency(auction.current_bid)}
            </span>
          </div>
          <div className="w-full h-[20px] flex justify-between ">
            <span className="text-[#6B7280]">Time Left</span>
            <span className="font-semibold">
              {new Date(auction.ends_at) < new Date()
                ? "Ended"
                : `${Time.hours}h ${Time.minutes}m`}
            </span>
          </div>
          <div className="w-full h-[20px] flex justify-between ">
            <span className="text-[#6B7280]">Bids</span>
            <span className="font-semibold ">{auction.number_of_bids}</span>
          </div>
          {auction.stream_status !== "scheduled" ? (
            <Link to={`/auctions/${auction.id}`}>
              <button
                className="w-[206px] h-[40px] mx-auto rounded-xs bg-[#C40D2E] text-white text-[16px] font-meduim cursor-pointer"
                type="button">
                Join Now
              </button>
            </Link>
          ) : (
            <button
              className="w-[206px] h-[40px] mx-auto rounded-xs bg-[#C40D2E] text-white text-[16px] font-meduim "
              type="button">
              Coming Soon
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auction_Card;
