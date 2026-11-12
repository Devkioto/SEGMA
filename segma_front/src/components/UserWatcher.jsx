import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { getCookie, deleteCookie } from "../utils/cookieUtils";
import useFeedback from "../hooks/useFeedback";
import fetchCsrf from "../utils/fetchCsrf";
import { fetchUser } from "../features/user/userSlice";
import { logger } from "../utils/loggingService";

// Module-level guard: survives React Strict Mode double-mount and remounts in same page load
let authBootstrapped = false;

const UserWatcher = () => {
  const { triggerFeedback } = useFeedback();
  const dispatch = useDispatch();

  useEffect(() => {
    if (authBootstrapped) return;
    authBootstrapped = true;

    const bootstrap = async () => {
      try {
        await fetchCsrf();
        dispatch(fetchUser());

        const resetEmailSent = decodeURIComponent(
          getCookie("reset_email_sent") || ""
        );

        if (resetEmailSent) {
          triggerFeedback({
            message: "We have sent you an email to set a password.",
          });
          deleteCookie("reset_email_sent");
        }
      } catch (error) {
        logger.error("Bootstrap error", error.message);
      }
    };

    bootstrap();
  }, [dispatch]);

  return null;
};

export default UserWatcher;
