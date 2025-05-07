import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../hooks/useUser";
import useFeedback from "../hooks/useFeedback";
import { deleteCookie, getCookie } from "../utils/cookieUtils";

const ManageSuccessLogin = () => {
  const { getUser, error } = useUser();
  const { triggerFeedback } = useFeedback();
  const navigate = useNavigate();

  useEffect(() => {
    const cookie = getCookie("socialAuth");
    if (decodeURIComponent(cookie)) {
      getUser();
      deleteCookie("socialAuth");
      navigate("/", { replace: true });
    }
  }, [getUser, navigate]);

  useEffect(() => {
    if (error) {
      triggerFeedback({
        message: error,
        type: "error",
      });
    }
  }, [error, triggerFeedback]);

  return null;
};

export default ManageSuccessLogin;
