import { faMinus, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import { useCart } from "../hooks/useCart";

const Cart_watch = ({ id, title, ref, img, price, quantity }) => {
  const { removeItem, changeQuantity } = useCart();

  return (
    <div className="w-full h-[148px] p-6 border-b-4 border-b-[#F9FAFB] flex items-center gap-3 shadow-sm hover:scale-[101%] transition-transform duration-300 ease-in-out">
      <img
        className="w-[96px] aspect-square object-cover object-center"
        src={img}
        loading="lazy"
        alt="watch"
      />

      <div className="h-full grow flex flex-col">
        <h3 className="text-[18px] font-semibold">{title}</h3>
        <p className="text-[#6B7280]">Réf {ref}</p>

        <div className="h-[44px] flex items-center gap-2">
          <div className="w-[112px] h-full flex items-center border-2 border-[#D1D5DB] rounded-md">
            <button
              className="w-[32px] h-[32px] cursor-pointer hover:text-[#C40D2E]"
              type="button"
              onClick={() => {
                if (quantity > 1) {
                  changeQuantity(id, quantity - 1);
                }
              }}>
              <FontAwesomeIcon icon={faMinus} />
            </button>

            <div className="w-[42px] h-[42px] flex justify-center items-center border-2 border-[#6B7280] font-semibold">
              {quantity}
            </div>

            <button
              className="w-[32px] h-[32px] cursor-pointer hover:text-[#C40D2E]"
              type="button"
              onClick={() => changeQuantity(id, quantity + 1)}>
              <FontAwesomeIcon icon={faPlus} />
            </button>
          </div>

          <p className="font-semibold">${price * quantity}</p>
        </div>
      </div>

      <button
        className="text-[#9CA3AF] hover:text-[#C40D2E] cursor-pointer"
        onClick={() => removeItem(id)}>
        <FontAwesomeIcon icon={faTrash} />
      </button>
    </div>
  );
};

export default Cart_watch;
