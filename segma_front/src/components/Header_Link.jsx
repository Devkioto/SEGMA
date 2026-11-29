import { Link, useLocation } from "react-router-dom";

/**
 * Centre navbar link. One underline (CSS, see Header.css .mainLink) that grows
 * on hover and stays under the current section — including sub-pages such as
 * /auctions/5. `plain` turns the underline off (used for the logo).
 */
const Header_Link = ({ children, linkTo, plain = false, label }) => {
  const { pathname } = useLocation();
  const isActive =
    linkTo === "/" ? pathname === "/" : pathname === linkTo || pathname.startsWith(`${linkTo}/`);

  return (
    <li className={plain ? "relative" : "mainLink relative"}>
      <Link
        to={linkTo}
        aria-label={label}
        aria-current={isActive ? "page" : undefined}
        className={`relative inline-block px-1 text-base transition-opacity hover:opacity-90 ${
          isActive && !plain ? "is-active" : ""
        }`}>
        {children}
      </Link>
    </li>
  );
};

export default Header_Link;
