import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useEffect, useCallback } from "react";
import { fetchLastPosts } from "../features/post/postSlice";

export const usePost = () => {
  const dispatch = useDispatch();

  const { posts, loading, error, hasFetched } = useSelector(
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

  return {
    posts,
    loading,
    error,
    refetch,
  };
};
