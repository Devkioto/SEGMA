import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "../features/cart/cartSlice";
import postReducer from "../features/post/postSlice";
import watchReducer from "../features/watch/watchSlice";
import auctionReducer from "../features/auction/auctionSlice";
import feedbackReducer from "../features/feedback/feedbackSlice";
import userReducer from "../features/user/userSlice";
import authReducer from "../features/auth/authSlice";
import dashboardReducer from "../features/user/dashboardSlice";
import messageReducer  from "../features/messages/messageSlice";
import notificationReducer from "../features/notifications/notificationSlice";
import { injectStore } from "../utils/storeInjector";

export const store = configureStore({
  reducer: {
    cart: cartReducer,
    watch: watchReducer,
    post: postReducer,
    auction: auctionReducer,
    feedback: feedbackReducer,
    user: userReducer,
    auth: authReducer,
    dashboard: dashboardReducer,
    message: messageReducer,
    notifications: notificationReducer,
  },
});

injectStore(store);
