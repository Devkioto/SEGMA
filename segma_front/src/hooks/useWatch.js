import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useCallback } from "react";
import { fetchWatch, fetchAllWatches, fetchExclusiveWatches } from "../features/watch/watchSlice";

export const useWatch = () => {
  const dispatch = useDispatch();
  const { watch, watches, loading, error, hasFetched } = useSelector(
    (state) => state.watch,
    shallowEqual
  );

  const watchFetched = useCallback((id) => dispatch(fetchWatch(id)), [dispatch]);
  const allWatchesFetched = useCallback(() => dispatch(fetchAllWatches()), [dispatch]);
  const exclusiveWatchesFetched = useCallback(() => dispatch(fetchExclusiveWatches('type=exclusive')), [dispatch]);

  return {
    watch,
    watches,
    loading,
    error,
    hasFetched,
    watchFetched,
    allWatchesFetched,
    exclusiveWatchesFetched,
};
};