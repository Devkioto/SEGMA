import React from "react";
import { formatCurrency } from "../utils/cartUtils";
import { Link } from "react-router-dom";
import { useAuctionTimer } from "../hooks/useAuctionTimer";

const Auction_Card = ({
  id,
  imgAuction,
  titleAuction,
  CBid,
  endsAt,
  NBids,
  Verified = false,
}) => {
  const Time = useAuctionTimer({ endsAt });
  return (
    <div className="h-[432px] w-full md:w-[300px]  flex flex-col justify-between bg-white rounded-sm shadow-sm overflow-hidden">
      <div className="w-full h-[192px]">
        <img
          className=" w-full h-full inset-0 object-cover object-center"
          loading="lazy"
          src={imgAuction}
          alt=""
        />
      </div>
      <div className="w-full  flex flex-col items-center justify-between p-4 ">
        <div className="w-full h-[28px] mb-1.5 flex items-center justify-between gap-2">
          <h3 className="text-[18px] font-bold">{titleAuction}</h3>
          <span
            className={` h-full flex-none flex items-center justify-center px-2 py-1 ${
              Verified
                ? "bg-[#DCFCE7]  text-[#166534]"
                : "bg-[#fcdcdc]  text-[#651616]"
            } rounded-sm  font-medium tracking-wide`}>
            {Verified ? "Verified" : "Unverified"}
          </span>
        </div>
        <div className="w-full h-[148px] flex flex-col items-center justify-around">
          <div className="w-full h-[20px] flex justify-between ">
            <span className="text-[#6B7280]">Current Bid</span>
            <span className="font-semibold ">{formatCurrency(CBid)}</span>
          </div>
          <div className="w-full h-[20px] flex justify-between ">
            <span className="text-[#6B7280]">Time Left</span>
            <span className="font-semibold ">{`${Time.hours}h ${Time.minutes}m`}</span>
          </div>
          <div className="w-full h-[20px] flex justify-between ">
            <span className="text-[#6B7280]">Bids</span>
            <span className="font-semibold ">{NBids}</span>
          </div>
          <Link to={`/auctions/${id}`}>
            <button
              className="w-[206px] h-[40px] mx-auto rounded-xs bg-[#C40D2E] text-white text-[16px] font-meduim cursor-pointer"
              type="button">
              Join Now
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Auction_Card;
