import React from "react";
import { formatCurrency } from "../utils/formatCurrency";

const Cart_Summary = ({subTotal}) => {
return (
    <div className="w-full h-[400px] flex flex-col justify-between p-6 bg-white">
        <h3 className="text-[18px] font-semibold">Summary</h3>
        <div className="h-[165px] flex flex-col justify-between">
            <div className="w-full h-[24px] flex items-center justify-between text-[16px]">
                <span>Subtotal</span>
                {/* <span>$9,997.00</span> */}
                <span>{formatCurrency(subTotal)}</span>
            </div>
            <div className="w-full h-[24px] flex items-center justify-between text-[16px]">
                <span>Shipping</span>
                <span>Free</span>
            </div>
            <div className="w-full h-[24px] flex items-center justify-between text-[16px]">
                <span>{"VAT (20%)"}</span>
                <span>{formatCurrency(1999.40)}</span>
            </div>
            <div className="w-full h-[45px] flex items-end justify-between border-t-2 border-[#d3dae0] pt-2">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-lg font-semibold">{formatCurrency(subTotal+1999.40)}</span>
            </div>
        </div>
        <div className="w-full h-[48px] flex items-center gap-2">
            <input
                type="text"
                className="h-[42px] grow py-2 px-4 border-2 border-[#D1D5DB] focus:outline-0 focus:border-[#C40D2E] rounded-sm text-[#6B7280] "
                placeholder="Promo code"
            />
            <button
                type="button"
                className="w-[100px] h-[42px] flex-none bg-[#C40D2E] text-white cursor-pointer ">
                Apply
            </button>
        </div>
        <button
            type="button"
            className="w-full h-[48px] bg-[#C40D2E] text-white cursor-pointer">
            Proceed to payment
        </button>
    </div>
);
};

export default Cart_Summary;
