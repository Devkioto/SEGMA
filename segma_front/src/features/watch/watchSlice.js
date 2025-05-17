import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getWatch, getWatches } from "../../services/watchApi";

// Fetch a single watch by ID
export const fetchWatch = createAsyncThunk(
  "watch/fetchWatch",
  async (id, thunkAPI) => {
    try {
      const response = await getWatch(id);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watch"
      );
    }
  }
);

// Fetch all watches
export const fetchAllWatches = createAsyncThunk(
  "watch/fetchAllWatches",
  async (_, thunkAPI) => {
    try {
      const response = await getWatches();
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watches"
      );
    }
  }
);

// Fetch exclusive watches
export const fetchExclusiveWatches = createAsyncThunk(
  "watch/fetchExclusiveWatches",
  async (_, thunkAPI) => {
    try {
      const response = await getWatches("type=exclusive&number=10");
      return response.data.data; // adjust as needed
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watches"
      );
    }
  }
);
// Fetch new watches
export const fetchNewWatches = createAsyncThunk(
  "watch/fetchNewWatches",
  async (_, thunkAPI) => {
    try {
      const response = await getWatches("type=new&number=10");
      return response.data.data; // adjust as needed
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watches"
      );
    }
  }
);
// Selector helper to search for a watch in the store
export const findWatchInStore = (state, id) => {
  const { exclusive, new: newWatches, all } = state.watch.watches;
  return (
    exclusive.find((w) => w.id === id) ||
    newWatches.find((w) => w.id === id) ||
    all.find((w) => w.id === id)
  );
};

const watchSlice = createSlice({
  name: "watch",
  initialState: {
    watch: {},
    watches: { all: [], exclusive: [], new: [] },
    loading: false,
    error: null,
    hasFetched: false,
  },
  reducers: {
    selectWatch: (state, action) => {
      const { exclusive, new: newWatches, all } = state.watches;
      const selectedWatch =
        exclusive.find((w) => w.id === action.payload) ||
        newWatches.find((w) => w.id === action.payload) ||
        all.find((w) => w.id === action.payload);

      if (selectedWatch) {
        state.watch = selectedWatch;
        state.error = null;
      } else {
        state.error = "Watch not found";
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Single watch handling
      .addCase(fetchWatch.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWatch.fulfilled, (state, action) => {
        state.watch = action.payload;
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(fetchWatch.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      // All watches handling
      .addCase(fetchAllWatches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllWatches.fulfilled, (state, action) => {
        state.watches.all = action.payload;
        state.loading = false;
      })
      .addCase(fetchAllWatches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      // Exclusive watches handling
      .addCase(fetchExclusiveWatches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExclusiveWatches.fulfilled, (state, action) => {
        state.watches.exclusive = action.payload;
        state.loading = false;
      })
      .addCase(fetchExclusiveWatches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      // new watches handling
      .addCase(fetchNewWatches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNewWatches.fulfilled, (state, action) => {
        state.watches.new = action.payload;
        state.loading = false;
      })
      .addCase(fetchNewWatches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});

export const { selectWatch } = watchSlice.actions;
export default watchSlice.reducer;
