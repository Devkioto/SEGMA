import "./App.css";
import React, { Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Feedback from "./components/FeedBack";
import UserWatcher from "./components/UserWatcher";
import UserBroadcast from "./components/UserBroadcast";
import ToastStack from "./components/ToastStack";
import AuthGateModal from "./components/AuthGateModal";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import SmoothScrolling from "./components/SmouthScrolling";
import SmoothCursor from "./components/SmoothCursor";
import StripeProvider from "./components/PaymentComponents/StripeProvider";
import ErrorBoundary from "./components/ErrorBoundary";
import Loading from "./components/Loading";
const Catalogue = React.lazy(() => import("./pages/Catalogue"));

const Home = React.lazy(() => import("./pages/Home"));
const Community = React.lazy(() => import("./pages/Community"));
const Auctions = React.lazy(() => import("./pages/Auctions"));
const NotFound = React.lazy(() => import("./pages/NotFound"));
const AboutUs = React.lazy(() => import("./pages/AboutUs"));
const Stream = React.lazy(() => import("./pages/Stream"));
const Cart = React.lazy(() => import("./pages/Cart"));
const loadWatchDetails = () => import("./components/WatchDetails");
const WatchDetails = React.lazy(loadWatchDetails);
const AdminDashboard = React.lazy(() => import("./pages/Admin/AdminDashboard"));
const Login = React.lazy(() => import("./components/Login"));
const SignUpForm = React.lazy(() => import("./components/SignUpForm"));
const ResetPassword = React.lazy(() => import("./pages/ResetPassword"));
const ForgetPassword = React.lazy(() => import("./pages/ForgetPassword"));
const Profile = React.lazy(() => import("./pages/Profile"));
const ProfileInfo = React.lazy(() => import("./components/ProfileComponents/ProfileInfo"));
const Profilewatches = React.lazy(() => import("./components/ProfileComponents/Profilewatches"));
const ProfileOrders = React.lazy(() => import("./components/ProfileComponents/ProfileOrders"));
const ProfileFavorites = React.lazy(() => import("./components/ProfileComponents/ProfileFavorites"));
const ProfileServices = React.lazy(() => import("./components/ProfileComponents/ProfileServices"));
const ProfilePosts = React.lazy(() => import("./components/ProfileComponents/ProfilePosts"));
const ProfileNotifications = React.lazy(() => import("./components/ProfileComponents/ProfileNotifications"));
const ProfileIdentity = React.lazy(() => import("./components/ProfileComponents/ProfileIdentity"));
const PaymentPage = React.lazy(() => import("./components/PaymentComponents/PaymentPage"));

function App() {
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    setAppReady(true);
    // Download the watch page early so clicking a watch never shows the loader
    const t = setTimeout(loadWatchDetails, 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <BrowserRouter>
      <ErrorBoundary>
      <SmoothScrolling>
        <UserWatcher />
        <UserBroadcast />
        <ToastStack />
        <AuthGateModal />
        <Feedback />
        <AnimatePresence>
          <SmoothCursor key={0} />
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                <Loading />
              </div>
            }
          >
            <Routes key={1}>
              <Route path="/" element={<Home />} />
              <Route path="/catalogue" element={<Catalogue />} />
              <Route path="details/:id" element={<WatchDetails />} />
              <Route path="/community" element={<Community />} />
              <Route path="/auctions" element={<Auctions />}>
                <Route path=":id" element={<Stream />} />
              </Route>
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
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <ProfileNotifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/verification"
                element={
                  <ProtectedRoute>
                    <ProfileIdentity />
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
          </Suspense>
        </AnimatePresence>
      </SmoothScrolling>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
