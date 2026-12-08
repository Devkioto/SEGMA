import { useDispatch, useSelector, shallowEqual } from "react-redux";
import {
  addToCart,
  removeFromCart,
  setItemStrap,
  clearCart,
  updateQuantity,
  fetchCartItems,
  verifyCartItems,
} from "../features/cart/cartSlice";
import { useEffect, useCallback, useRef } from "react";

export const useCart = () => {
  const dispatch = useDispatch();

  // Destructure cart state in one selector for performance
  const { items, total, loading, error, hasFetched,hasVerified } = useSelector(
    (state) => state.cart,
    shallowEqual
  );

  useEffect(() => {
    if (!hasFetched) {
      dispatch(fetchCartItems());
    }
  }, [dispatch, hasFetched]);


  useEffect(() => {
    if (hasVerified || !hasFetched || items.length === 0) return;

    const data = items.map((item) => ({
      id: parseInt(item.id),
      quantity: parseInt(item.quantity),
      strap_id: item.strap_id ?? item.selected_strap?.id ?? null,
    }));

    dispatch(verifyCartItems(data));
  }, [hasFetched, hasVerified, items, dispatch]);

  const changeQuantity = useCallback(
    (id, quantity) => dispatch(updateQuantity({ id, quantity })),
    [dispatch]
  );

  // Memoized action dispatchers
  const addItem = useCallback(
    (item) => {
      const existingItem = items.find((cartItem) => cartItem.id === item.id);

      if (existingItem) {
        // Update the quantity of the existing item
        changeQuantity(existingItem.id, existingItem.quantity + 1);
        // A different strap for the same watch replaces the line's strap (one line per watch)
        if (item.strap_id && item.strap_id !== existingItem.strap_id) {
          dispatch(setItemStrap({ id: existingItem.id, strap_id: item.strap_id, selected_strap: item.selected_strap }));
        }
      } else {
        // Add new item with quantity 1
        dispatch(addToCart(item));
      }
    },
    [items, dispatch]
  );

  const removeItem = useCallback(
    (id) => dispatch(removeFromCart(id)),
    [dispatch]
  );
  const clearAll = useCallback(() => dispatch(clearCart()), [dispatch]);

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
