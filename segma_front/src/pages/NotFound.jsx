import { motion, useAnimation } from "framer-motion";
import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import half_logo from "../assets/images/half_logo.png";
import { useLocation } from "react-router-dom";

const NotFound = () => {
  const controls = useAnimation();
  const location = useLocation();
  const [showText, setShowText] = useState(false);
  const [initialWidth, setInitialWidth] = useState(300);

  useEffect(() => {
    // Set initial width based on screen size
    const updateWidth = () => {
      if (window.innerWidth < 768) {
        setInitialWidth(134); // 67px + 67px for mobile
      } else {
        setInitialWidth(300); // default for desktop
      }
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);

    const sequence = async () => {
      setShowText(false);
      controls.set({ rotateZ: 0, width: initialWidth });

      await controls.start({
        rotateZ: 360,
        transition: { duration: 1.2, ease: "easeInOut" },
      });

      await controls.start({
        width: 600,
        transition: { duration: 0.8, ease: "easeOut" },
      });

      setShowText(true);
    };

    sequence();

    return () => window.removeEventListener("resize", updateWidth);
  }, [location.pathname, controls, initialWidth]);

  return (
    <Layout>
      <div className="relative h-dvh flex justify-center items-center">
        <motion.div
          initial={{ rotateZ: 0, width: initialWidth }}
          animate={controls}
          className="relative h-[300px] flex justify-between"
        >
          {showText && (
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 2 }}
              className="absolute z-[99] text-[#C40D2E] font-bold text-xl top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              404 NOT FOUND
            </motion.div>
          )}

          {/* Left half */}
          <div className="h-full w-[67px] md:w-[134px] flex justify-center items-center text-white">
            <img
              src={half_logo}
              className="w-full h-full mt-2.5 object-contain rotate-180"
              alt=""
            />
          </div>

          {/* Right half */}
          <div className="h-full w-[67px] md:w-[134px] flex justify-center items-center text-white">
            <img
              src={half_logo}
              className="w-full h-full mb-2.5 object-contain"
              alt=""
            />
          </div>
        </motion.div>
      </div>
    </Layout>
  );
};

export default NotFound;
