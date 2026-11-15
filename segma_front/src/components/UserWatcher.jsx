import { useEffect } from "react";
import { useDispatch } from "react-redux";
import fetchCsrf from "../utils/fetchCsrf";
import { fetchUser } from "../features/user/userSlice";
import { logger } from "../utils/loggingService";

// Module-level guard: survives React Strict Mode double-mount and remounts in same page load
let authBootstrapped = false;

const UserWatcher = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (authBootstrapped) return;
    authBootstrapped = true;

    const bootstrap = async () => {
      try {
        await fetchCsrf();
        dispatch(fetchUser());
      } catch (error) {
        logger.error("Bootstrap error", error.message);
      }
    };

    bootstrap();
  }, [dispatch]);

  return null;
};

export default UserWatcher;
