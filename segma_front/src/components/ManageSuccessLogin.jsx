import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { fetchUser } from "../features/user/userSlice";
import useFeedback from "../hooks/useFeedback";
import { deleteCookie, getCookie } from "../utils/cookieUtils";

const ManageSuccessLogin = () => {
  const { triggerFeedback } = useFeedback();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const cookie = getCookie("socialAuth");
    if (decodeURIComponent(cookie)) {
      // After social auth, refetch the user data
      dispatch(fetchUser());
      deleteCookie("socialAuth");
      // Redirect after a brief delay to ensure auth state updates
      setTimeout(() => {
        navigate("/", { replace: true });
      }, 500);
    }
  }, [dispatch, navigate]);

  return null;
};
};

export default ManageSuccessLogin;
