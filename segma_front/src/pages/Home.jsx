import React, { useEffect } from "react";
import Layout from "../components/Layout";
import PageMeta from "../components/PageMeta";
import "./Home.css";
import HeroSlider from "../components/HeroSlider";
import RolexHome from "../components/RolexHome";
import FeaturesHome from "../components/FeaturesHome";
import HorizontalSection from "./HorizontalSection";
import { useWatch } from "../hooks/useWatch";
import ChatBox from "../components/ChatBox";
import { useAuction } from "../hooks/useAuction";
function Home() {
  const { exclusiveWatchesFetched, newWatchesFetched, watches } = useWatch();
  const {topAuctions} = useAuction();
  useEffect(() => {
    exclusiveWatchesFetched();
    newWatchesFetched();

    const disableMiddleClickScroll = (event) => {
      if (event.button === 1) {
        event.preventDefault();
      }
    };

    window.addEventListener("mousedown", disableMiddleClickScroll);

    return () => {
      window.removeEventListener("mousedown", disableMiddleClickScroll);
    };
  }, []);

  return (
    <Layout>
      <PageMeta
        title="Luxury Watch Marketplace"
        description="Discover and bid on the world's finest luxury timepieces. Exclusive collections, live auctions, and certified watches — only on SEGMA."
      />
      <div id="container__horizontal">
        <div
          className=" h-[100vh] bg-[#F5F5F5] md:mt-0 mt-4"
          id="hero-section">
          <HeroSlider />
        </div>

        <div
          className="bg-[#F5F5F5] min-h-[100vh] h-auto flex items-center gap-8 justify-center flex-wrap py-10 md:py-0"
          id="model__section">
          <RolexHome />
        </div>

        <HorizontalSection dataWatch={watches} dataAuction={topAuctions} />
      </div>

      <FeaturesHome />
      <ChatBox />
    </Layout>
  );
}

export default Home;
