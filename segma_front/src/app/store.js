import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "../features/cart/cartSlice";
// import userReducer from '../features/user/userSlice';
// import productReducer from '../features/products/productSlice';
import watchReducer from '../features/watchSlice'
export const store = configureStore({
  reducer: {
    cart: cartReducer,
    watch: watchReducer,
    // user: userReducer,
    // products: productReducer,
  },
});
