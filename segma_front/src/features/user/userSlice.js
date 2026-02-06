import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getUser } from "../../services/userApi";

export const fetchUser = createAsyncThunk(
  "user/fetchUser",
  async (_, thunkAPI) => {
    try {
      const response = await getUser();
      return {
        user: response.data,
      };
    } catch (error) {
      // Don't show error if 401 - just means not logged in
      if (error.response?.status === 401) {
        return thunkAPI.fulfillWithValue({ user: null });
      }
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Something went wrong"
      );
    }
  }
);

const initialState = {
  user: JSON.parse(localStorage.getItem("user")) || null, // Load user data from localStorage
  loading: !localStorage.getItem("user"), // Only load if not in cache
  error: null,
  hasFetched: false,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      state.hasFetched = true;
      if (action.payload) {
        localStorage.setItem("user", JSON.stringify(action.payload));
      } else {
        localStorage.removeItem("user");
      }
    },
    clearUser(state) {
      state.user = null;
      state.hasFetched = true; // Still mark as fetched
      localStorage.removeItem("user");
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.loading = false;
        state.hasFetched = true;

        // Save user data to localStorage if logged in
        if (action.payload.user) {
          localStorage.setItem("user", JSON.stringify(action.payload.user));
        } else {
          localStorage.removeItem("user");
        }
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.loading = false;
        state.hasFetched = true; // Mark as fetched even on error
        state.error = action.payload || "Something went wrong";
        localStorage.removeItem("user");
      });
  },
});

export const { setUser, clearUser } = userSlice.actions;
export default userSlice.reducer;
