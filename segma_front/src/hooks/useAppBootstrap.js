import { useEffect } from "react";
import api from "../services/api";
import { getCookie } from "../utils/cookieUtils";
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

      if (getCookie("reset_email_sent")) {
        triggerFeedback({
          message: "We have sent you an email to set a password.",
        });
      }
    };

    init();
  }, []);
};

export default useAppBootstrap;
