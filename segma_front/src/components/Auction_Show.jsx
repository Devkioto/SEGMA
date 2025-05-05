import React, { useEffect } from "react";
import { motion } from "framer-motion";

const Auction_Show = ({
  title,
  cBid,
  tRemainig,
  auctionImg,
  index,
  activeIndex,
}) => {
  const isActive = index === activeIndex;
  const direction = index > activeIndex ? 1 : -1;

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
    >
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
        transition={{ delay: isActive ? 0.3 : 0 }}
      >
        <h2 className="text-4xl font-bold">{title}</h2>
        <div className="flex gap-4">
          <div>
            <span className="text-[#D1D5DB]">Current bid</span>
            <p className="text-2xl font-bold">${cBid.toLocaleString()}</p>
          </div>
          <div>
            <span className="text-[#D1D5DB]">Time remaining</span>
            <p className="text-2xl font-bold">
              {tRemainig.heure}h {tRemainig.minute}m
            </p>
          </div>
        </div>
        <motion.button
          className="w-[151px] h-[48px] bg-[#C40D2E] rounded-sm text-base font-semibold"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Place Bid Now
        </motion.button>
      </motion.div>
    </motion.div>
  );
};

export default Auction_Show;
