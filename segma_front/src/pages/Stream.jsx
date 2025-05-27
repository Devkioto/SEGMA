import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import Stream_Info from "../components/Stream_Info";
import { useParams } from "react-router-dom";
import { useAuction } from "../hooks/useAuction";
import { formatCurrency } from "../utils/cartUtils";
import { useAuctionTimer } from "../hooks/useAuctionTimer";
import { useMessage } from "../hooks/useMessage";
import MessageList from "../components/MessageList";
import AuctionBroadcast from "../components/AuctionBroadcast";
import Loading from "../components/Loading";

const Stream = () => {
  const id = useParams().id;
  const [message, setMessage] = useState("");
  const [bid, setBid] = useState("");
  const { auction, loading, fetchAuctionById, placeBid } = useAuction();
  const { messages, fetchedMessages, messageSent } = useMessage();
  const time = useAuctionTimer({ endsAt: auction?.ends_at });
  useEffect(() => {
    fetchAuctionById(id);
    fetchedMessages(id);
  }, [id, fetchAuctionById]);

  if (loading || !auction) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-screen">
          <Loading />
        </div>
      </Layout>
    );
  }
  const handleBid = () => {
    const bidAmount = parseFloat(bid);
    placeBid(bidAmount, auction.id);
    setBid(""); // Clear the input field after placing the bid
  };
  const handleSendMessage = (e) => {
    e.preventDefault();
    const messageContent = message.trim();
    messageSent(messageContent, auction.id);
    setMessage(""); // Clear the input field after sending the message
  };

  return (
    <Layout>
      <AuctionBroadcast auctionId={auction.id} />
      <div className="flex flex-col items-center gap-8 p-8 relative top-10">
        <div className="w-full  flex flex-wrap rounded-lg overflow-hidden shadow-lg">
          <div className="w-full lg:w-2/3 ">
            {auction.stream_url ? (
              <iframe
                className="aspect-video  w-full h-full"
                src={auction.stream_url}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen></iframe>
            ) : (
              <img
                src={auction.watch.main_img}
                alt="Watch"
                className="w-full h-full object-contain aspect-video"
                loading="lazy"
              />
            )}
          </div>
          <div className="w-full lg:w-1/3 bg-white p-6 flex flex-col  gap-2">
            <div className="w-full flex items-center justify-between">
              <h2 className="text-2xl font-bold ">
                live: {auction.watch.title || "Loading..."}
              </h2>
              <span
                className={`h-[28px] px-3 py-1 rounded-full ${
                  auction.stream_status === "live"
                    ? " bg-red-300 text-[#C40D2E] "
                    : " bg-[#cac9c944] text-[#4e4b4c] "
                } font-semibold flex items-center justify-center`}>
                {auction.stream_status === "live" ? "Live" : "ended"}
              </span>
            </div>
            <Stream_Info
              infoKey={"Current Bid"}
              infoValue={formatCurrency(auction.current_bid)}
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
              {auction.stream_status === "live" ? (
                <>
                  <input
                    className="w-full grow h-[42px] ps-4 bg-white  text-md text-[#6B7280] rounded-sm border-[2px] border-[#D1D5DB] focus:outline-none focus:border-[#C40D2E]"
                    type="text"
                    pattern="^\d+(\.\d{1,2})?$"
                    value={bid}
                    onChange={(e) => setBid(e.target.value)}
                    placeholder="Enter bid amount"
                  />
                  <button
                    className="w-full md:w-[120px] h-[42px] flex-none rounded-sm px-6 py-2 bg-[#C40D2E] text-[16px] text-white font-semibold cursor-pointer focus:outline-2 focus:outline-offset-2 focus:outline-[#C40D2E]"
                    type="button"
                    onClick={handleBid}>
                    Place Bid
                  </button>
                </>
              ) : (
                <span className="w-full text-center h-[42px] flex-none rounded-sm px-6 py-2 bg-[#C40D2E] text-[16px] text-white font-semibold  focus:outline-2 focus:outline-offset-2 focus:outline-[#C40D2E]">
                  auction ended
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
