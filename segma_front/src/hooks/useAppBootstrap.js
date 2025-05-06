import { useEffect } from "react";
import api from "../services/api";
import { getCookie, deleteCookie } from "../utils/cookieUtils";
import useFeedback from "./useFeedback";

const useAppBootstrap = () => {
  const { triggerFeedback } = useFeedback();

  useEffect(() => {
    const init = async () => {
      try {
        await api.get("/sanctum/csrf-cookie");
        console.log("CSRF cookie set successfully.");
      } catch (error) {
        console.error("Error setting CSRF cookie:", error);
      }

      const resetEmailSent = decodeURIComponent(getCookie("reset_email_sent") || "");

      if (resetEmailSent) {
        triggerFeedback({
          message: "We have sent you an email to set a password.",
        });

        deleteCookie("reset_email_sent");
      }
    };

    init();
  }, []);
};

export default useAppBootstrap;
