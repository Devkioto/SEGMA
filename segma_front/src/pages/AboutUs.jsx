import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import PageMeta from "../components/PageMeta";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const AboutUs = () => {
  const fullText = `Welcome to SEGMA, a curated platform for passionate collectors and luxury watch enthusiasts. We specialize in offering a selection of rare timepieces, iconic classics, and modern masterpieces — whether you're looking to buy, sell, or participate in exclusive auctions. At SEGMA, every watch tells a story. We bring together a global community of individuals who appreciate craftsmanship, rarity, and timeless design.`;

  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let currentIndex = 0;
    const interval = setInterval(() => {
      setDisplayedText(fullText.slice(0, currentIndex + 1));
      currentIndex++;
      if (currentIndex >= fullText.length) clearInterval(interval);
    }, 10);
    return () => clearInterval(interval);
  }, []);

  return (
    <Layout>
      <PageMeta title="About Us" description="Learn about SEGMA — our story, our team, and our passion for luxury timepieces." />
      <div className="relative h-full  top-14">
        {/* <h1 className="text-2xl mt-20 font-bold text-[#C40D2E] text-center">
          About us
        </h1> */}

        <section className="h-dvh relative flex items-center justify-between px-8 py-2 bg-gray-50 overflow-hidden">
       
          {/* Animated Text Content */}
          <motion.div
            className="z-10 max-w-xl"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}>
            <h2 className="text-4xl font-bold text-[#C40D2E] mb-6">
              Who We Are
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed whitespace-pre-line">
              {displayedText}
              <span className="animate-pulse">|</span>
            </p>
          </motion.div>

          {/* Spinning Logo */}
          <motion.img
            src="/segma.svg"
            alt="Spinning Logo"
            className="absolute w-[500px] sm:w-[400px] md:w-[450px] lg:w-[500px] right-[-140px] top-1/3 pointer-events-none hidden sm:block"
            style={{ transform: "translateY(-33.33%)" }}
            initial={{ opacity: 0.3, rotate: 0 }}
            animate={{ opacity: 0.9, rotate: 360 }}
            transition={{
              opacity: { duration: 2, ease: "easeOut" },
              rotate: { repeat: Infinity, duration: 60, ease: "linear" },
            }}
          />
        </section>

        {/* Stats row */}
        <section className="bg-white py-16 px-8">
          <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "500+", label: "Timepieces Listed" },
              { value: "12K+", label: "Collectors Worldwide" },
              { value: "98%", label: "Satisfaction Rate" },
              { value: "24/7", label: "Expert Support" },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <p className="text-4xl font-bold text-[#C40D2E]">{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Values */}
        <section className="bg-gray-50 py-16 px-8">
          <div className="max-w-4xl mx-auto">
            <motion.h2
              className="text-3xl font-bold text-center mb-12"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
            >
              What We Stand For
            </motion.h2>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                { title: "Authenticity", desc: "Every watch listed on SEGMA is verified by our team of horological experts before it reaches a buyer." },
                { title: "Community", desc: "We believe collecting is better together. Our platform connects enthusiasts across the globe." },
                { title: "Transparency", desc: "Clear pricing, honest histories, and real-time auctions — no hidden fees, no surprises." },
              ].map((val) => (
                <motion.div
                  key={val.title}
                  className="bg-white rounded-lg p-6 shadow-sm"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="w-8 h-1 bg-[#C40D2E] mb-4 rounded" />
                  <h3 className="text-lg font-bold mb-2">{val.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{val.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-black py-20 px-8 text-center text-white">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-4"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            Ready to find your next timepiece?
          </motion.h2>
          <motion.p
            className="text-gray-400 mb-8 max-w-md mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            Browse our curated catalogue or join a live auction today.
          </motion.p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link
              to="/catalogue"
              className="px-8 py-3 bg-[#C40D2E] text-white rounded-md font-semibold hover:bg-[#a00b26] transition-colors"
            >
              Browse Catalogue
            </Link>
            <Link
              to="/auctions"
              className="px-8 py-3 border border-white text-white rounded-md font-semibold hover:bg-white hover:text-black transition-colors"
            >
              Live Auctions
            </Link>
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default AboutUs;
