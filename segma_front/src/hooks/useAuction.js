import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useEffect, useCallback } from "react";
import { fetchAuction, fetchAuctions, fetchTopAuctions, filterAuctions,resetFilters } from "../features/auction/auctionSlice";

export const useAuction = () => {
  const dispatch = useDispatch();

  const { auctions, auction ,topAuctions, loading, error, hasFetched } = useSelector(
    (state) => state.auction,
    shallowEqual
  );

  // Fetch once on mount
  useEffect(() => {
    if (!hasFetched) {
      dispatch(fetchAuctions());
      dispatch(fetchTopAuctions());
    }
  }, [dispatch, hasFetched]);

  // Fetch auction by id
  const fetchAuctionById = useCallback((id) => {
    dispatch(fetchAuction(id));
  }, [dispatch]);

  // Filter by brands
  const handleBrandChange = useCallback((brands) => {
    dispatch(filterAuctions({ brands }));
  }, [dispatch]);

  // Filter by price range
  const handlePriceChange = useCallback((range) => {
    dispatch(filterAuctions({ priceRange: range }));
  }, [dispatch]);

  // Filter by condition
  const handleConditionChange = useCallback((condition) => {
    dispatch(filterAuctions({ condition }));
  }, [dispatch]);

    // Reset Filters 
    const handleResetFilters = useCallback(() => {
      dispatch(resetFilters());
    }, [dispatch]);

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
    handleResetFilters
  };
};
