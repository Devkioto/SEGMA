import React from "react";
import { Link, useLocation } from "react-router-dom";

const Header_IconLink = ({ linkTo = "#", children }) => {
  const location = useLocation();
  const isActive = location.pathname === linkTo;

  return (
    <Link
      to={linkTo}
      className={`h-[26px] w-[26px] flex-none  relative  text-base hover:bg-[#C40D2E] ${
        isActive ? "bg-[#C40D2E]" : ""
      } rounded-full transition-all duration-400`}>
      <button
        type="button"
        className={`h-full w-full  flex justify-center items-center text-[#C40D2E] cursor-pointer hover:text-white  ${
          isActive ? "text-white" : ""
        } transition-all duration-400`}>
        {children}
      </button>
    </Link>
  );
};

export default Header_IconLink;
