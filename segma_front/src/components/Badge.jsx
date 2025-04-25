import React from "react";

const Badge = ({ num }) => {
  return (
    <div className="w-4 h-4 bg-[#C40D2E] absolute -right-1.5 -top-1.5  rounded-full border-2 flex items-center justify-center text-white text-xs font-semibold">
      {num}
    </div>
  );
};

export default Badge;
