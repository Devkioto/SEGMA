import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getAuction, getAuctions, getTopAuctions } from "../../services/auctionApi";

// Async fetch
export const fetchAuctions = createAsyncThunk(
  "auction/fetchAuctions",
  async (_, thunkAPI) => {
    try {
      const response = await getAuctions();
      return { auctions: response.data };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch auctions"
      );
    }
  }
);

export const fetchTopAuctions = createAsyncThunk(
  "auction/fetchTopAuctions",
  async (_, thunkAPI) => {
    try {
      const response = await getTopAuctions();
      return { auctions: response.data };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch auctions"
      );
    }
  }
);

export const fetchAuction = createAsyncThunk(
  "auction/fetchAuction",
  async (id, thunkAPI) => {
    try {
      const response = await getAuction(id);
      return { auction: response.data };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch auctions"
      );
    }
  }
);

const auctionSlice = createSlice({
  name: "auction",
  initialState: {
    auction: null,
    auctions: [],
    allAuctions: [],
    topAuctions: [],
    loading: true,
    error: null,
    hasFetched: false,
    filters: {
      brands: [],
      priceRange: [0, 500000],
      condition: null,
      sortBy: "latest",
    },
  },
  reducers: {
    resetFilters: (state) => {
      state.filters = {
        brands: [],
        priceRange: [0, 500000],
        condition: null,
        sortBy: "latest",
      };
      state.auctions = state.allAuctions; // Show all auctions again
    },

    filterAuctions: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      const { brands, priceRange, condition } = state.filters;

      state.auctions = state.allAuctions.filter((auction) => {
        const matchesBrand =
          brands.length === 0 ||
          brands.includes(
            // make sure this matches your data; if your API uses `auction.brand`, use that
            auction.brand
          );
        const matchesPrice =
          auction.CBid >= priceRange[0] && auction.CBid <= priceRange[1];
        const matchesCondition = !condition || auction.condition === condition;

        return matchesBrand && matchesPrice && matchesCondition;
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAuctions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAuctions.fulfilled, (state, action) => {
        state.allAuctions = action.payload.auctions;
        state.auctions = action.payload.auctions;
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(fetchAuctions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      .addCase(fetchTopAuctions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTopAuctions.fulfilled, (state, action) => {
        state.topAuctions = action.payload.auctions;
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(fetchTopAuctions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Somthing went wrong";
      })
      .addCase(fetchAuction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAuction.fulfilled, (state, action) => {
        state.auction = action.payload.auction;
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(fetchAuction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});

export const { filterAuctions, resetFilters } = auctionSlice.actions;
export default auctionSlice.reducer;
