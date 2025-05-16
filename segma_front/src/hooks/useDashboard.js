import { useDispatch, useSelector, shallowEqual } from "react-redux";

import { useEffect, useCallback } from "react";
import {
  clearFavorite,
  fetchFavoriteItems,
} from "../features/user/dashboardSlice";

export const useDashboard = () => {
  const dispatch = useDispatch();

  // Destructure cart state in one selector for performance
  const { myFavorite, loading, error, hasFetched, hasVerified } = useSelector(
    (state) => state.dashboard,
    shallowEqual
  );

  useEffect(() => {
    if (!hasFetched) {
      dispatch(fetchFavoriteItems());
    }
  }, [dispatch, hasFetched]);

  // ---------------------------------------------
  // verify items view useCart ...
  // ---------------------------------------------

  // Memoized action dispatchers
  const toggleItem = useCallback(
    (item) => {
      const existingItem = myFavorite.find(
        (favoriteItem) => favoriteItem.id === item.id
      );

      if (existingItem) {
        dispatch(removeFromFavorite(id));
      } else {
        dispatch(addToFavorite(item));
      }
    },
    [items, dispatch]
  );

  const removeItem = useCallback(
    (id) => dispatch(removeFromFavorite(id)),
    [dispatch]
  );
  const clearAll = useCallback(() => dispatch(clearFavorite()), [dispatch]);

  return {
    myFavorite,
    loading,
    error,
    toggleItem,
    removeItem,
    clearAll,
  };
};
