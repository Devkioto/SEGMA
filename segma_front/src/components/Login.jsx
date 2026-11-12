import React, { useState } from "react";
import Layout from "./Layout";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFacebookF, faGoogle } from "@fortawesome/free-brands-svg-icons";
import { useUser } from "../hooks/useUser";
import { login } from "../services/authApi";
import { useDispatch } from "react-redux";
import { loginUser } from "../features/auth/authSlice";
import useFeedback from "../hooks/useFeedback";
import { logger } from "../utils/loggingService";
function Login() {
  const segma_api_url = import.meta.env.VITE_API_URL;
  const [user, setuser] = useState({ email: "", password: "", remember: false });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { triggerFeedback } = useFeedback();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const result = await dispatch(loginUser(user)).unwrap();
      if (result?.user) {
        navigate("/myprofile", { replace: true });
      }
    } catch (err) {
      logger.error("Login error", err);
      const status = err?.response?.status || err?.status;
      if (status === 422) {
        triggerFeedback({
          message: "Invalid credentials. Please try again.",
          type: "error",
        });
      } else if (status === 403) {
        triggerFeedback({
          message: "You are already logged in.",
          type: "error",
        });
      } else
        triggerFeedback({
          message: err.message || "An unexpected error occurred.",
          type: "error",
        });
    }
  };

  return (
    <Layout>
      <motion.div
        className="flex flex-col items-center min-h-[100vh] bg-white font-sans pt-12"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}>
        <h1 className="text-[36px]  text-[#C6002F] mt-18 tracking-[0.2em]">
          MY SEGMA
        </h1>

        <div className="flex flex-col md:flex-row justify-center mt-12 w-11/12 max-w-5xl">
          <motion.div
            className="flex-1 p-6"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}>
            <h2 className="text-lg font-semibold text-gray-800 mb-6">
              I HAVE AN ACCOUNT
            </h2>

            <form className="flex flex-col gap-4">
              <div className="flex flex-col">
                <label htmlFor="email" className="text-sm text-gray-600 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  id="email"
                  autoComplete="username"
                  value={user.email}
                  onChange={(e) => setuser({ ...user, email: e.target.value })}
                  placeholder="Enter your email"
                  className="p-3 border border-gray-300 rounded bg-gray-100 focus:outline-none focus:ring-2 focus:ring-red-400"
                />
              </div>

              <div className="flex flex-col">
                <label
                  htmlFor="password"
                  className="text-sm text-gray-600 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  id="password"
                  autoComplete="current-password"
                  value={user.password}
                  onChange={(e) =>
                    setuser({ ...user, password: e.target.value })
                  }
                  placeholder="Enter your password"
                  className="p-3 border border-gray-300 rounded bg-gray-100 focus:outline-none focus:ring-2 focus:ring-red-400"
                />
              </div>
              
              <div className="flex items-center gap-2">
                 <input
                  type="checkbox"
                  id="remember-me"
                  checked={user.remember}
                  onChange={(e) =>
                    setuser({ ...user, remember: e.target.checked })
                  }
                  placeholder="Enter your password"
                  className="p-3 border border-gray-300 rounded bg-gray-100 focus:outline-none"
                />
                <label
                  htmlFor="password"
                  className="text-sm text-gray-600 mb-1">
                  Remember me
                </label>
               
              </div>
              <Link
                to="/forgot-password"
                className="text-sm text-gray-700 underline mt-2 w-max hover:text-[#C6002F] transition">
                Forgot Your Password?
              </Link>

              <button
                onClick={handleLogin}
                type="button"
                className="mt-6 w-full py-3 border border-gray-400 hover:bg-gray-100 hover:text-[#C40D2E] hover:border-[#C40D2E] transition rounded text-gray-800 cursor-pointer">
                LOGIN
              </button>
            </form>
          </motion.div>

          {/* Sign Up Section */}
          <motion.div
            className="flex-1 p-6"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}>
            <h2 className="text-lg font-semibold text-gray-800 mb-6">
              I DON'T HAVE AN ACCOUNT
            </h2>

            <p className="text-gray-600 text-base mb-8">
              Create an account to benefit from our exclusive services and keep
              up to date with our latest publications.
            </p>

            <Link to="/signup">
              <h1 className="w-full py-3 border border-gray-400 hover:bg-gray-100 hover:text-[#C40D2E] hover:border-[#C40D2E] transition rounded text-gray-800 text-center">
                SIGN UP
              </h1>
            </Link>
            <div className="flex gap-4 mt-4">
              <a href={`${segma_api_url}/login/google`} className="w-full">
                <button
                  type="button"
                  className="w-full py-3 border border-gray-400 hover:bg-gray-100 hover:text-[#C40D2E] hover:border-[#C40D2E] transition rounded text-gray-800 flex items-center justify-center gap-2 cursor-pointer">
                  <FontAwesomeIcon icon={faGoogle} />
                  Google
                </button>
              </a>

              <a href={`${segma_api_url}/login/facebook`} className="w-full">
                <button
                  type="button"
                  className="w-full py-3 border border-gray-400 hover:bg-gray-100  hover:text-[#C40D2E] hover:border-[#C40D2E] transition rounded text-gray-800 flex items-center justify-center gap-2 cursor-pointer">
                  <FontAwesomeIcon icon={faFacebookF} />
                  Facebook
                </button>
              </a>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </Layout>
  );
}

export default Login;
