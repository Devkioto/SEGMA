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
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Something went wrong"
      );
    }
  }
);

const initialState = {
  user: JSON.parse(localStorage.getItem("user")) || null, // Load user data from localStorage
  loading: !localStorage.getItem("user"),
  error: null,
  hasFetched: false,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      state.hasFetched = true; // Set hasFetched to true when user is set
      localStorage.setItem("user", JSON.stringify(action.payload)); // Save to localStorage
    },
    clearUser(state) {
      state.user = null;
      state.hasFetched = false; // Reset this too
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

        // Save user data to localStorage
        localStorage.setItem("user", JSON.stringify(action.payload.user));
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});

export const { setUser, clearUser } = userSlice.actions;
export default userSlice.reducer;
