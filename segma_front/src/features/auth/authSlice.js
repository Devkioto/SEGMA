import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { login, register, logout } from "../../services/authApi";
import { clearUser, setUser } from "../user/userSlice";
import { logger } from "../../utils/loggingService";

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, { dispatch, rejectWithValue }) => {
    try {
      const res = await login(credentials);
      dispatch(setUser(res.data.user));
      logger.info("User logged in", { email: credentials.email });
      return res.data;
    } catch (error) {
      logger.error("Login failed", error.response?.data || error.message);
      return rejectWithValue(
        error.response?.data?.message || "Login failed"
      );
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (formData, { dispatch, rejectWithValue }) => {
    try {
      const res = await register(formData);
      dispatch(setUser(res.data.user));
      logger.info("User registered", { email: formData.get?.("email") });
      return res.data;
    } catch (error) {
      logger.error("Registration failed", error.response?.data || error.message);
      return rejectWithValue(
        error.response?.data?.message || "Registration failed"
      );
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      await logout();
      dispatch(clearUser());
      logger.info("User logged out");
    } catch (error) {
      dispatch(clearUser());
      logger.error("Logout API call failed, cleared local state", error.message);
      return rejectWithValue(
        error.response?.data?.message || "Logout failed"
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    loading: false,
    error: null,
  },
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state) => {
        state.loading = false;
      });
  },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
