import React from "react";
import { Navigate } from "react-router-dom";
import { useUser } from "../hooks/useUser";

const AdminRoute = ({ children }) => {
  const { user, isLoggedIn, hasFetched } = useUser();

  // While checking authentication status, render nothing (don't redirect)
  if (!hasFetched) {
    return null;
  }

  // Check if user is logged in and is an admin
  const isAdmin = isLoggedIn && user?.is_admin;

  // If user is not logged in, redirect to login
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  // If user is logged in but not an admin, redirect to home
  if (!isAdmin) {
    return (
      <Navigate to="/" replace />
    );
  }

  // If user is admin, show the component
  return children;
};

export default AdminRoute;
