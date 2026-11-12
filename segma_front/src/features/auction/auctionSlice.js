import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getAuction, getAuctions, getTopAuctions } from "../../services/auctionApi";
import { logger } from "../../utils/loggingService";

// Async fetch
export const fetchAuctions = createAsyncThunk(
  "auction/fetchAuctions",
  async (_, thunkAPI) => {
    try {
      const response = await getAuctions();
      // Handle paginated response
      const auctionsData = response.data.data || response.data;
      return { auctions: Array.isArray(auctionsData) ? auctionsData : [] };
    } catch (error) {
      logger.error("Failed to fetch auctions", error.message);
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
      // Handle paginated response
      const auctionsData = response.data.data || response.data;
      return { auctions: Array.isArray(auctionsData) ? auctionsData : [] };
    } catch (error) {
      logger.error("Failed to fetch top auctions", error.message);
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
      logger.error("Failed to fetch auction", error.message);
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch auction"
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
    loadingAll: false,
    loadingTop: false,
    loadingSingle: false,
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
      state.auctions = state.allAuctions; // reset to all
    },

    filterAuctions: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      const { brands, priceRange, condition, sortBy } = state.filters;

      state.auctions = state.allAuctions.filter((auction) => {
        const brandName = auction.watch?.title || ""; // brand via watch title
        const matchesBrand =
          brands.length === 0 || brands.includes(brandName);
          
        const matchesPrice =
          auction.current_bid >= priceRange[0] && auction.current_bid <= priceRange[1];
        
        // For condition, you can adjust depending on how it's stored in auction or auction.watch
        // Since your auction object doesn't show a `condition`, I’ll check auction.condition or auction.watch.condition
        const auctionCondition = auction.condition || auction.watch?.condition || null;
        const matchesCondition = !condition || auctionCondition === condition;

        return matchesBrand && matchesPrice && matchesCondition;
      });

      // Add sorting logic
      if (sortBy === "latest") {
        state.auctions.sort(
          (a, b) => new Date(b.start_at) - new Date(a.start_at)
        );
      } else if (sortBy === "price_asc") {
        state.auctions.sort((a, b) => a.current_bid - b.current_bid);
      } else if (sortBy === "price_desc") {
        state.auctions.sort((a, b) => b.current_bid - a.current_bid);
      }
      // Add more sorting options if needed
    },

    updateAuction: (state, action) => {
      const updatedAuction = action.payload;
      state.auction = updatedAuction.id === state.auction?.id ? updatedAuction : state.auction;

      // Update in auctions
      const index = state.auctions.findIndex(
        (auction) => auction.id === updatedAuction.id
      );
      if (index !== -1) {
        state.auctions[index] = updatedAuction;
      }

      // Update in allAuctions
      const allIndex = state.allAuctions.findIndex(
        (auction) => auction.id === updatedAuction.id
      );
      if (allIndex !== -1) {
        state.allAuctions[allIndex] = updatedAuction;
      }

      // Also update in topAuctions
      const topIndex = state.topAuctions.findIndex(
        (auction) => auction.id === updatedAuction.id
      );
      if (topIndex !== -1) {
        state.topAuctions[topIndex] = updatedAuction;
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // fetchAuctions loading states
      .addCase(fetchAuctions.pending, (state) => {
        state.loadingAll = true;
        state.error = null;
      })
      .addCase(fetchAuctions.fulfilled, (state, action) => {
        state.allAuctions = action.payload.auctions;
        state.auctions = action.payload.auctions;
        state.loadingAll = false;
        state.hasFetched = true;
      })
      .addCase(fetchAuctions.rejected, (state, action) => {
        state.loadingAll = false;
        state.error = action.payload || "Something went wrong";
      })

      // fetchTopAuctions loading states
      .addCase(fetchTopAuctions.pending, (state) => {
        state.loadingTop = true;
        state.error = null;
      })
      .addCase(fetchTopAuctions.fulfilled, (state, action) => {
        state.topAuctions = action.payload.auctions;
        state.loadingTop = false;
        state.hasFetched = true;
      })
      .addCase(fetchTopAuctions.rejected, (state, action) => {
        state.loadingTop = false;
        state.error = action.payload || "Something went wrong";
      })

      // fetchAuction loading states
      .addCase(fetchAuction.pending, (state) => {
        state.loadingSingle = true;
        state.error = null;
      })
      .addCase(fetchAuction.fulfilled, (state, action) => {
        state.auction = action.payload.auction;
        state.loadingSingle = false;
        state.hasFetched = true;
      })
      .addCase(fetchAuction.rejected, (state, action) => {
        state.loadingSingle = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});


export const { filterAuctions, resetFilters,updateAuction } = auctionSlice.actions;
export default auctionSlice.reducer;
