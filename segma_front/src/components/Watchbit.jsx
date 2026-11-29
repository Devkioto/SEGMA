import { motion } from "framer-motion";
import { formatCurrency } from "../utils/cartUtils";
import { useNavigate } from "react-router-dom";
import { useAuctionTimer } from "../hooks/useAuctionTimer";
import { useSelector } from "react-redux";
import { showAuthGate } from "../utils/authGate";
import { useMediaQuery } from "../hooks/useMediaQuery";

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i = 1) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: "easeOut" },
  }),
};

function WatchbitCard({ item, index }) {
  const navigate = useNavigate();
  const authUser = useSelector((s) => s.user?.user);
  const time = useAuctionTimer({ endsAt: item.ends_at });

  const handleNavigate = () => {
    if (!authUser) {
      showAuthGate("Sign in to join live auctions and place bids.");
      return;
    }
    navigate(`/auctions/${item.id}`);
  };

  return (
    <motion.div
      className="cursor-pointer w-[190px] justify-self-center group p-4 transition-transform duration-300 ease-in-out hover:scale-104 shadow-md hover:shadow-lg"
      key={index}
      id="exclusive__watch__card"
      custom={index}
      variants={fadeInUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      onClick={handleNavigate}
    >
      <img
        src={item.watch.main_img}
        className="w-auto h-auto transition watch__img"
        alt={item.name}
        loading="lazy"
      />
      <br />
      <p className="text-lg font-semibold text-gray-600 text-center">
        {item.name}
      </p>
      <p className="pt-2 text-gray-600 text-lg text-center">
        <span>Current Bid : </span>
        <br />
        {formatCurrency(item.current_bid)}
      </p>
      <p className="pt-1 pb-1 text-gray-600 text-lg text-center">
        <span className="bold">Time Left :</span>{" "}
        {`${time.hours}h: ${time.minutes}m`}
      </p>
      <p className="w-full text-sm flex justify-center bg-[#C40D2E] text-white cursor-pointer p-2">
        Place a bid
      </p>
    </motion.div>
  );
}

// mobileLimit: max auctions shown on small screens (≤768px); omit to show all.
function Watchbit({ WatchList, title, subtitle, mobileLimit }) {
  const isSmallScreen = useMediaQuery("(max-width: 768px)");
  const displayedItems =
    mobileLimit && isSmallScreen ? WatchList.slice(0, mobileLimit) : WatchList;

  return (
    <motion.div id="Watch__exclusive" className="py-5 grid grid-cols-1 items-center sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 w-full">
      {(title || subtitle) && (
        <motion.div
          className="col-span-2 justify-self-center"
          id="text__exclusive__watch"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.5 }}
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
          }}
        >
          {subtitle && (
            <p className="text-[10px] lg:text-[20px] ml-10">{subtitle}</p>
          )}
          {title && (
            <h1 className="justify-self-center ml-10">
              <p className="text__title text-[20px] lg:text-[40px]">{title}</p>
              <p className="text-[10px] lg:text-[20px]">Timepieces</p>
            </h1>
          )}
        </motion.div>
      )}
      {displayedItems.map((item, index) => (
        <WatchbitCard key={item.id ?? index} item={item} index={index} />
      ))}
    </motion.div>
  );
}

export default Watchbit;
