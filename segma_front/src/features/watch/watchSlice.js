import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getWatch, getWatches } from "../../services/watchApi";
import { logger } from "../../utils/loggingService";

export const fetchWatch = createAsyncThunk(
  "watch/fetchWatch",
  async (id, thunkAPI) => {
    try {
      const response = await getWatch(id);
      return response.data;
    } catch (error) {
      logger.error("fetchWatch failed", { id, error: error.message });
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watch"
      );
    }
  }
);

export const fetchWatches = createAsyncThunk(
  "watch/fetchWatches",
  async ({ type, params } = {}, thunkAPI) => {
    try {
      // Homepage sections (exclusive / new) hold at most 10 watches; the full
      // list ("all", used by the catalogue and search) must not be cut to 10.
      // The API returns up to 100 per request.
      const query = !type
        ? ""
        : type === "all"
          ? "type=all&number=all&limit=100"
          : `type=${type}&number=10`;
      const response = await getWatches(query);
      return { type: type || "all", data: response.data.data };
    } catch (error) {
      logger.error("fetchWatches failed", { type, error: error.message });
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch watches"
      );
    }
  }
);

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
      .addCase(fetchWatches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWatches.fulfilled, (state, action) => {
        const { type, data } = action.payload;
        state.watches[type] = data;
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(fetchWatches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});

export const { selectWatch } = watchSlice.actions;
export default watchSlice.reducer;
