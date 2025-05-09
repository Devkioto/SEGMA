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

  const getUser = useCallback(() => {
    dispatch(fetchUser());
  }, [dispatch]);

  const updateUser = useCallback(
    (user) => {
      dispatch(setUserAction(user));
    },
    [dispatch]
  );

  const removeUser = useCallback(() => {
    dispatch(clearUserAction());
  }, [dispatch]);

  return {
    user,
    loading,
    error,
    getUser,
    updateUser,
    removeUser,
    isLoggedIn: hasFetched && user !== null,
  };
};
