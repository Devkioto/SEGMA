import { Link, useLocation } from "react-router-dom";

/**
 * Round icon link in the navbar (cart, profile). A real link (no nested
 * <button>), with an accessible label and a red active / hover state.
 */
const Header_IconLink = ({ linkTo = "#", label, children }) => {
  const { pathname } = useLocation();
  const isActive = pathname === linkTo;

  return (
    <Link
      to={linkTo}
      aria-label={label}
      aria-current={isActive ? "page" : undefined}
      className={`group relative flex h-8 w-8 flex-none items-center justify-center rounded-full text-base transition-colors duration-300 ${
        isActive ? "bg-[#C40D2E] text-white" : "text-[#C40D2E] hover:bg-[#C40D2E] hover:text-white"
      }`}>
      {children}
    </Link>
  );
};

export default Header_IconLink;
