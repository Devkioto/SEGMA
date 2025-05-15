import React from "react";
import Layout from "../components/Layout";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCartShopping,
} from "@fortawesome/free-solid-svg-icons";
import Cart_Summary from "../components/Cart_Summary";
import { useCart } from "../hooks/useCart";
import Loading from "../components/Loading";
import Cart_watch from "../components/Cart_watch";
import { motion } from "framer-motion";
import { getImage } from "../utils/imgUtils";
import segma_error from "/segma_icons/error-segma.svg";

const Cart = () => {
  const { items, loading, error, total, clearAll } = useCart();
  if (loading) {
    return (
      <Layout>
        <div className="w-full h-full flex justify-center items-center">
          <div className="text-lg text-gray-500 animate-pulse">
            <Loading />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="h-full relative p-8 top-14">
        <div className="w-full flex flex-col items-start gap-2 mb-8 ">
          <Link
            to="/catalogue"
            className="hover:text-[#C40D2E] flex items-center gap-2">
            <FontAwesomeIcon icon={faArrowLeft} />
            Discover More Lux Items
          </Link>

          <h1 className="text-2xl font-bold">
            My Cart{" ("}
            <span className="text-[#C40D2E]">{items.length}</span>{" "}
            {items.length === 1 ? "item" : "items)"}
          </h1>
        </div>
        <div className="w-full min-h-[700px] mb-8 flex flex-col lg:flex-row gap-6">
          <div className="w-full lg:w-2/3 mb-5 flex flex-col bg-white gap-0.5 overflow-hidden">
            {error ? (
              <div className="w-full h-full p-8 flex flex-col items-center justify-center text-[#6B7280]">
                <img
                  src={segma_error}
                  alt="segma_error"
                  className="w-[40px] "
                />
                <div className="mt-2 text-2xl text-[#C40D2E] animate-pulse">
                  <p>Oops time out: {error}</p>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="w-full h-full p-8 flex flex-col items-center justify-center text-[#6B7280]">
                <FontAwesomeIcon
                  icon={faCartShopping}
                  size="3x"
                  className="mb-4 text-[#C40D2E]"
                />
                <p className="md:text-xl font-semibold">Your cart is empty</p>
                <Link
                  to="/catalogue"
                  className="mt-4 text-[#C40D2E] underline hover:opacity-80">
                  Start Shopping
                </Link>
              </div>
            ) : (
              items.map((item) => {
                return (
                  <Cart_watch
                    key={item.id}
                    id={item.id}
                    title={item.title}
                    ref={item.technical_data.reference}
                    price={item.price}
                    quantity={item.quantity}
                    stock={item.stock}
                    img={item.main_img}
                  />
                );
              })
            )}
          </div>
          {/* Just before the Cart_Summary */}

          <div className="w-full lg:w-1/3 h-full">
            {items.length > 0 && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.6 }}
                aria-label="Clear cart"
                onClick={clearAll}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                className="w-full mb-4 py-2 text-center text-[#C40D2E] border border-[#C40D2E] rounded-xs hover:bg-[#C40D2E] hover:text-white transition-colors duration-300">
                Clear Cart
              </motion.button>
            )}
            <Cart_Summary subTotal={total} />
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Cart;
