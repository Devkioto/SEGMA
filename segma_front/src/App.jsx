import "./App.css";
import Home from "./pages/Home";
import Community from "./pages/Community";
import Auctions from "./pages/Auctions";
import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ScrollToTop from "./components/ScroolToTop";
import NotFound from "./pages/NotFound";
import AboutUs from "./pages/AboutUs";
import Model from "./pages/Model";
import Stream from "./pages/Stream";
import Cart from "./pages/Cart";
import WatchDetails from "./components/WatchDetails";
import DashBoard from "./pages/Admin/DashBoard";
import Login from "./components/Login";
import SignUpForm from "./components/SignUpForm";
import Catalogue from "./pages/Catalogue";
import { AnimatePresence } from "framer-motion";
import ResetPassword from "./pages/ResetPassword";
import ForgetPassword from "./pages/ForgetPassword";
import Feedback from "./components/FeedBack";
import Profile from "./pages/Profile";
import ManageSuccessLogin from "./components/ManageSuccessLogin";
import UserWatcher from "./components/UserWatcher";

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <UserWatcher />
      <Feedback />
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/" element={<Home />}></Route>
          <Route path="details/:id" element={<WatchDetails />} />
          <Route path="/community" element={<Community />} />
          <Route path="/auctions" element={<Auctions />}>
            <Route path=":id" element={<Stream />} />
          </Route>
          <Route path="/model" element={<Model />} />
          <Route path="/catalogue" element={<Catalogue />} />
          <Route path="/about_us" element={<AboutUs />} />
          <Route path="/mycart" element={<Cart />} />
          <Route path="/dashboard" element={<DashBoard />} />
          <Route path="/myprofile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/login-social-success"
            element={<ManageSuccessLogin />}
          />
          <Route path="/signup" element={<SignUpForm />} />
          <Route path="/forgot-password" element={<ForgetPassword />} />
          <Route path="/password-reset/:token" element={<ResetPassword />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AnimatePresence>
    </BrowserRouter>
  );
}

export default App;
