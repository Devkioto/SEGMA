import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
// import { VerifyItems } from "../../services/cartApi";
import { getFavoriteItemsFromCookie, syncFavoriteCookie } from "../../utils/dashboradUtils";


export const fetchFavoriteItems = createAsyncThunk(
  "dashboard/fetchFavoriteItems",
  async (_, thunkAPI) => {
    try {
      const items = await getFavoriteItemsFromCookie();
      return items;
    } catch (error) {
      return thunkAPI.rejectWithValue("Failed to read cart from cookie.");
    }
  }
);

// export const verifyCartItems = createAsyncThunk(
//   "cart/verifyCartItems",
//   async (unverifieditems, thunkAPI) => {
//     try {
//       const res = await VerifyItems(unverifieditems);
//       syncFavoriteCookie(res.data.verified_items);
//       return {
//         items: res.data.verified_items,
//         total: calculateTotal(res.data.verified_items),
//       };
//     } catch (error) {
//       return thunkAPI.rejectWithValue("Failed to read cart from cookie.");
//     }
//   }
// );

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState: {
    myFavorite: [],
    loading: true,
    error: null,
    hasFetched: false,
    hasVerified: false, // 👈 Add this
  },
  reducers: {
    addToFavorite(state, action) {
      state.myFavorite.push(action.payload);
      syncFavoriteCookie(state.myFavorite);
    },
    removeFromFavorite(state, action) {
      state.myFavorite = state.myFavorite.filter(
        (item) => item.id !== action.payload
      );
      syncFavoriteCookie(state.myFavorite);
    },
    clearFavorite(state) {
      state.myFavorite = [];
      state.hasVerified = false; // 👈 Reset here
      syncFavoriteCookie([]);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavoriteItems.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFavoriteItems.fulfilled, (state, action) => {
        state.myFavorite = action.payload;
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(fetchFavoriteItems.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      });
    //   .addCase(verifyCartItems.pending, (state) => {
    //     state.loading = true;
    //     state.error = null;
    //   })
    //   .addCase(verifyCartItems.fulfilled, (state, action) => {
    //     state.items = action.payload.items;
    //     state.total = action.payload.total;
    //     state.loading = false;
    //     state.hasFetched = true;
    //     state.hasVerified = true; // ✅ Mark verified
    //   })
    //   .addCase(verifyCartItems.rejected, (state, action) => {
    //     state.loading = false;
    //     state.error = action.payload || "Something went wrong";
    //   });
  },
});

export const { addToFavorite, removeFromFavorite, clearFavorite } =
  dashboardSlice.actions;
export default dashboardSlice.reducer;
