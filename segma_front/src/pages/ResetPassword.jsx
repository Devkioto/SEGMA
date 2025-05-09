import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { restMyPassword } from "../services/authApi";

const ResetPassword = () => {
  const [payload, setPayload] = useState({
    token: "",
    email: "",
    password: "",
    password_confirmation: "",
  });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const token = window.location.pathname.split("/").pop();
    setPayload((prev) => ({ ...prev, token }));

    const params = new URLSearchParams(location.search);
    const email = params.get("email");

    if (email) {
      setPayload((prev) => ({ ...prev, email }));
    }
  }, [location]);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await restMyPassword(payload);

      const { already_logged_in } = res.data;

      if (already_logged_in) {
        navigate("/");
      } else {
        navigate("/login");//pending modification
      }
    } catch (error) {
      console.error("Error resetting password:", error);
      alert("Failed to reset password. Please try again.");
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
          Reset Password
        </motion.h1>
        <motion.form
          className="w-full md:w-1/4 flex flex-col items-center mt-5 p-5"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}>
          <motion.input
            type="email"
            placeholder="Email"
            hidden
            className="border border-gray-300 rounded p-2 mb-4"
            required
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          />
          <motion.input
            type="password"
            placeholder="New Password"
            className="w-full p-3 mb-4 border border-gray-300 rounded bg-gray-100 focus:outline-none focus:ring-2 focus:ring-red-400"
            required
            value={payload.password}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            onChange={(e) =>
              setPayload((prev) => ({ ...prev, password: e.target.value }))
            }
          />
          <motion.input
            type="password"
            placeholder="Confirm Password"
            className="w-full p-3 mb-4 border border-gray-300 rounded bg-gray-100 focus:outline-none focus:ring-2 focus:ring-red-400"
            required
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            onChange={(e) =>
              setPayload((prev) => ({
                ...prev,
                password_confirmation: e.target.value,
              }))
            }
          />
          <motion.button
            type="submit"
            className="mt-6 w-full py-3 border border-gray-400 hover:bg-gray-100 transition rounded text-gray-800 cursor-pointer"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 1 }}
            onClick={handleResetPassword}>
            Reset Password
          </motion.button>
        </motion.form>
      </div>
    </Layout>
  );
};

export default ResetPassword;
