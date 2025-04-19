import React from "react";
import Layout from "../components/Layout";
import Cimg from "../assets/images/W11.png";
import Cart_watch from "../components/Cart_watch";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import Cart_Summary from "../components/Cart_Summary";

const Cart = () => {
  return (
    <Layout>
      <div className="relative p-8 top-14">
        <div className="w-full flex flex-col items-start gap-2 mb-8 ">
          <Link
            to="/catalogue"
            className="hover:text-[#C40D2E] flex items-center gap-2">
            <FontAwesomeIcon icon={faArrowLeft} />
            Discover More Lux Items
          </Link>
          <h1 className="text-2xl font-bold">My goods</h1>
        </div>
        <div className="w-full  mb-8 flex flex-col lg:flex-row gap-6">
          <div className="w-full lg:w-2/3 mb-5 flex flex-col bg-white gap-0.5 overflow-hidden">
            <Cart_watch
              title="Chronographe Classic"
              ref="CH-2023-001"
              price={2499}
              img={Cimg}
            />
            <Cart_watch
              title="Chronographe Classic"
              ref="CH-2023-001"
              price={2499}
              img={Cimg}
            />
            <Cart_watch
              title="Chronographe Classic"
              ref="CH-2023-001"
              price={2499}
              img={Cimg}
            />
            <Cart_watch
              title="Chronographe Classic"
              ref="CH-2023-001"
              price={2499}
              img={Cimg}
            />
          </div>
          {/* make it as component */}
          <div className="w-full lg:w-1/3 h-full">
            <Cart_Summary />
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Cart;
