import { formatCurrency } from "../utils/cartUtils";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { showAuthGate } from "../utils/authGate";
import { useNow, formatDuration, getAuctionState } from "../utils/auctionStatus";

const BADGES = {
  live: "bg-[#C40D2E] text-white",
  upcoming: "bg-amber-100 text-amber-800",
  ended: "bg-gray-200 text-gray-600",
};

const Auction_Card = ({ auction }) => {
  const navigate = useNavigate();
  const authUser = useSelector((s) => s.user?.user);
  const now = useNow(1000); // seconds tick for the countdown
  const { state, msLeft, msUntilStart } = getAuctionState(auction, now);
  const urgent = state === "live" && msLeft !== null && msLeft < 60 * 60 * 1000;
  const watch = auction.watch ?? {};

  const handleOpen = () => {
    if (!authUser) {
      showAuthGate("Sign in to join live auctions and place bids.");
      return;
    }
    navigate(`/auctions/${auction.id}`);
  };

  return (
    <article className="group flex h-full w-full flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md">
      {/* Image: the whole watch, never cropped */}
      <div className="relative aspect-square w-full bg-[#f5f5f5]">
        <img
          className={`h-full w-full object-contain p-6 transition-transform duration-300 group-hover:scale-105 ${
            state === "ended" ? "opacity-70 grayscale-[30%]" : ""
          }`}
          loading="lazy"
          src={watch.main_img}
          alt={watch.title ?? "Auctioned watch"}
        />
        <span
          className={`absolute left-3 top-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${BADGES[state]}`}>
          {state === "live" && <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />}
          {state === "live" ? "Live" : state === "upcoming" ? "Upcoming" : "Ended"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {watch.brand && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C40D2E]">{watch.brand}</p>
        )}
        <h3 className="mt-0.5 truncate text-lg font-bold text-gray-900" title={watch.title}>
          {watch.title ?? `Auction #${auction.id}`}
        </h3>

        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">{state === "ended" ? "Final bid" : "Current bid"}</dt>
            <dd className="font-semibold text-gray-900">{formatCurrency(auction.current_bid)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Bids</dt>
            <dd className="font-semibold text-gray-900">{auction.number_of_bids ?? 0}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">
              {state === "live" ? "Time left" : state === "upcoming" ? "Starts in" : "Status"}
            </dt>
            <dd className={`font-semibold tabular-nums ${urgent ? "text-[#C40D2E]" : "text-gray-900"}`}>
              {state === "ended"
                ? "Auction ended"
                : state === "live"
                  ? msLeft !== null ? formatDuration(msLeft, true) : "Live now"
                  : msUntilStart ? formatDuration(msUntilStart) : "Soon"}
            </dd>
          </div>
        </dl>

        <div className="mt-auto pt-4">
          {state === "upcoming" ? (
            <button
              type="button"
              disabled
              className="h-10 w-full cursor-not-allowed rounded-md bg-gray-100 text-sm font-semibold text-gray-500">
              Coming soon
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpen}
              className={`h-10 w-full rounded-md text-sm font-semibold transition-colors ${
                state === "live"
                  ? "bg-[#C40D2E] text-white hover:bg-[#a30e0e]"
                  : "border border-gray-300 text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E]"
              }`}>
              {state === "live" ? "Join & place a bid" : "View results"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default Auction_Card;
