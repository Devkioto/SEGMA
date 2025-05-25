import { useEffect } from "react";
import echo from "../utils/echo";
import { useMessage } from "../hooks/useMessage";

const AuctionMessages = ({ auctionId }) => {
  const {appendMessage} = useMessage();
  useEffect(() => {
    const channelName = `auction.${auctionId}`;
    const channel = echo.channel(channelName);

    channel.listen("MessageSent", (e) => {
      console.log("New message:", e);
      appendMessage(e) 
      // Make sure your backend broadcasts `message` in `broadcastWith()`
    });

    return () => {
      echo.leave(channelName); // Correct method is `leave`, not `leaveChannel`
    };
  }, [auctionId]);

  return null; // or render UI if needed
};

export default AuctionMessages;
