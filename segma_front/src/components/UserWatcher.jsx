import { useEffect } from "react";
import { getCookie, deleteCookie } from "../utils/cookieUtils";
import useFeedback from "../hooks/useFeedback";
import { useUser } from "../hooks/useUser";
import fetchCsrf from "../utils/fetchCsrf";

const UserWatcher = () => {
  const { triggerFeedback } = useFeedback();
  const { getUser } = useUser();

  useEffect(() => {
    const bootstrap = async () => {
      await fetchCsrf(); // fetch fresh CSRF cookie when user changes
      getUser(); // Fetch user data when the component mounts
      const resetEmailSent = decodeURIComponent(
        getCookie("reset_email_sent") || ""
      );

      if (resetEmailSent) {
        triggerFeedback({
          message: "We have sent you an email to set a password.",
        });

        deleteCookie("reset_email_sent");
      }
    };

    bootstrap();
  }, []);

  return null;
};

export default UserWatcher;
