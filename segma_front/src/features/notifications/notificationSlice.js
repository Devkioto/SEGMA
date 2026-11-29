import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../../services/notificationsApi";

export const fetchNotifications = createAsyncThunk(
  "notifications/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const res = await getNotifications();
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to load notifications");
    }
  }
);

export const readNotification = createAsyncThunk(
  "notifications/markRead",
  async (id, { rejectWithValue }) => {
    try {
      await markNotificationRead(id);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to mark as read");
    }
  }
);

export const readAllNotifications = createAsyncThunk(
  "notifications/markAllRead",
  async (_, { rejectWithValue }) => {
    try {
      await markAllNotificationsRead();
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to mark all as read");
    }
  }
);

const notificationSlice = createSlice({
  name: "notifications",
  initialState: {
    items: [],
    unreadCount: 0,
    loading: false,
    hasFetched: false,
  },
  reducers: {
    // Called by the real-time Pusher listener to push a new notification
    addNotification(state, action) {
      // The bell only shows the latest few; the full history lives on /notifications
      state.items = [action.payload, ...state.items].slice(0, 10);
      state.unreadCount += 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.hasFetched = true;
        state.items = action.payload.notifications ?? [];
        state.unreadCount = action.payload.unread_count ?? 0;
      })
      .addCase(fetchNotifications.rejected, (state) => {
        state.loading = false;
        state.hasFetched = true;
      })
      .addCase(readNotification.fulfilled, (state, action) => {
        const item = state.items.find((n) => n.id === action.payload);
        if (item && !item.read_at) {
          item.read_at = new Date().toISOString();
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(readAllNotifications.fulfilled, (state) => {
        state.items.forEach((n) => {
          if (!n.read_at) n.read_at = new Date().toISOString();
        });
        state.unreadCount = 0;
      });
  },
});

export const { addNotification } = notificationSlice.actions;
export default notificationSlice.reducer;
