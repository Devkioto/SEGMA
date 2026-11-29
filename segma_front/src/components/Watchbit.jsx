import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { formatCurrency } from "../utils/cartUtils";
import { useNavigate } from "react-router-dom";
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

/** Current time, refreshed every `intervalMs` (enough for minute-level countdowns). */
function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** "2d 05h 12m", "05h 12m" or "12m" */
function formatDuration(ms) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m`;
  if (hours > 0) return `${pad(hours)}h ${pad(minutes)}m`;
  return `${minutes}m`;
}

/** live | upcoming | ended, from the auction's dates and stream status */
function auctionState(item, now) {
  const endsAt = item.ends_at ? new Date(item.ends_at).getTime() : null;
  const startAt = item.start_at ? new Date(item.start_at).getTime() : null;
  if (item.stream_status === "ended" || (endsAt !== null && endsAt <= now)) {
    return { state: "ended" };
  }
  if (startAt !== null && startAt > now) {
    return { state: "upcoming", label: `Starts in ${formatDuration(startAt - now)}` };
  }
  return {
    state: "live",
    label: endsAt !== null ? `Time left ${formatDuration(endsAt - now)}` : "Live now",
  };
}

function WatchbitCard({ item, index, now }) {
  const navigate = useNavigate();
  const authUser = useSelector((s) => s.user?.user);
  const { state, label } = auctionState(item, now);
  const title = item.watch?.title ?? "Auction";

  const handleNavigate = () => {
    if (!authUser) {
      showAuthGate("Sign in to join live auctions and place bids.");
      return;
    }
    navigate(`/auctions/${item.id}`);
  };

  return (
    <motion.div
      className="cursor-pointer w-[190px] justify-self-center group p-4 bg-white transition-transform duration-300 ease-in-out hover:scale-104 shadow-md hover:shadow-lg"
      id="exclusive__watch__card"
      custom={index}
      variants={fadeInUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      onClick={handleNavigate}
    >
      <div className="relative">
        <img
          src={item.watch?.main_img}
          // object-contain: the box can be capped narrower than it is tall by the
          // card width; keep the photo's real proportions instead of stretching it
          className={`w-auto h-auto max-w-full mx-auto object-contain transition watch__img ${state === "ended" ? "opacity-60 grayscale-[40%]" : ""}`}
          alt={title}
          loading="lazy"
        />
        {state === "live" && (
          <span className="absolute top-0 left-0 flex items-center gap-1 rounded-full bg-[#C40D2E] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        )}
      </div>

      {/* Card text (divs, not <p>: Home.css restyles "#exclusive__watch__card > p") */}
      <div className="mt-3 space-y-1 text-center">
        <div className="text-sm font-semibold text-gray-700 truncate" title={title}>
          {title}
        </div>
        <div className="text-[11px] uppercase tracking-[0.15em] text-gray-400">
          {state === "ended" ? "Final bid" : "Current bid"}
        </div>
        <div className="text-base font-semibold text-gray-800">
          {formatCurrency(item.current_bid)}
        </div>
        <div className={`text-xs ${state === "live" ? "text-[#C40D2E] font-medium" : "text-gray-500"}`}>
          {state === "ended" ? "Auction ended" : label}
        </div>
      </div>

      <div
        className={`mt-3 w-full py-2 text-center text-xs font-semibold uppercase tracking-[0.15em] transition-colors ${
          state === "ended"
            ? "bg-gray-200 text-gray-600 group-hover:bg-gray-300"
            : "bg-[#C40D2E] text-white group-hover:bg-[#a30e0e]"
        }`}
      >
        {state === "live" ? "Place a bid" : state === "upcoming" ? "View auction" : "View results"}
      </div>
    </motion.div>
  );
}

// mobileLimit: max auctions shown on small screens (≤768px); omit to show all.
// titleSuffix: second line of the big heading ("Exclusive" / "Auctions").
function Watchbit({ WatchList, title, subtitle, mobileLimit, titleSuffix = "Timepieces" }) {
  const isSmallScreen = useMediaQuery("(max-width: 768px)");
  const now = useNow();
  const displayedItems =
    mobileLimit && isSmallScreen ? WatchList.slice(0, mobileLimit) : WatchList;

  return (
    <motion.div id="Watch__exclusive" className="py-5 grid grid-cols-1 items-center sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 w-full">
      {(title || subtitle) && (
        // Same heading structure as the Exclusive / New Arrivals panels (Watch.jsx)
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
          {subtitle && <p className="text-[20px] md:ml-10">{subtitle}</p>}
          {title && (
            <h1 className="justify-self-center md:ml-10">
              <p className="text__title">{title}</p>
              <p>{titleSuffix}</p>
            </h1>
          )}
        </motion.div>
      )}
      {displayedItems.map((item, index) => (
        <WatchbitCard key={item.id ?? index} item={item} index={index} now={now} />
      ))}
    </motion.div>
  );
}

export default Watchbit;
