import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "../features/cart/cartSlice";

import postReducer from "../features/post/postSlice";
// import userReducer from '../features/user/userSlice';
// import productReducer from '../features/products/productSlice';

export const store = configureStore({
  reducer: {
    cart: cartReducer,

    post:postReducer
    // user: userReducer,
    // products: productReducer,
  },
});
