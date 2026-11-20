import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useEffect, useCallback } from "react";
import {
  fetchAuction,
  fetchAuctions,
  fetchTopAuctions,
  filterAuctions,
  resetFilters,
  updateAuction,
} from "../features/auction/auctionSlice";
import { placeAmountBid } from "../services/auctionApi";
import useFeedback from "./useFeedback";
import { logger } from "../utils/loggingService";

export const useAuction = () => {
  const dispatch = useDispatch();
  const { triggerFeedback } = useFeedback();

  const { auctions, auction, allAuctions, topAuctions, loading, error, hasFetched } =
    useSelector((state) => state.auction, shallowEqual);

  // Fetch once on mount
  useEffect(() => {
    if (hasFetched) return; // If already fetched, skip fetching again
    dispatch(fetchAuctions());
    dispatch(fetchTopAuctions());
  }, [dispatch, hasFetched]);

  // Fetch auction by id
  const fetchAuctionById = useCallback(
    (id) => {
      dispatch(fetchAuction(id));
    },
    [dispatch]
  );

  const updateAuctionBid = useCallback(
    (updatedAuction) => {
      const currentAuction =
        auctions.find((item) => item.id === updatedAuction.auction_id) ??
        (auction?.id === updatedAuction.auction_id ? auction : null);
      if (!currentAuction) {
        logger.error("Auction not found for update", updatedAuction.auction_id);
        return;
      }

      dispatch(
        updateAuction({
          ...currentAuction,
          ...updatedAuction,
          id: updatedAuction.auction_id,
        })
      );
    },
    [auction, auctions, dispatch]
  );

  const setAuction = useCallback(
    (updatedAuction) => {
      logger.debug("Updating auction", updatedAuction);

      dispatch(updateAuction(updatedAuction));
    },
    [dispatch]
  );

  // Filter by brands
  const handleBrandChange = useCallback(
    (brands) => {
      dispatch(filterAuctions({ brands }));
    },
    [dispatch]
  );

  // Filter by price range
  const handlePriceChange = useCallback(
    (range) => {
      dispatch(filterAuctions({ priceRange: range }));
    },
    [dispatch]
  );

  // Filter by condition
  const handleConditionChange = useCallback(
    (condition) => {
      dispatch(filterAuctions({ condition }));
    },
    [dispatch]
  );

  // Reset Filters
  const handleResetFilters = useCallback(() => {
    dispatch(resetFilters());
  }, [dispatch]);

  const placeBid = useCallback(
    async (bidAmount, auctionId) => {
      try {
        const response = await placeAmountBid(auctionId, bidAmount);
        const updatedAuction = response.data?.data ?? response.data;
        if (!updatedAuction?.id) {
          throw new Error("The bid was accepted, but the updated auction was not returned.");
        }

        const currentAuction =
          auction?.id === updatedAuction.id
            ? auction
            : auctions.find((item) => item.id === updatedAuction.id);

        dispatch(updateAuction({ ...currentAuction, ...updatedAuction }));
        return true;
      } catch (error) {
        const message =
          error.response?.data?.message ||
          error.response?.data?.error ||
          error.message ||
          "Failed to place bid.";
        logger.error("Failed to place bid", message);
        triggerFeedback({ message, type: "error", duration: 2000 });
        return false;
      }
    },
    [auction, auctions, dispatch, triggerFeedback]
  );
  return {
    auctions,
    allAuctions,
    auction,
    loading,
    topAuctions,
    error,
    fetchAuctionById,
    handleBrandChange,
    handlePriceChange,
    handleConditionChange,
    handleResetFilters,
    updateAuctionBid,
    setAuction,
    placeBid,
  };
};
