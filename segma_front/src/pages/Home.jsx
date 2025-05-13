import React, { useEffect, useState } from "react";
import Lenis from "@studio-freight/lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Layout from "../components/Layout";
import "./Home.css";
import ScrollVedio from "../components/ScrollVedio";
import RolexHome from "../components/RolexHome";
import FeaturesHome from "../components/FeaturesHome";
import HorizontalSection from "./HorizontalSection";
import { useWatch } from "../hooks/useWatch";
function Home() {
  const [dataWatch, setDataWatch] = useState([]);
  const { exclusiveWatchesFetched, newWatchesFetched, watches } = useWatch();
  useEffect(() => {
    exclusiveWatchesFetched();
    newWatchesFetched();
    // Initialize Lenis for smooth scrolling
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      smoothTouch: true,
    });

    function animate(time) {
      lenis.raf(time);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    // Initialize GSAP ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    const contents = gsap.utils.toArray("#horizontal .content");
    const horizontal = document.getElementById("horizontal");
    if (horizontal && contents.length > 0) {
      horizontal.style.width = `${100 * contents.length}vw`;

      gsap.to(contents, {
        xPercent: -100 * (contents.length - 1),
        ease: "none",
        scrollTrigger: {
          trigger: "#horizontal",
          pin: true,
          scrub: 0.3,
          snap: 1 / (contents.length - 1),
          start: "top top",
          end: () => `+=${window.innerWidth * contents.length}`,
        },
      });
    }

    const disableMiddleClickScroll = (event) => {
      if (event.button === 1) {
        event.preventDefault();
      }
    };

    window.addEventListener("mousedown", disableMiddleClickScroll);

    return () => {
      window.removeEventListener("mousedown", disableMiddleClickScroll);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      lenis.destroy();
    };
  }, []);

  return (
    <Layout>
      <div id="container__horizontal">
        <div className=" h-[100vh]   section">
          <ScrollVedio />
        </div>

        <div
          className="bg-[#F5F5F5] h-[100vh] flex items-center gap-8 justify-center flex-wrap"
          id="model__section">
          {/*//! <RolexHome /> */}
          <RolexHome />
        </div>
        {/*//! Horizontale   */}

        <HorizontalSection dataWatch={watches} />
      </div>

      {/*//! Features Home */}
      <FeaturesHome />
    </Layout>
  );
}

export default Home;
