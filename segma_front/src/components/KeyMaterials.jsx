import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import "./Keymaterials.css";
import { getCaseMaterials } from "../services/CaseMaterialsApi";

const fadeIn = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.8 } } };

function KeyMaterials({ caseMaterial }) {
  const [selectedId, setSelectedId] = useState(() => caseMaterial?.[0]?.id ?? null);
  const [materialDetails, setMaterialDetails] = useState([]);

  useEffect(() => {
    getCaseMaterials()
      .then((res) => setMaterialDetails(res.data ?? []))
      .catch(() => {});
  }, []);

  if (!caseMaterial || caseMaterial.length === 0 || materialDetails.length === 0) return null;

  const active = materialDetails.find((m) => m.id === selectedId);

  return (
    <section className="w-full my-12 md:my-20">
      <motion.div
        className="text-center mb-6 md:mb-10 px-4"
        variants={fadeIn}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#C40D2E] mb-1">Crafted With</p>
        <h2 className="text-2xl md:text-3xl font-semibold tracking-wide uppercase text-gray-800">
          Key Materials
        </h2>
      </motion.div>

      <div className="relative w-full bg-black overflow-hidden md:h-[560px]">
        {/* Image: banner on mobile, full background on desktop */}
        <div className="relative h-56 sm:h-72 md:absolute md:inset-0 md:h-full">
          {active?.image_path && (
            <motion.img
              key={active.id}
              src={active.image_path}
              alt={active.material}
              className="absolute inset-0 w-full h-full object-cover"
              variants={fadeIn}
              initial="hidden"
              animate="visible"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/20 to-black md:bg-gradient-to-r md:from-transparent md:via-black/50 md:to-black/95" />
        </div>

        {/* Content */}
        <div className="relative md:absolute md:inset-y-0 md:right-0 w-full md:w-1/2 flex flex-col px-5 md:px-12 pt-2 pb-8 md:py-14 text-white">
          <nav className="flex gap-2 overflow-x-auto pb-4 mb-5 border-b border-white/15 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex-shrink-0">
            {caseMaterial.map((cm) => {
              const label = materialDetails.find((m) => m.id === cm.id)?.material;
              if (!label) return null;
              return (
                <button
                  key={cm.id}
                  onClick={() => setSelectedId(cm.id)}
                  className={`flex-shrink-0 whitespace-nowrap text-xs md:text-sm font-medium px-4 py-1.5 rounded-full border transition-colors cursor-pointer ${
                    selectedId === cm.id
                      ? "bg-white text-black border-white"
                      : "text-white/70 border-white/20 hover:text-white hover:border-white/50"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {active && (
            <motion.div
              key={active.id}
              className="md:flex-1 md:min-h-0 md:overflow-y-auto md:pr-3"
              variants={fadeIn}
              initial="hidden"
              animate="visible"
            >
              <h3 className="text-2xl md:text-3xl font-bold mb-3 capitalize">{active.material}</h3>
              <p className="text-sm md:text-[15px] leading-relaxed text-white/75">{active.description}</p>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

export default KeyMaterials;
