import React from "react";
import useFeedback from "../hooks/useFeedback";
import { motion } from "framer-motion";

const Feedback = () => {
  const { message, visible, type } = useFeedback();
  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="h-dvh   fixed justify-center  flex items-center bg-[rgb(0,0,0,0.3)] bg-opacity-30  top-0 left-0 right-0 z-100 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.8 }}
        transition={{ duration: 0.5 }}
        className="w-sm h-44 bg-white bg-opacity-80 border border-gray-300 rounded-lg shadow-md flex flex-col items-center justify-center gap-2 p-4"
      >
        <img src="/segma.svg" alt="segam_logo" />
        <div
          className={`ml-4 text-center text-sm ${
            type === "success"
              ? "text-green-600"
              : type === "error"
              ? "text-[#C40D2E]"
              : "text-gray-800"
          }`}
        >
          {message}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Feedback;
