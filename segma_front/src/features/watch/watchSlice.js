import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getWatch, getWatches } from "../../services/watchApi";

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

export const fetchAllWatches = createAsyncThunk(
  "watch/fetchAllWatches",
  async (_, thunkAPI) => {
    try {
      const response = await getWatches();
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watches"
      );
    }
  }
);

export const fetchExclusiveWatches = createAsyncThunk(
  "watch/fetchExclusiveWatches",
  async (_, thunkAPI) => {
    try {
      const response = await getWatches('type=exclusive');
      return response.data.data;//maybe change later
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watches"
      );
    }
  }
);

const watchSlice = createSlice({
  name: "watch",
  initialState: {
    watch: {},
    watches: {all: [],exclusive: [], new: []},
    loading: false,
    error: null,
    hasFetched: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Single watch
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

      // All watches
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
      
      // Exclusive watches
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
  },
});

export default watchSlice.reducer;