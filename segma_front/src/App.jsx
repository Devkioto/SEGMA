import "./App.css";
import Home from "./pages/Home";
import Community from "./pages/Community";
import Auctions from "./pages/Auctions";
import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import NotFound from "./pages/NotFound";
import AboutUs from "./pages/AboutUs";
import Model from "./pages/Model";
import Stream from "./pages/Stream";
import Cart from "./pages/Cart";
import WatchDetails from "./components/WatchDetails";
import DashBoard from "./pages/Admin/DashBoard";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import Login from "./components/Login";
import SignUpForm from "./components/SignUpForm";
import Catalogue from "./pages/Catalogue";
import { AnimatePresence } from "framer-motion";
import ResetPassword from "./pages/ResetPassword";
import ForgetPassword from "./pages/ForgetPassword";
import Feedback from "./components/FeedBack";
import Profile from "./pages/Profile";
import UserWatcher from "./components/UserWatcher";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import ProfileInfo from "./components/ProfileComponents/ProfileInfo";
import Profilewatches from "./components/ProfileComponents/Profilewatches";
import ProfileOrders from "./components/ProfileComponents/ProfileOrders";
import ProfileFavorites from "./components/ProfileComponents/ProfileFavorites";
import ProfileServices from "./components/ProfileComponents/ProfileServices";
import ProfilePosts from "./components/ProfileComponents/ProfilePosts"
import SmoothScrolling from "./components/SmouthScrolling";
import SmoothCursor from './components/SmoothCursor';
import StripeProvider from "./components/PaymentComponents/StripeProvider";
import PaymentPage from "./components/PaymentComponents/PaymentPage";

function App() {
  const [appReady, setAppReady] = useState(false);

  // Initialize app after hydration
  useEffect(() => {
    // Mark app as ready after component mounts (DOM ready)
    setAppReady(true);
  }, []);

  return (
    <BrowserRouter>
      <SmoothScrolling>
        <UserWatcher />
        <Feedback />
        <AnimatePresence mode="wait">
          <SmoothCursor key={0} />

          <Routes key={1}>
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
            <Route
              path="/dashboard"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            
            <Route
              path="/myprofile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/info"
              element={
                <ProtectedRoute>
                  <ProfileInfo />
                </ProtectedRoute>
              }
            />
            <Route
              path="/watches"
              element={
                <ProtectedRoute>
                  <Profilewatches />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <ProfileOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/favorites"
              element={
                <ProtectedRoute>
                  <ProfileFavorites />
                </ProtectedRoute>
              }
            />
            <Route
              path="/services"
              element={
                <ProtectedRoute>
                  <ProfileServices />
                </ProtectedRoute>
              }
            />
            <Route
              path="/post"
              element={
                <ProtectedRoute>
                  <ProfilePosts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment"
              element={
                <StripeProvider>
                  <PaymentPage />
                </StripeProvider>
              }
            />

            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUpForm />} />
            <Route path="/forgot-password" element={<ForgetPassword />} />
            <Route path="/password-reset/:token" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AnimatePresence>
      </SmoothScrolling>
    </BrowserRouter>
  );
}

export default App;
