import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Layout from "../components/Layout";
import PageMeta from "../components/PageMeta";
import Stream_Info from "../components/Stream_Info";
import Stream_Message from "../components/Stream_Message";
import { Link, useParams } from "react-router-dom";
import { useAuction } from "../hooks/useAuction";
import { formatCurrency } from "../utils/cartUtils";
import { useAuctionTimer } from "../hooks/useAuctionTimer";
import { useMessage } from "../hooks/useMessage";
import AuctionBroadcast from "../components/AuctionBroadcast";
import Loading from "../components/Loading";
import AuctionStream from "../components/AuctionStream";
import { endAuction } from "../services/auctionApi";
import { useSelector } from "react-redux";

const Stream = () => {
  const id = useParams().id;
  const [message, setMessage] = useState("");
  const [bid, setBid] = useState("");
  const [bidding, setBidding] = useState(false);
  const [ending, setEnding] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevMsgCount = useRef(0);
  const msgEndRef = useRef(null);
  const chatInputRef = useRef(null);

  const authUser = useSelector((s) => s.user?.user);
  const isAdmin = authUser?.is_admin;
  const { auction, loading, fetchAuctionById, placeBid, setAuction } = useAuction();
  const { messages, fetchedMessages, messageSent } = useMessage();
  const time = useAuctionTimer({ endsAt: auction?.ends_at });
  const isAuctionLive = auction?.stream_status === "live";
  const isAuctionScheduled = auction?.stream_status === "scheduled";
  const currentBid = Number(auction?.current_bid ?? 0);
  const increment = Number(auction?.min_bid_increment ?? 1);
  const isHighestBidder =
    auction?.winner?.id === authUser?.id || auction?.winner_id === authUser?.id;

  // Who may bid: PRO + verified identity + a bidding limit set by SEGMA
  const biddingLimit = authUser?.bidding_limit != null ? Number(authUser.bidding_limit) : null;
  const bidBlock = !authUser
    ? "login"
    : !authUser.is_pro
      ? "pro"
      : !authUser.identity_verified
        ? authUser.identity_status === "pending" ? "identity_pending" : "identity"
        : !biddingLimit
          ? "limit"
          : null;
  // The biggest raise allowed now: the auction's max raise and what is left under the user's limit
  const auctionMaxRaise = Number(auction?.max_raise ?? increment * 20);
  const roomUnderLimit = biddingLimit != null ? Math.max(0, biddingLimit - currentBid) : auctionMaxRaise;
  const maxRaise = Math.max(0, Math.min(auctionMaxRaise, roomUnderLimit));
  const aboveLimit = biddingLimit != null && roomUnderLimit < increment;

  const raiseSuggestions = [
    { label: "Min", value: increment },
    { label: `+${formatCurrency(increment * 2)}`, value: increment * 2 },
    { label: `+${formatCurrency(increment * 5)}`, value: increment * 5 },
    { label: `+${formatCurrency(increment * 10)}`, value: increment * 10 },
  ].filter((s) => s.value <= maxRaise);

  useEffect(() => {
    setBid(String(increment));
  }, [increment]);

  useEffect(() => {
    fetchAuctionById(id);
    fetchedMessages(id);
  }, [id, fetchAuctionById, fetchedMessages]);

  // Unread badge: count messages that arrive while sidebar is closed
  useEffect(() => {
    if (messages.length > prevMsgCount.current) {
      if (!chatOpen) {
        setUnreadCount((c) => c + (messages.length - prevMsgCount.current));
      }
      prevMsgCount.current = messages.length;
    }
  }, [messages.length, chatOpen]);

  // Clear unread + focus input when chat opens
  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
      setTimeout(() => chatInputRef.current?.focus(), 150);
    }
  }, [chatOpen]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (chatOpen) {
      msgEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, chatOpen]);

  // Body scroll lock on mobile
  useEffect(() => {
    if (chatOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [chatOpen]);

  if (loading || !auction) {
    return (
      <Layout hideFooter>
        <div className="flex items-center justify-center h-screen">
          <Loading />
        </div>
      </Layout>
    );
  }

  const handleBid = async () => {
    const raise = parseFloat(bid);
    if (!raise || raise < increment || raise > maxRaise || bidding) return;
    const totalBid = Number((currentBid + raise).toFixed(2));
    setBidding(true);
    const placed = await placeBid(totalBid, auction.id);
    setBidding(false);
    if (placed) setBid(String(increment));
  };

  const handleEndAuction = async () => {
    setEnding(true);
    try {
      const res = await endAuction(auction.id);
      const updated = res.data?.data ?? res.data;
      if (updated) setAuction(updated);
    } catch {
      // broadcast will update state anyway
    }
    setEnding(false);
    setShowEndConfirm(false);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const messageContent = message.trim();
    if (!messageContent) return;
    const sentMessage = await messageSent(messageContent, auction.id);
    if (sentMessage) setMessage("");
  };

  return (
    <Layout hideFooter>
      <PageMeta
        title={auction?.watch?.title ? `Live — ${auction.watch.title}` : "Live Auction"}
        description="Watch live and place your bid on this exclusive timepiece."
        image={auction?.watch?.main_img}
      />
      <AuctionBroadcast auctionId={auction.id} />

      <div className="flex flex-col items-center pt-14 pb-8 px-4 md:px-8">
        <div className="w-full flex flex-wrap rounded-xl overflow-hidden shadow-lg">
          {/* Video */}
          <div className="w-full lg:w-2/3">
            {isAuctionLive && auction.stream_url ? (
              <AuctionStream streamUrl={auction.stream_url} />
            ) : (
              <div className="relative aspect-video w-full bg-black">
                <img
                  src={auction.watch.main_img}
                  alt={auction.watch.title || "Watch"}
                  className="h-full w-full object-contain opacity-70"
                  loading="lazy"
                />
                <div className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-white">
                  {isAuctionScheduled ? "Auction has not started yet" : "Auction has ended"}
                </div>
              </div>
            )}
          </div>

          {/* Bid panel */}
          <div className="w-full lg:w-1/3 bg-white flex flex-col gap-3 border-t-4 border-t-[#C40D2E] lg:border-t-0 lg:border-l-4 lg:border-l-[#C40D2E]">
            {/* Panel header */}
            <div className="px-6 pt-5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  {isAuctionLive && (
                    <span className="w-2 h-2 rounded-full bg-[#C40D2E] animate-pulse flex-shrink-0" />
                  )}
                  <span className={`text-[11px] font-bold uppercase tracking-widest ${isAuctionLive ? "text-[#C40D2E]" : "text-gray-400"}`}>
                    {isAuctionLive ? "Live Now" : isAuctionScheduled ? "Scheduled" : "Ended"}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-gray-900 leading-tight truncate">
                  {auction.watch.title || "Loading..."}
                </h2>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-px bg-gray-100 border-y border-gray-100">
              {/* Current Bid */}
              <div className="bg-white py-3 px-6">
                <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium mb-0.5">Current Bid</p>
                <p className="text-2xl font-bold text-[#C40D2E] tabular-nums leading-none">
                  {formatCurrency(auction.current_bid)}
                </p>
              </div>
              {/* Min Increase */}
              <div className="bg-white py-3 px-6">
                <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium mb-0.5">Min Raise</p>
                <p className="text-xl font-bold text-gray-800 tabular-nums leading-none">
                  {formatCurrency(auction.min_bid_increment ?? 1)}
                </p>
              </div>
              {/* Total Bids */}
              <div className="bg-white py-3 px-6">
                <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium mb-0.5">Total Bids</p>
                <p className="text-xl font-bold text-gray-800 tabular-nums leading-none">
                  {auction.number_of_bids}
                </p>
              </div>
              {/* Time Left */}
              {(() => {
                const totalMinutes = parseInt(time.hours) * 60 + parseInt(time.minutes);
                const isUrgent = isAuctionLive && totalMinutes < 5;
                return (
                  <div className="bg-white py-3 px-6">
                    <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium mb-0.5">Time Left</p>
                    <p className={`text-xl font-bold tabular-nums leading-none ${isUrgent ? "text-[#C40D2E] animate-pulse" : "text-gray-800"}`}>
                      {time.hours}:{time.minutes}
                      {isUrgent && <span className="text-sm font-semibold ml-1">:{time.seconds}</span>}
                    </p>
                  </div>
                );
              })()}
            </div>

            <div className="px-6 flex flex-col gap-2">

            {isAuctionLive ? (
              <div className="w-full flex flex-col gap-2">
                {bidBlock ? (
                  <div className="w-full rounded-md bg-[#f5f5f5] border border-gray-200 px-4 py-3 text-center">
                    {bidBlock === "login" || bidBlock === "pro" ? (
                      <>
                        <p className="text-sm font-semibold text-gray-800">
                          <span className="text-yellow-500 font-bold mr-1">PRO</span>members only
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {bidBlock === "login"
                            ? "Sign in with a PRO account to place bids."
                            : "Bidding is for PRO members. Contact SEGMA to get a PRO membership."}
                        </p>
                      </>
                    ) : bidBlock === "identity" ? (
                      <>
                        <p className="text-sm font-semibold text-gray-800">Verify your identity to bid</p>
                        <p className="text-xs text-gray-500 mt-0.5">Send your ID card or passport. It only takes a few minutes.</p>
                        <Link
                          to="/verification"
                          className="mt-2 inline-block rounded-md bg-[#C40D2E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700">
                          Verify my identity
                        </Link>
                      </>
                    ) : bidBlock === "identity_pending" ? (
                      <>
                        <p className="text-sm font-semibold text-gray-800">Identity under review</p>
                        <p className="text-xs text-gray-500 mt-0.5">You can bid as soon as SEGMA has checked your documents.</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-gray-800">Bidding limit not set yet</p>
                        <p className="text-xs text-gray-500 mt-0.5">SEGMA will set your limit shortly. Contact us if you are waiting.</p>
                      </>
                    )}
                  </div>
                ) : aboveLimit && !isHighestBidder ? (
                  <div className="w-full rounded-md bg-[#f5f5f5] border border-gray-200 px-4 py-3 text-center">
                    <p className="text-sm font-semibold text-gray-800">Above your bidding limit</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Your limit is {formatCurrency(biddingLimit)}. Contact SEGMA to raise it.
                    </p>
                  </div>
                ) : isHighestBidder ? (
                  <div className="w-full rounded-md bg-green-50 border border-green-200 px-4 py-3 text-center">
                    <p className="text-sm font-semibold text-green-700">You're the highest bidder</p>
                    <p className="text-xs text-green-600 mt-0.5">
                      Wait for another bid before raising again
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {raiseSuggestions.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => setBid(String(s.value))}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                            Number(bid) === s.value
                              ? "bg-[#C40D2E] text-white border-[#C40D2E]"
                              : "bg-white text-gray-600 border-gray-200 hover:border-[#C40D2E] hover:text-[#C40D2E]"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="relative grow">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">
                          +$
                        </span>
                        <input
                          className="w-full h-[42px] pl-9 pr-3 bg-white text-md text-gray-800 rounded-md border-2 border-gray-200 focus:outline-none focus:border-[#C40D2E] transition-colors tabular-nums"
                          type="number"
                          min={increment}
                          max={maxRaise}
                          step="0.01"
                          value={bid}
                          onChange={(e) => setBid(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleBid()}
                        />
                      </div>
                      <button
                        className="h-[42px] flex-none rounded-md px-5 py-2 bg-[#C40D2E] text-[15px] text-white font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-opacity flex items-center gap-2"
                        type="button"
                        disabled={!bid || Number(bid) < increment || Number(bid) > maxRaise || bidding}
                        onClick={handleBid}
                      >
                        {bidding ? (
                          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        ) : (
                          "Place Bid"
                        )}
                      </button>
                    </div>
                    <p className={`text-[11px] ${Number(bid) > maxRaise ? "text-[#C40D2E]" : "text-gray-400"}`}>
                      {Number(bid) > maxRaise
                        ? `The most you can raise right now is ${formatCurrency(maxRaise)}.`
                        : <>Raise by {formatCurrency(Number(bid) || 0)} → New bid: {formatCurrency(currentBid + (Number(bid) || 0))}</>}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      Your limit: {formatCurrency(biddingLimit)} · Bids are binding: if you win, you must pay.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <span className="w-full text-center h-[42px] flex-none rounded-sm px-6 py-2 bg-[#C40D2E] text-[16px] text-white font-semibold">
                {isAuctionScheduled ? "Auction not started yet" : "Auction ended"}
              </span>
            )}

            <div className="w-full flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3">
              {auction.winner ? (
                <>
                  <img
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-[#C40D2E]/20"
                    loading="lazy"
                    src={auction.winner.avatar || auction.winner.profile_img_url}
                    alt={(auction.winner.display_name ?? auction.winner.full_name)}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-gray-400 uppercase tracking-wider font-semibold leading-none mb-0.5">
                      Highest Bidder
                    </p>
                    <p className="text-sm font-bold text-gray-800 truncate">
                      {(auction.winner.display_name ?? auction.winner.full_name)}
                    </p>
                  </div>
                  <span className="ml-auto text-sm font-bold text-[#C40D2E] tabular-nums">
                    {formatCurrency(auction.current_bid)}
                  </span>
                </>
              ) : (
                <p className="text-sm text-gray-400 w-full text-center">No bids yet</p>
              )}
            </div>

            {/* Admin: End Auction */}
            {isAdmin && isAuctionLive && (
              <div className="w-full pt-2 border-t border-gray-100">
                {!showEndConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowEndConfirm(true)}
                    className="w-full h-[40px] rounded-md border-2 border-red-200 text-[#C40D2E] text-sm font-semibold hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    End Auction
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-gray-600 text-center">
                      End this auction now? This cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEndConfirm(false)}
                        className="flex-1 h-[38px] rounded-md border border-gray-200 text-sm text-gray-600 font-medium hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleEndAuction}
                        disabled={ending}
                        className="flex-1 h-[38px] rounded-md bg-[#C40D2E] text-sm text-white font-semibold disabled:opacity-50 transition-opacity cursor-pointer flex items-center justify-center gap-2"
                      >
                        {ending ? (
                          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        ) : (
                          "Confirm End"
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* bottom padding */}
            <div className="pb-2" />
          </div>{/* end px-6 wrapper */}
        </div>{/* end bid panel */}
        </div>{/* end flex-wrap card */}
      </div>{/* end page wrapper */}

      {/* Floating chat button */}
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#C40D2E] text-white shadow-xl flex items-center justify-center hover:bg-red-700 transition-colors active:scale-95"
        aria-label="Open live chat"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="w-6 h-6"
        >
          <path
            fillRule="evenodd"
            d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223 5.368 5.368 0 003.896-1.081z"
            clipRule="evenodd"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-white text-[#C40D2E] text-[11px] font-bold flex items-center justify-center shadow">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Chat sidebar */}
      <AnimatePresence>
        {chatOpen && (
          <>
            {/* Backdrop (mobile / tablet) */}
            <motion.div
              key="chat-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setChatOpen(false)}
              className="fixed inset-0 bg-black/40 z-40"
            />

            {/* Panel */}
            <motion.aside
              key="chat-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed top-0 right-0 h-full w-full max-w-[360px] bg-white z-50 flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 h-16 border-b border-gray-100 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  {isAuctionLive && (
                    <span className="w-2 h-2 rounded-full bg-[#C40D2E] animate-pulse flex-shrink-0" />
                  )}
                  <span className="text-base font-bold text-gray-900">Live Chat</span>
                  {messages.length > 0 && (
                    <span className="text-xs text-gray-400 font-medium">
                      {messages.length} messages
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                  aria-label="Close chat"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                    <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                  </svg>
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
                {messages.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-16">
                    <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-gray-400">
                        <path fillRule="evenodd" d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223 5.368 5.368 0 003.896-1.081z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-gray-500">No messages yet</p>
                    <p className="text-xs text-gray-400 mt-1">Be the first to say something!</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div key={msg.id} className="flex items-start gap-2.5">
                      <img
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-gray-100"
                        src={msg.user?.avatar}
                        loading="lazy"
                        alt={msg.user?.full_name}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-gray-700 leading-none mb-1">
                          {msg.user?.full_name}
                        </p>
                        <div className="bg-[#f5f5f5] rounded-2xl rounded-tl-sm px-3 py-2">
                          <p className="text-sm text-gray-700 break-words">{msg.content}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={msgEndRef} />
              </div>

              {/* Input */}
              <div className="flex-shrink-0 px-4 py-4 border-t border-gray-100 bg-white">
                {authUser?.is_pro ? (
                  <form onSubmit={handleSendMessage} className="flex gap-2 items-center">
                    <input
                      ref={chatInputRef}
                      className="flex-1 h-10 px-4 bg-[#f5f5f5] text-sm text-gray-800 rounded-full border border-transparent focus:outline-none focus:border-[#C40D2E] transition-colors placeholder:text-gray-400"
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Say something…"
                    />
                    <button
                      type="submit"
                      disabled={!message.trim()}
                      className="w-10 h-10 rounded-full bg-[#C40D2E] flex items-center justify-center text-white disabled:opacity-40 hover:bg-red-700 transition-colors cursor-pointer flex-shrink-0"
                      aria-label="Send message"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A1.5 1.5 0 005.135 9.25h6.115a.75.75 0 010 1.5H5.135a1.5 1.5 0 00-1.442 1.086l-1.414 4.926a.75.75 0 00.826.95 28.896 28.896 0 0015.293-7.154.75.75 0 000-1.115A28.897 28.897 0 003.105 2.289z" />
                      </svg>
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 py-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-yellow-500 uppercase tracking-wide">PRO</span>
                      <span className="text-xs text-gray-500">members only</span>
                    </div>
                    <p className="text-[11px] text-gray-400 text-center">
                      {!authUser
                        ? "Sign in with a PRO account to chat."
                        : "Contact SEGMA to get a PRO membership and join the live chat."}
                    </p>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default Stream;
