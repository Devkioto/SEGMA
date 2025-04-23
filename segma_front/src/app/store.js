import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "../features/cart/cartSlice";

import postReducer from "../features/post/postSlice";
// import userReducer from '../features/user/userSlice';
// import productReducer from '../features/products/productSlice';
import watchReducer from "../features/watchSlice";
export const store = configureStore({
  reducer: {
    cart: cartReducer,
    watch: watchReducer,
    post: postReducer,
    // user: userReducer,
    // products: productReducer,
  },
});
