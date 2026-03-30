import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useEffect, useCallback } from "react";
import { fetchLastPosts, fetchMorePosts } from "../features/post/postSlice";

export const usePost = () => {
  const dispatch = useDispatch();

  const { posts, loading, error, hasFetched, hasMore, currentPage, isLoadingMore } = useSelector(
    (state) => state.post,
    shallowEqual
  );

  // Fetch items once on mount (only when empty)
  useEffect(() => {
    if (!hasFetched) {
      dispatch(fetchLastPosts());
    }
  }, [dispatch, hasFetched]);

  // Memoized refetch function
  const refetch = useCallback(() => {
    dispatch(fetchLastPosts());
  }, [dispatch]);

  // Load more posts for infinite scroll
  const loadMore = useCallback(() => {
    if (hasMore && !isLoadingMore) {
      dispatch(fetchMorePosts(currentPage + 1));
    }
  }, [dispatch, hasMore, currentPage, isLoadingMore]);

  return {
    posts,
    loading,
    error,
    refetch,
    hasMore,
    isLoadingMore,
    loadMore,
  };
};
