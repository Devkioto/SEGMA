import { useDispatch, useSelector, shallowEqual } from "react-redux";
import {
  addToCart,
  removeFromCart,
  clearCart,
  updateQuantity,
  fetchCartItems,
} from "../features/cart/cartSlice";
import { useEffect, useCallback } from "react";

export const useCart = () => {
  const dispatch = useDispatch();

  // Destructure cart state in one selector for performance
  const { items, total, loading, error,hasFetched } = useSelector(
    (state) => state.cart,
    shallowEqual
  );

  // Fetch items once on mount (only when empty)
  useEffect(() => {
    if (!hasFetched) {
        dispatch(fetchCartItems());
      }
  }, [dispatch, hasFetched]);

  // Memoized action dispatchers
  const addItem = useCallback((item) => dispatch(addToCart(item)), [dispatch]);
  const removeItem = useCallback(
    (id) => dispatch(removeFromCart(id)),
    [dispatch]
  );
  const clearAll = useCallback(() => dispatch(clearCart()), [dispatch]);
 
  const changeQuantity = useCallback(
    (id, quantity) => dispatch(updateQuantity({ id, quantity })),
    [dispatch]
  );

  return {
    items,
    total,
    loading,
    error,
    addItem,
    removeItem,
    clearAll,
    changeQuantity,
  };
};
