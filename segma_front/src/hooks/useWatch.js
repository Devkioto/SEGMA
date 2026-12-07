import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useCallback } from "react";
import {
  fetchWatch,
  fetchWatches,
  selectWatch,
  findWatchInStore,
} from "../features/watch/watchSlice";
import { store } from "../app/store";
import { logger } from "../utils/loggingService";

export const useWatch = () => {
  const dispatch = useDispatch();
  const { watch, watches, loading, error, hasFetched } = useSelector(
    (state) => state.watch,
    shallowEqual
  );

  const watchFetched = useCallback(
    async (id) => {
      const watchId = Number(id);
      const localWatch = findWatchInStore(store.getState(), watchId);
      logger.debug("Local watch found:", localWatch);
      // List copies (catalogue, homepage) don't include straps; the watch page
      // needs the full watch, so only reuse a copy that already has them.
      // Show the list copy right away (no loader), then fetch the full watch in the background.
      if (localWatch) dispatch(selectWatch(watchId));
      if (!localWatch || !Array.isArray(localWatch.straps)) {
        dispatch(fetchWatch(id));
      }
    },
    [dispatch]
  );

  const allWatchesFetched = useCallback(
    () => dispatch(fetchWatches({ type: "all" })),
    [dispatch]
  );
  const exclusiveWatchesFetched = useCallback(
    () => dispatch(fetchWatches({ type: "exclusive" })),
    [dispatch]
  );
   const newWatchesFetched = useCallback(
    () => dispatch(fetchWatches({ type: "new" })),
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
