import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function RouteScrollHandler({ toggle }) {
  const { pathname  } = useLocation();

  useEffect(() => {
    if (toggle) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [pathname]);

  return null;
}
