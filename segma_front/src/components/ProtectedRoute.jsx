import React from "react";
import { Navigate } from "react-router-dom";
import { useUser } from "../hooks/useUser";

const ProtectedRoute = ({ children }) => {
  const { isLoggedIn, hasFetched } = useUser();

  // While checking authentication status, render nothing (don't redirect)
  if (!hasFetched) {
    return null;
  }

  // After verification complete, show content or redirect to login
  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
