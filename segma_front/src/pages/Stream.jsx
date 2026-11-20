import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import PageMeta from "../components/PageMeta";
import Stream_Info from "../components/Stream_Info";
import { useParams } from "react-router-dom";
import { useAuction } from "../hooks/useAuction";
import { formatCurrency } from "../utils/cartUtils";
import { useAuctionTimer } from "../hooks/useAuctionTimer";
import { useMessage } from "../hooks/useMessage";
import MessageList from "../components/MessageList";
import AuctionBroadcast from "../components/AuctionBroadcast";
import Loading from "../components/Loading";
import AuctionStream from "../components/AuctionStream";

const Stream = () => {
  const id = useParams().id;
  const [message, setMessage] = useState("");
  const [bid, setBid] = useState("");
  const { auction, loading, fetchAuctionById, placeBid } = useAuction();
  const { messages, fetchedMessages, messageSent } = useMessage();
  const time = useAuctionTimer({ endsAt: auction?.ends_at });
  const isAuctionLive = auction?.stream_status === "live";
  const isAuctionScheduled = auction?.stream_status === "scheduled";
  const minimumNextBid = Number(
    (Number(auction?.current_bid) + Number(auction?.min_bid_increment ?? 1)).toFixed(2)
  );
  useEffect(() => {
    fetchAuctionById(id);
    fetchedMessages(id);
  }, [id, fetchAuctionById, fetchedMessages]);

  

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
    const bidAmount = parseFloat(bid);
    const placed = await placeBid(bidAmount, auction.id);
    if (placed) setBid("");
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
      <div className="flex flex-col items-center gap-8 p-8 relative top-10">
        <div className="w-full  flex flex-wrap rounded-lg overflow-hidden shadow-lg">
          <div className="w-full lg:w-2/3 ">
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
          <div className="w-full lg:w-1/3 bg-white p-6 flex flex-col  gap-2">
            <div className="w-full flex items-center justify-between">
              <h2 className="text-2xl font-bold ">
                live: {auction.watch.title || "Loading..."}
              </h2>
              <span
                className={`h-[28px] px-3 py-1 rounded-full ${
                  isAuctionLive
                    ? " bg-red-300 text-[#C40D2E] "
                    : " bg-[#cac9c944] text-[#4e4b4c] "
                } font-semibold flex items-center justify-center`}>
                {isAuctionLive ? "Live" : isAuctionScheduled ? "Scheduled" : "Ended"}
              </span>
            </div>
            <Stream_Info
              infoKey={"Current Bid"}
              infoValue={formatCurrency(auction.current_bid)}
            />
            <Stream_Info
              infoKey={"Minimum Bid Increase"}
              infoValue={formatCurrency(auction.min_bid_increment ?? 1)}
            />
            <Stream_Info
              infoKey={"Total Bids"}
              infoValue={auction.number_of_bids}
            />
            <Stream_Info
              infoKey={"Time Left"}
              infoValue={`${time.hours}:${time.minutes}`}
            />
            <div className="w-full  flex flex-col md:flex-row  items-center gap-1.5">
              {isAuctionLive ? (
                <>
                  <input
                    className="w-full grow h-[42px] ps-4 bg-white  text-md text-[#6B7280] rounded-sm border-[2px] border-[#D1D5DB] focus:outline-none focus:border-[#C40D2E]"
                    type="number"
                    min={minimumNextBid}
                    step="0.01"
                    value={bid}
                    onChange={(e) => setBid(e.target.value)}
                    placeholder={`Minimum bid ${formatCurrency(minimumNextBid)}`}
                  />
                  <button
                    className="w-full md:w-[120px] h-[42px] flex-none rounded-sm px-6 py-2 bg-[#C40D2E] text-[16px] text-white font-semibold cursor-pointer focus:outline-2 focus:outline-offset-2 focus:outline-[#C40D2E]"
                    type="button"
                    disabled={!bid || Number(bid) < minimumNextBid}
                    onClick={handleBid}>
                    Place Bid
                  </button>
                </>
              ) : (
                <span className="w-full text-center h-[42px] flex-none rounded-sm px-6 py-2 bg-[#C40D2E] text-[16px] text-white font-semibold  focus:outline-2 focus:outline-offset-2 focus:outline-[#C40D2E]">
                  {isAuctionScheduled ? "auction not started yet" : "auction ended"}
                </span>
              )}
            </div>
            <div className="w-full  flex flex-col md:flex-row  items-center gap-1.5">
              {auction.winner ? (
                <>
                  <img
                    className="w-[42px] h-[42px] rounded-full"
                    loading="lazy"
                    src={auction.winner.avatar}
                    alt={`${auction.winner.full_name} avatar`}
                  />
                  <span className="text-md text-[#6B7280]">
                    Winner: {auction.winner.full_name}
                  </span>
                </>
              ) : (
                <span className="text-md text-[#6B7280]">No winner yet</span>
              )}
            </div>
          </div>
        </div>
        <div className="w-full  mb-6 flex flex-col gap-3 ">
          <h3 className="text-[20px] font-semibold gap-2">live chat</h3>
          <MessageList messages={messages} />
          <form
            onSubmit={handleSendMessage}
            className="w-full h-[42px] flex items-center gap-1.5">
            <input
              className="grow h-full ps-4 bg-white shadow-xl text-md text-[#6B7280] rounded-sm border-[2px] border-[#D1D5DB] focus:outline-none focus:border-[#C40D2E]"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
            />
            <button
              className="w-[84px] h-full rounded-sm px-6 py-2 bg-[#C40D2E] text-[16px] text-white font-semibold cursor-pointer"
              type="submit">
              Send
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default Stream;
