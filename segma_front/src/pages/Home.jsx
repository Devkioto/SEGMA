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
import RolexWatch from "../assets/images/RolexWatch.png";
import ScrollVedio from "../components/ScrollVedio";
function Home() {
  const [dataWatch, setDataWatch] = useState([]);

  useEffect(() => {
    // Fetch watches from API
    getAllWatches()
      .then((res) => {
        setDataWatch(res.data);
        // console.log("Fetched Watches:", res.data); //! Debug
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
          <div className="md:max-w-[500px]" id="model__section__second">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <p className="text-4xl rainbow-text font-bold pb-4">
                The Rolex Daytona Rainbow Rose Gold
              </p>
            </motion.div>
            <p className="mb-4">
              A bold blend of precision and flamboyance. Crafted in Everose
              gold, it stuns with a bezel set with rainbow-colored sapphires
              and diamond hour markers. A true collector’s dream, it merges
              iconic Daytona performance with dazzling, head-turning luxury.
            </p>
            <Link to="/model" aria-label="View the 3D model of Rolex Daytona">
              <div className="inline-block">
                <h2 className="text-1xl mb-4 text-[#C40D2E] border-[#C40D2E] hover:bg-[#C40D2E] hover:text-white transition duration-400 border-[2px] p-2 rounded-[10px]">
                  View 3D Model
                </h2>
              </div>
            </Link>
          </div>

          <motion.div
            initial={{ x: 50, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="md:max-w-[500px] align-center items-center flex flex-col user-select-none"
            id="model__section__first"
          >
            <img
              src={RolexWatch}
              alt="Rolex Watch"
              className="h-auto w-auto user-select-none"
              loading="lazy"
              width="500"
              height="500"
            />
          </motion.div>
        </div>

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

      <section
        id="features__bottom"
        className="h-[299px] w-full bg-[#ffffff] flex flex-wrap items-center justify-around"
      >
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faTruckFast} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Livraison Express</h1>
          <p>Livraison gratuite dans le monde entier</p>
        </div>
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faShieldHalved} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Garantie 5 Ans</h1>
          <p>Protection complète de votre investissement</p>
        </div>
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faCrown} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Authenticité Garantie</h1>
          <p>Certifié et garanti par nos experts</p>
        </div>
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faBellConcierge} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Service Client</h1>
          <p>Assistance personnalisée 24/7</p>
        </div>
      </section>
    </Layout>
  );
}

export default Home;
