import React from "react";
import { formatCurrency } from "../utils/cartUtils";
import { Link, useNavigate } from "react-router-dom";
import { useAuctionTimer } from "../hooks/useAuctionTimer";
import { useSelector } from "react-redux";
import { showAuthGate } from "../utils/authGate";

const CountdownDisplay = ({ endsAt }) => {
  const Time = useAuctionTimer({ endsAt });
  const ended = new Date(endsAt) < new Date();
  const urgent = !ended && parseInt(Time.hours) === 0;

  if (ended) {
    return <span className="font-semibold text-gray-400">Ended</span>;
  }

  return (
    <span className={`font-semibold tabular-nums ${urgent ? "text-[#C40D2E]" : ""}`}>
      {urgent && (
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C40D2E] animate-pulse mr-1 mb-0.5" />
      )}
      {Time.hours}:{Time.minutes}:{Time.seconds}
    </span>
  );
};

const Auction_Card = ({ auction }) => {
  const navigate = useNavigate();
  const authUser = useSelector((s) => s.user?.user);

  const handleJoin = () => {
    if (!authUser) {
      showAuthGate("Sign in to join live auctions and place bids.");
      return;
    }
    navigate(`/auctions/${auction.id}`);
  };

  return (
    <div className="h-[432px] w-full md:w-[300px] flex flex-col justify-between bg-white rounded-sm shadow-sm overflow-hidden">
      <div className="w-full h-[192px]">
        <img
          className="w-full h-full inset-0 object-cover object-center"
          loading="lazy"
          src={auction.watch.main_img}
          alt=""
        />
      </div>
      <div className="w-full flex flex-col items-center justify-between p-4">
        <div className="w-full h-[28px] mb-1.5 flex items-center justify-between gap-2">
          <h3 className="text-[18px] font-bold">{auction.watch.title}</h3>
          <span
            className={`h-full flex-none flex items-center justify-center px-2 py-1 ${
              auction.verified
                ? "bg-[#DCFCE7] text-[#166534]"
                : "bg-[#fcdcdc] text-[#651616]"
            } rounded-sm font-medium tracking-wide`}>
            {auction.verified ? "Verified" : "Unverified"}
          </span>
        </div>
        <div className="w-full h-[148px] flex flex-col items-center justify-around">
          <div className="w-full h-[20px] flex justify-between">
            <span className="text-[#6B7280]">Current Bid</span>
            <span className="font-semibold">
              {formatCurrency(auction.current_bid)}
            </span>
          </div>
          <div className="w-full h-[20px] flex justify-between items-center">
            <span className="text-[#6B7280]">Time Left</span>
            <CountdownDisplay endsAt={auction.ends_at} />
          </div>
          <div className="w-full h-[20px] flex justify-between">
            <span className="text-[#6B7280]">Bids</span>
            <span className="font-semibold">{auction.number_of_bids}</span>
          </div>
          {auction.stream_status !== "scheduled" ? (
            <button
              className="w-[206px] h-[40px] mx-auto rounded-xs bg-[#C40D2E] text-white text-[16px] font-medium cursor-pointer"
              type="button"
              onClick={handleJoin}>
              Join Now
            </button>
          ) : (
            <button
              className="w-[206px] h-[40px] mx-auto rounded-xs bg-[#C40D2E] text-white text-[16px] font-medium opacity-60 cursor-not-allowed"
              type="button"
              disabled>
              Coming Soon
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auction_Card;
