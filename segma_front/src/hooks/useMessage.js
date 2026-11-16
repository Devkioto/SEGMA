
import { useDispatch, useSelector, shallowEqual } from "react-redux";

import { useCallback } from "react";
import { fetchMessages, pushMessage } from "../features/messages/messageSlice";
import { sendMessage } from "../services/messageApi";
import { logger } from "../utils/loggingService";
import useFeedback from "./useFeedback";

export const useMessage = () => {
  const dispatch = useDispatch();
  const { triggerFeedback } = useFeedback();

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

  const messageSent = useCallback(async (message, auctionId) => {
    try {
      const response = await sendMessage(auctionId, message);
      const sentMessage = response.data?.data ?? response.data;
      if (!sentMessage?.id || !sentMessage?.user) {
        throw new Error("The message was sent, but its details were not returned.");
      }

      dispatch(pushMessage(sentMessage));
      return sentMessage;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to send message.";
      logger.error("Failed to send message", errorMessage);
      triggerFeedback({ message: errorMessage, type: "error" });
      return null;
    }
  }, [dispatch, triggerFeedback]);

  return {
    messages,
    loading,
    error,
    fetchedMessages,
    appendMessage,
    messageSent
  };
};
