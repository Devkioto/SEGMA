import React from "react";
import Header from "./Header";
import Footer from "./Footer";
import RouteScrollHandler from "./RouteScrollHandler";

function Layout({ children }) {
  return (
    <div className="grid grid-cols-1 grid-rows-[auto_1fr_auto] font-family-['--site-font'] bg-[#F9FAFB]">
      <RouteScrollHandler toggle={true} />
      <Header />
      <main className=" overflow-hidden">{children}</main>

      <Footer />
    </div>
  );
}

export default Layout;
 