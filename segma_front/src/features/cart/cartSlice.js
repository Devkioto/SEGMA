import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { VerifyItems } from "../../services/cartApi";
import {
  calculateTotal,
  getCartItemsFromCookie,
  syncCartCookie,
} from "../../utils/cartUtils";
import { logger } from "../../utils/loggingService";

export const fetchCartItems = createAsyncThunk(
  "cart/fetchCartItems",
  async (_, thunkAPI) => {
    try {
      const items = getCartItemsFromCookie();
      return {
        items,
        total: calculateTotal(items),
      };
    } catch (error) {
      return thunkAPI.rejectWithValue("Failed to read cart from cookie.");
    }
  }
);

export const verifyCartItems = createAsyncThunk(
  "cart/verifyCartItems",
  async (unverifieditems, thunkAPI) => {
    try {
      const res = await VerifyItems(unverifieditems);
      syncCartCookie(res.data.verified_items);
      return {
        items: res.data.verified_items,
        total: calculateTotal(res.data.verified_items),
      };
    } catch (error) {
      logger.error("Cart verification error", error.response?.data || error.message);
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to verify cart items."
      );
    }
  }
);

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    items: [],
    total: 0,
    loading: true,
    error: null,
    hasFetched: false,
    hasVerified: false, // 👈 Add this
  },
  reducers: {
    addToCart(state, action) {
      const item = {
        ...action.payload,
        quantity: parseInt(action.payload.quantity) || 1,
        id: parseInt(action.payload.id)
      };
      state.items.push(item);
      syncCartCookie(state.items);
      state.total = calculateTotal(state.items);
    },
    removeFromCart(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload);
      syncCartCookie(state.items);
      state.total = calculateTotal(state.items);
    },
    updateQuantity: (state, action) => {
      const { id, quantity } = action.payload;
      const item = state.items.find((i) => i.id === id);
      if (item) {
        const newQuantity = parseInt(quantity);
        const difference = newQuantity - item.quantity;
        item.quantity = newQuantity;
        state.total += difference * item.price;
      }
      syncCartCookie(state.items);
    },
    // Change the strap chosen for a watch already in the cart (one line per watch)
    setItemStrap(state, action) {
      const { id, strap_id, selected_strap } = action.payload;
      const item = state.items.find((i) => i.id === id);
      if (item) {
        item.strap_id = strap_id ?? null;
        item.selected_strap = selected_strap ?? null;
      }
      syncCartCookie(state.items);
    },
    clearCart(state) {
      state.items = [];
      state.total = 0;
      state.hasVerified = false; // 👈 Reset here
      syncCartCookie([]);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCartItems.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCartItems.fulfilled, (state, action) => {
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(fetchCartItems.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      .addCase(verifyCartItems.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyCartItems.fulfilled, (state, action) => {
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.loading = false;
        state.hasFetched = true;
        state.hasVerified = true; // ✅ Mark verified
      })
      .addCase(verifyCartItems.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});

export const { addToCart, removeFromCart, updateQuantity, clearCart, setItemStrap } =
  cartSlice.actions;
export default cartSlice.reducer;
