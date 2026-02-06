import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useCallback } from "react";
import {
  setUser as setUserAction,
  fetchUser,
  clearUser as clearUserAction,
} from "../features/user/userSlice";

export const useUser = () => {
  const dispatch = useDispatch();

  const { user, loading, error, hasFetched } = useSelector(
    (state) => state.user,
    shallowEqual
  );

  // Initial user fetch is done once in UserWatcher (after CSRF). No duplicate dispatch here.

  const updateUser = useCallback(
    (userData) => {
      dispatch(setUserAction(userData));
    },
    [dispatch]
  );

  const removeUser = useCallback(() => {
    dispatch(clearUserAction());
  }, [dispatch]);

  // Helper to check if user is logged in
  const isLoggedIn = hasFetched && user !== null;

  return {
    user,
    loading: loading && !hasFetched,
    error,
    updateUser,
    removeUser,
    isLoggedIn,
    hasFetched,
  };
};
