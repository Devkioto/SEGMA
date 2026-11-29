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
import { useDashboard } from "../hooks/useDashboard";

const CartWatch = ({ watch }) => {
  const { removeItem, changeQuantity } = useCart();

  const [hovered, setHovered] = useState(false);
  const { isFavorite, toggleItem } = useDashboard();

  const handleLike = () => {
    toggleItem(watch);
  };

  const liked = isFavorite(watch.id);

  return (
    <div className="w-full relative p-6 border-b border-gray-100 flex flex-col md:flex-row items-center gap-4 hover:shadow-lg transition-shadow duration-300">
      <button
        type="button"
        onClick={handleLike}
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
          src={watch.main_img}
          alt={watch.title}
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
          <h3 className="text-lg font-semibold text-gray-800">{watch.title}</h3>
          <p className="text-lg font-bold text-gray-900">
            {formatCurrency(watch.price * watch.quantity)}
          </p>
        </div>
        {watch.technical_data?.reference && (
          <p className="text-sm text-gray-500">Ref: {watch.technical_data.reference}</p>
        )}
        {/* Strap chosen on the watch page */}
        {watch.selected_strap && (
          <p className="flex items-center gap-2 text-sm text-gray-600">
            {watch.selected_strap.image && (
              <img src={watch.selected_strap.image} alt="" className="h-8 w-6 object-contain" />
            )}
            <span>
              Strap: <span className="font-medium text-gray-800">{watch.selected_strap.description || watch.selected_strap.name}</span>
            </span>
          </p>
        )}

        {/* Quantity Controls */}
        <div className="flex items-center space-x-2 mt-2">
          <button
            aria-label="Decrease quantity"
            className="w-8 h-8 flex items-center justify-center border rounded-md hover:bg-gray-100"
            onClick={() =>
              watch.quantity > 1 && changeQuantity(watch.id, watch.quantity - 1)
            }>
            <FontAwesomeIcon icon={faMinus} />
          </button>

          <span className="w-8 text-center font-medium text-gray-700">
            {watch.quantity}
          </span>

          <button
            aria-label="Increase quantity"
            className="w-8 h-8 flex items-center justify-center border rounded-md hover:bg-gray-100"
            onClick={() =>
              watch.quantity < watch.stock &&
              changeQuantity(watch.id, watch.quantity + 1)
            }>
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
        onClick={() => removeItem(watch.id)}
        className="mt-4 lg:mt-0 lg:ml-4 flex-shrink-0 w-8 h-8 flex items-center justify-center border border-gray-300 rounded-full hover:bg-[#C40D2E] hover:text-white transition-colors duration-200">
        <FontAwesomeIcon icon={faTimes} />
      </motion.button>
    </div>
  );
};

export default React.memo(CartWatch);
