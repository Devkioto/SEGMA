import React from "react";
import { Navigate } from "react-router-dom";
import { useUser } from "../hooks/useUser";

const ProtectedRoute = ({ children }) => {
  const { isLoggedIn, loading } = useUser();

  console.log("ProtectedRoute isLoggedIn:", isLoggedIn);
  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
