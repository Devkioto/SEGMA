import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import "./KeyMaterials.css";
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
    <section className="w-full my-10">
      <motion.h2
        className="text-xl font-semibold text-center mb-6 tracking-wide uppercase text-gray-700"
        variants={fadeIn}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        Key Materials
      </motion.h2>

      <div className="relative w-full overflow-hidden bg-black h-[380px] md:h-[600px]">
        {/* Background image */}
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

        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/55" />

        {/* Content panel — right half on md+, full-width on mobile */}
        <div className="absolute inset-0 flex items-center justify-end">
          <div className="w-full md:w-1/2 h-full flex flex-col justify-start px-6 md:px-10 pt-16 pb-8 text-white bg-black/30 md:bg-black/60">
            {/* Tab nav */}
            <nav className="flex flex-wrap gap-2 mb-6 border-b border-white/20 pb-4">
              {caseMaterial.map((cm) => {
                const label = materialDetails.find((m) => m.id === cm.id)?.material;
                if (!label) return null;
                return (
                  <button
                    key={cm.id}
                    onClick={() => setSelectedId(cm.id)}
                    className={`text-sm font-medium px-3 py-1 rounded-full transition-colors ${
                      selectedId === cm.id
                        ? "bg-white text-black"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Description */}
            {active && (
              <motion.div
                key={active.id}
                variants={fadeIn}
                initial="hidden"
                animate="visible"
              >
                <h3 className="text-2xl font-bold mb-3 capitalize">{active.material}</h3>
                <p className="text-sm leading-relaxed text-white/80">{active.description}</p>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default KeyMaterials;
