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

  const { auctions, auction, topAuctions, loading, error, hasFetched } =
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
      const Auction = auctions.find((a) => a.id === updatedAuction.auction_id);
      if (!Auction) {
        logger.error("Auction not found for update", updatedAuction.auction_id);
        return;
      }
      const upAuction = {
        ...Auction,
        current_bid: updatedAuction.current_bid,
        number_of_bids: updatedAuction.number_of_bids,
        winner: updatedAuction.winner,
      };

      dispatch(updateAuction(upAuction));
    },
    [dispatch]
  );

  const setAuction = useCallback(
    (updatedAuction) => {
      logger.debug("Updating auction", updatedAuction);

      dispatch(updateAuction(updatedAuction));
    },
    [dispatch, auctions]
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

  const placeBid = useCallback(async (bidAmount, auctionId) => {
    try {
      await placeAmountBid(auctionId, bidAmount);
    } catch (error) {
      logger.error("Failed to place bid", error.message);
      triggerFeedback(error.response?.data, "error", 2000);
    }
  }, []);
  return {
    auctions,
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
