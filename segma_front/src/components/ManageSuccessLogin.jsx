import React, { useEffect } from "react";
import { useUser } from "../hooks/useUser";
import useFeedback from "../hooks/useFeedback";
import { deleteCookie, getCookie } from "../utils/cookieUtils";

const ManageSuccessLogin = () => {
  const { getUser, error } = useUser();
  const { triggerFeedback } = useFeedback();

  useEffect(() => {
    if (decodeURIComponent(getCookie("googleAuth"))) {
      getUser();
      deleteCookie("googleAuth");
    }
  }, []);

  useEffect(() => {
    if (error) {
      triggerFeedback({
        message: error,
        type: "error",
      });
    }
  }, [error]);

  return null;
};

export default ManageSuccessLogin;
