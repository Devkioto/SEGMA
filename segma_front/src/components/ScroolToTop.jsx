import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const ScrollToTop = () => {
  const { pathname } = useLocation();

  let timer = null;

  useEffect(() => {
    // Set a timer to scroll to the top after the component is rendered
    timer = setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    },400); // Run the timer immediately after rendering

    return () => clearTimeout(timer); // Clean up the timer on unmount
  }, [pathname]);

  return null;
};

export default ScrollToTop;

