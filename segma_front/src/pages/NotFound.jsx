import React, { useEffect, useState } from "react";
import { motion, useAnimation } from "framer-motion";
import Layout from "../components/Layout";
import PageMeta from "../components/PageMeta";
import half_logo from "../assets/images/half_logo.png";
import { useLocation } from "react-router-dom";

const NotFound = () => {
  const controls = useAnimation();
  const location = useLocation();
  const [showText, setShowText] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const isMobile = window.innerWidth < 768;
    const startWidth = isMobile ? 134 : 300;
    const endWidth = isMobile ? 268 : 600;

    const runAnimation = async () => {
      // 1) Reset initial state on mount
      if (!isMounted) return;
      controls.set({ rotateZ: 0, width: startWidth });

      // 2) Rotate
      if (!isMounted) return;
      try {
        await controls.start({
          rotateZ: 360,
          transition: { duration: 1.2, ease: "easeInOut" },
        });
      } catch (e) {
        return; // aborted or unmounted
      }

      // 3) Expand
      if (!isMounted) return;
      try {
        await controls.start({
          width: endWidth,
          transition: { duration: 0.8, ease: "easeOut" },
        });
      } catch (e) {
        return;
      }

      // 4) Finally show text
      if (isMounted) {
        setShowText(true);
      }
    };

    runAnimation();

    return () => {
      isMounted = false;
      controls.stop();  // immediately stop any ongoing animation
    };
  }, [controls, location.pathname]);

  return (
    <Layout>
      <PageMeta title="Page Not Found" description="The page you are looking for does not exist." />
      <div className="relative h-dvh flex justify-center items-center">
        <motion.div
          initial={false}         // disable auto initial
          animate={controls}
          className="relative h-[300px] flex justify-between"
        >
          {showText && (
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
              className="absolute z-[99] text-[#C40D2E] font-bold text-xl text-center top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              404 <br /> NOT FOUND
            </motion.div>
          )}
          {/* Left half */}
          <div className="h-full w-[67px] md:w-[134px] flex justify-center items-center">
            <img
              src={half_logo}
              className="w-full h-full mt-2.5 object-contain rotate-180"
              alt="Left half logo"
            />
          </div>
          {/* Right half */}
          <div className="h-full w-[67px] md:w-[134px] flex justify-center items-center">
            <img
              src={half_logo}
              className="w-full h-full mb-2.5 object-contain"
              alt="Right half logo"
            />
          </div>
        </motion.div>
      </div>
    </Layout>
  );
};

export default NotFound;
