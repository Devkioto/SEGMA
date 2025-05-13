import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useCallback } from "react";
import {
  fetchWatch,
  fetchAllWatches,
  fetchExclusiveWatches,
  selectWatch,
  findWatchInStore,
  fetchNewWatches,
} from "../features/watch/watchSlice";
import { store } from "../app/store";

export const useWatch = () => {
  const dispatch = useDispatch();
  const { watch, watches, loading, error, hasFetched } = useSelector(
    (state) => state.watch,
    shallowEqual
  );

  // Combines local search with API fallback.
  const watchFetched = useCallback(
    async (id) => {
      const localWatch = findWatchInStore(store.getState(), id);
      console.log("Local watch found:", localWatch);
      if (localWatch) {
        dispatch(selectWatch(id));
      } else {
        dispatch(fetchWatch(id));
      }
    },
    [dispatch]
  );

  const allWatchesFetched = useCallback(
    () => dispatch(fetchAllWatches()),
    [dispatch]
  );
  const exclusiveWatchesFetched = useCallback(
    () => dispatch(fetchExclusiveWatches()),
    [dispatch]
  );
   const newWatchesFetched = useCallback(
    () => dispatch(fetchNewWatches()),
    [dispatch]
  );

  return {
    watch,
    watches,
    loading,
    error,
    hasFetched,
    watchFetched,
    allWatchesFetched,
    exclusiveWatchesFetched,
    newWatchesFetched
  };
};
