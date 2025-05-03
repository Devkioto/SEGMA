import React, { useEffect, useState } from "react";
import Lenis from "@studio-freight/lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Layout from "../components/Layout";
import "./Home.css";
import { Link } from "react-router-dom";
import Watch from "../components/Watch";
import Watchbit from "../components/Watchbit";
import { getAllWatches } from "../services/watchApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBellConcierge, faCrown, faShieldHalved, faTruckFast } from "@fortawesome/free-solid-svg-icons";
import { motion } from "framer-motion";
import ScrollVedio from "../components/ScrollVedio";
import RolexHome from "../components/RolexHome";
import FeaturesHome from "../components/FeaturesHome";

function Home() {
  const [dataWatch, setDataWatch] = useState([]);

  useEffect(() => {
    // Fetch watches from API
    getAllWatches()
      .then((res) => {
        setDataWatch(res.data);
        // console.log("Fetched Watches:", res.data); //? Debug
      })
      .catch((err) => {
        console.error("Failed to fetch watches:", err);
      });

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

        <div className="bg-[#F5F5F5] h-[100vh] flex items-center gap-8 justify-center flex-wrap" id="model__section">
          {/*//! <RolexHome /> */}
          <RolexHome />
        </div>
          {/*//! Horizontale   */}

        <section id="horizontal" className="section">
          <div className="content content_1">
            <Watch
              WatchList={dataWatch}
              subtitle="Featured Collections"
              title="Exclusive"
            />
          </div>
          <div className="content">
            <Watch
              WatchList={dataWatch}
              subtitle="Nouveautés"
              title="New Arrivals"
            />
          </div>
          <div className="content">
            <Watchbit
              WatchList={dataWatch}
              title="Exclusive Auctions"
              subtitle="Limited Edition Watches"
            />
          </div>
        </section>
      </div>

    {/*//! Features Home */}
      <FeaturesHome />
    </Layout>
  );
}

export default Home;
