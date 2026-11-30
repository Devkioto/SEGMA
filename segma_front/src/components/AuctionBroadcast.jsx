import { useEffect } from "react";
import echo from "../utils/echo";
import { useMessage } from "../hooks/useMessage";
import { useAuction } from "../hooks/useAuction";

const AuctionBroadcast = ({ auctionId }) => {
  const {appendMessage} = useMessage();
  const {updateAuctionBid,setAuction} = useAuction();
  useEffect(() => {
    const channelName = `auction.${auctionId}`;
    const channel = echo.channel(channelName);

    channel.listen("MessageSent", (e) => {
      console.log("New message:", e);
      appendMessage(e) 
      // Make sure your backend broadcasts `message` in `broadcastWith()`
    });

    channel.listen("BidPlaced", (e) => {
      console.log("New message:", e);
     updateAuctionBid(e);
    });

    channel.listen("LiveAuctionStarted", (e) => {
      console.log("New message:", e.message);
     setAuction(e.auction);
    });

    channel.listen("AuctionEnded", (e) => {
      if (e.auction) setAuction(e.auction);
    });

    // Admin changed the auction (e.g. extended the end time): refresh the countdown
    channel.listen("AuctionUpdated", (e) => {
      if (e.auction) setAuction(e.auction);
    });

    return () => {
      echo.leave(channelName); // Correct method is `leave`, not `leaveChannel`
    };
  }, [auctionId, appendMessage, setAuction, updateAuctionBid]);

  return null; // or render UI if needed
};

export default AuctionBroadcast;
