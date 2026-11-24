import React from "react";
import { formatCurrency } from "../utils/cartUtils";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { showAuthGate } from "../utils/authGate";

const Cart_Summary = ({ subTotal }) => {
  const navigate = useNavigate();
  const authUser = useSelector((s) => s.user?.user);

  const handleProceedToPayment = () => {
    if (!authUser) {
      showAuthGate("Sign in to complete your purchase.");
      return;
    }
    navigate("/payment", {
      state: {
        amount: subTotal + subTotal * 0.2,
        currency: "USD"
      }
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="w-full h-[400px] flex flex-col justify-between p-6 bg-white"
    >
      <h3 className="text-[18px] font-semibold">Summary</h3>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="h-[165px] flex flex-col justify-between"
      >
        <div className="w-full h-[24px] flex items-center justify-between text-[16px]">
          <span>Subtotal</span>
          <span>{formatCurrency(subTotal)}</span>
        </div>
        <div className="w-full h-[24px] flex items-center justify-between text-[16px]">
          <span>Shipping</span>
          <span>Free</span>
        </div>
        <div className="w-full h-[24px] flex items-center justify-between text-[16px]">
          <span>{"VAT (20%)"}</span>
          <span>{formatCurrency(subTotal * 0.2)}</span>
        </div>
        <div className="w-full h-[45px] flex items-end justify-between border-t-2 border-[#d3dae0] pt-2">
          <span className="text-lg font-semibold">Total</span>
          <span className="text-lg font-semibold">
            {formatCurrency(subTotal + subTotal * 0.2)}
          </span>
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="w-full h-[48px] flex items-center gap-2"
      >
        <input
          type="text"
          className="h-[42px] flex-grow min-w-0 py-2 px-4 border-2 border-[#D1D5DB] focus:outline-0 focus:border-[#C40D2E] rounded-sm text-[#6B7280]"
          placeholder="Promo code"
        />
        <button
          type="button"
          className="w-[100px] h-[42px] flex-none bg-[#C40D2E] text-white cursor-pointer"
        >
          Apply
        </button>
      </motion.div>

      {/* ✅ This is the working navigation button */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        type="button"
        onClick={handleProceedToPayment}
        className="w-full h-[48px] bg-[#C40D2E] text-white cursor-pointer mt-2"
      >
        Proceed to payment
      </motion.button>
    </motion.div>
  );
};

export default Cart_Summary;
