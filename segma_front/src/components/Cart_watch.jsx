import {
  faMinus,
  faTimes,
  faPlus,
  faHeart as faSolidHeart,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useState } from "react";
import { useCart } from "../hooks/useCart";
import { formatCurrency } from "../utils/cartUtils";
import { motion } from "framer-motion";
import { faHeart as faRegularHeart } from "@fortawesome/free-regular-svg-icons";

const CartWatch = ({ id, title, ref: reference, img, price, quantity,stock }) => {
  const { removeItem, changeQuantity } = useCart();
  const [liked, setLiked] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div className="w-full relative p-6 border-b border-gray-100 flex flex-col md:flex-row items-center gap-4 hover:shadow-lg transition-shadow duration-300">
      <button
        type="button"
        onClick={() => setLiked(!liked)}
        onMouseEnter={() => !liked && setHovered(true)}
        onMouseLeave={() => setHovered(false)}>
        <FontAwesomeIcon
          icon={liked || hovered ? faSolidHeart : faRegularHeart}
          className="text-[#C40D2E] text-xl absolute top-0 rounded-full left-0 m-4 cursor-pointer"
        />
      </button>
      {/* Image */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ duration: 0.2 }}
        className="flex-shrink-0">
        <img
          src={img}
          alt={title}
          loading="lazy"
          className="w-24 h-24 object-cover rounded-md mx-auto"
        />
      </motion.div>

      {/* Details & Quantity */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ duration: 0.2 }}
        className="flex-grow flex flex-col gap-2 items-center md:items-start">
        <div className="w-full flex flex-col md:flex-row justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
          <p className="text-lg font-bold text-gray-900">
            {formatCurrency(price * quantity)}
          </p>
        </div>
        <p className="text-sm text-gray-500">Ref: {reference}</p>

        {/* Quantity Controls */}
        <div className="flex items-center space-x-2 mt-2">
          <button
            aria-label="Decrease quantity"
            className="w-8 h-8 flex items-center justify-center border rounded-md hover:bg-gray-100"
            onClick={() => quantity > 1 && changeQuantity(id, quantity - 1)}>
            <FontAwesomeIcon icon={faMinus} />
          </button>

          <span className="w-8 text-center font-medium text-gray-700">
            {quantity}
          </span>

          <button
            aria-label="Increase quantity"
            className="w-8 h-8 flex items-center justify-center border rounded-md hover:bg-gray-100"
            onClick={() => quantity < stock &&changeQuantity(id, quantity + 1)}>
            <FontAwesomeIcon icon={faPlus} />
          </button>
        </div>
      </motion.div>

      {/* Remove Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ duration: 0.2 }}
        aria-label="Remove item"
        onClick={() => removeItem(id)}
        className="mt-4 lg:mt-0 lg:ml-4 flex-shrink-0 w-8 h-8 flex items-center justify-center border border-gray-300 rounded-full hover:bg-[#C40D2E] hover:text-white transition-colors duration-200">
        <FontAwesomeIcon icon={faTimes} />
      </motion.button>
    </div>
  );
};

export default React.memo(CartWatch);
