import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useEffect, useCallback } from "react";
import { fetchAuctions, filterAuctions,resetFilters } from "../features/auction/auctionSlice";

export const useAuction = () => {
  const dispatch = useDispatch();

  const { auctions, loading, error, hasFetched } = useSelector(
    (state) => state.auction,
    shallowEqual
  );

  // Fetch once on mount
  useEffect(() => {
    if (!hasFetched) {
      dispatch(fetchAuctions());
    }
  }, [dispatch, hasFetched]);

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
    loading,
    error,
    handleBrandChange,
    handlePriceChange,
    handleConditionChange,
    handleResetFilters
  };
};
