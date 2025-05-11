import React, { useState } from "react";
import Layout from "../components/Layout";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { forgetMypassword } from "../services/authApi";
import useFeedback from "../hooks/useFeedback";

const ForgetPassword = () => {
  const [email, setEmail] = useState("");
  const { triggerFeedback } = useFeedback();
  const [serving, setServing] = useState(false);
  const handleForgetPassword = async (e) => {
    e.preventDefault();
    setServing(true);
    triggerFeedback({
      message: "Please wait...",
      type: "info",
    });
    try {
      const res = await forgetMypassword(email);
      if (res.status === 200) {
        triggerFeedback({ message: res.data.status });
      }
    } catch (error) {
      console.error("Error resetting password:", error);
      if (error.response && error.response.status === 403) {
        triggerFeedback({
          message: "Please log out to reset your password.",
          type: "error",
        });
      } else {
        triggerFeedback({
          message: error.message || "An unexpected error occurred.",
          type: "error",
        });
      }
    } finally {
      setServing(false);
    }
  };
  return (
    <Layout>
      <div className="h-dvh flex flex-col justify-center items-center">
        <motion.img
          src="/segma.svg"
          alt=""
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        />
        <motion.h1
          className="text-3xl font-bold text-center mt-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}>
          Forgot Password
        </motion.h1>
        <motion.form
          className="w-full md:w-1/4 flex flex-col items-center mt-5 p-5"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}>
          <motion.input
            type="email"
            placeholder="Email"
            className="w-full p-3 mb-4 border border-gray-300 rounded bg-gray-100 focus:outline-none focus:ring-2 focus:ring-red-400"
            required
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            onChange={(e) => setEmail(e.target.value)}
          />

          <motion.button
            type="submit"
            className="mt-6 w-full py-3 border border-gray-400 hover:bg-gray-100 hover:text-[#CD402E] hover:border-[#C40D2E] transition rounded text-gray-800 cursor-pointer"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 1 }}
            onClick={handleForgetPassword}>
            continue <FontAwesomeIcon icon={faArrowRight} />
          </motion.button>
        </motion.form>
      </div>
    </Layout>
  );
};

export default ForgetPassword;
