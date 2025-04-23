import React from "react";
import { Link } from "react-router-dom";

const SideMenu_Link = ({ linkName, linkTo, linkKey }) => {
  return (
    <Link
      key={linkKey}
      to={linkTo}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className="hover:text-[#C40D2E] hover:transition-colors">
      {linkName}
    </Link>
  );
};

export default SideMenu_Link;
