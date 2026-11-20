import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGoogle, faFacebookF } from "@fortawesome/free-brands-svg-icons";
import { subscribeToAuthGate } from "../utils/authGate";

const REASON_COPY = {
  like:    "to like posts and show your appreciation",
  comment: "to join the conversation and leave a comment",
  bid:     "to place bids on exclusive timepieces",
  reply:   "to reply to comments",
  post:    "to share your watch with the community",
  default: "to access this feature",
};

export default function AuthGateModal() {
  const [visible, setVisible] = useState(false);
  const [reason, setReason]   = useState("");

  useEffect(() => {
    return subscribeToAuthGate((r) => {
      setReason(r || "default");
      setVisible(true);
    });
  }, []);

  const apiUrl  = import.meta.env.VITE_API_URL;
  const copy    = REASON_COPY[reason] || REASON_COPY.default;

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setVisible(false)}
          />

          {/* Card */}
          <div className="fixed inset-0 z-[201] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              className="pointer-events-auto w-full max-w-md bg-[#0e0e0e] rounded-3xl overflow-hidden shadow-[0_0_80px_rgba(196,13,46,0.15)]"
              initial={{ opacity: 0, scale: 0.88, y: 32 }}
              animate={{ opacity: 1, scale: 1,    y: 0  }}
              exit={{    opacity: 0, scale: 0.88, y: 32 }}
              transition={{ type: "spring", stiffness: 340, damping: 28 }}
            >
              {/* Decorative top */}
              <div className="relative h-36 bg-black overflow-hidden flex items-center justify-center">
                {/* Concentric rings — watch-face motif */}
                {[120, 90, 65, 44].map((r, i) => (
                  <div
                    key={i}
                    className="absolute rounded-full border border-white/[0.06]"
                    style={{ width: r * 2, height: r * 2 }}
                  />
                ))}
                {/* Red glow */}
                <div className="absolute w-32 h-32 bg-[#C40D2E]/25 rounded-full blur-2xl" />
                {/* Center dot */}
                <div className="relative w-10 h-10 rounded-full bg-[#C40D2E] flex items-center justify-center shadow-[0_0_24px_rgba(196,13,46,0.6)]">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                {/* Close */}
                <button
                  onClick={() => setVisible(false)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/40 hover:text-white flex items-center justify-center transition-all"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="px-8 pb-8 pt-6 flex flex-col gap-5">
                <div className="text-center space-y-1.5">
                  <p className="text-[10px] font-bold tracking-[4px] uppercase text-[#C40D2E]">SEGMA</p>
                  <h2 className="text-2xl font-bold text-white leading-snug">
                    Join the<br />Collector's Circle
                  </h2>
                  <p className="text-sm text-white/40 leading-relaxed">
                    Sign in {copy}.
                  </p>
                </div>

                {/* Social buttons */}
                <div className="flex flex-col gap-3">
                  <a
                    href={`${apiUrl}/login/google`}
                    className="flex items-center gap-3 px-5 py-3.5 bg-white hover:bg-gray-100 rounded-xl transition-colors group"
                  >
                    <FontAwesomeIcon icon={faGoogle} className="text-[#EA4335] text-lg flex-shrink-0" />
                    <span className="flex-1 text-center text-sm font-semibold text-gray-800">Continue with Google</span>
                  </a>

                  <a
                    href={`${apiUrl}/login/facebook`}
                    className="flex items-center gap-3 px-5 py-3.5 bg-[#1877F2] hover:bg-[#166fe5] rounded-xl transition-colors"
                  >
                    <FontAwesomeIcon icon={faFacebookF} className="text-white text-lg flex-shrink-0" />
                    <span className="flex-1 text-center text-sm font-semibold text-white">Continue with Facebook</span>
                  </a>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-white/8" />
                  <span className="text-xs text-white/25 uppercase tracking-widest">or</span>
                  <div className="flex-1 h-px bg-white/8" />
                </div>

                {/* Email login link */}
                <Link
                  to="/login"
                  onClick={() => setVisible(false)}
                  className="w-full py-3 rounded-xl border border-white/10 text-white/60 hover:text-white hover:border-white/25 transition-all text-sm font-medium text-center"
                >
                  Continue with Email
                </Link>

                {/* Sign up */}
                <p className="text-center text-xs text-white/25">
                  New to SEGMA?{" "}
                  <Link to="/signup" onClick={() => setVisible(false)} className="text-[#C40D2E] hover:text-[#e01035] font-semibold transition-colors">
                    Create an account
                  </Link>
                </p>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
