
import { useDispatch, useSelector, shallowEqual } from "react-redux";

import { useCallback } from "react";
import { fetchMessages, pushMessage } from "../features/messages/messageSlice";
import { sendMessage } from "../services/messageApi";

export const useMessage = () => {
  const dispatch = useDispatch();

  // Destructure cart state in one selector for performance
  const { messages,loading, error} = useSelector(
    (state) => state.message,
    shallowEqual
  );

  const fetchedMessages = useCallback(
    (auctionId) => {
      dispatch(
        fetchMessages(auctionId)
      );
    },
    [dispatch]
  );

  const appendMessage = useCallback(
    (message) => {
      dispatch(pushMessage(message));
    },
    [dispatch]
  );

  const messageSent = useCallback(
   async (message , auction_id) => {
      try{
        const response = await sendMessage(auction_id, message);
      }catch (error) {
        console.error("Failed to send message:", error);
      }
    },
    []
  );

  return {
    messages,
    loading,
    error,
    fetchedMessages,
    appendMessage,
    messageSent
  };
};
