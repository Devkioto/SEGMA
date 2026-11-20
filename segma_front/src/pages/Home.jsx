import React, { useEffect } from "react";
import Layout from "../components/Layout";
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
      <div id="container__horizontal">
        <div
          className=" h-[100vh] bg-[#F5F5F5] md:mt-0 mt-4"
          id="hero    section">
          <HeroSlider />
        </div>

        <div
          className="bg-[#F5F5F5] h-[100vh] flex items-center gap-8 justify-center flex-wrap"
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
