import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { getCaseMaterials } from "../services/CaseMaterialsApi";

/* Key materials of a watch: a dark chapter of the watch page with a
   numbered index of materials on one side and the material's photo on the other. */

const EASE = [0.22, 1, 0.36, 1];
const AUTO_MS = 7000; // time on each material before moving on

const pad = (n) => String(n).padStart(2, "0");

// "MoonshineTM" in running text → "Moonshine™"
const tm = (text) => String(text || "").replace(/TM(?=[\s.,;:)]|$)/g, "™");

// "MoonshineTM Gold" → Moonshine™ Gold, with a small raised ™
function MaterialName({ name }) {
  const parts = String(name || "").split(/TM(?=\s|$)/);
  return parts.map((part, i) => (
    <React.Fragment key={i}>
      {part}
      {i < parts.length - 1 && <sup className="ml-0.5 text-[0.45em] font-normal">™</sup>}
    </React.Fragment>
  ));
}

function KeyMaterials({ caseMaterial }) {
  const [allMaterials, setAllMaterials] = useState([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false); // mouse over the section
  const [chosen, setChosen] = useState(false); // the visitor picked one: stop moving on
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { amount: 0.4 });

  useEffect(() => {
    getCaseMaterials()
      .then((res) => setAllMaterials(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  // This watch's materials, with their photo and text
  const materials = (caseMaterial || [])
    .map((cm) => allMaterials.find((m) => m.id === cm.id))
    .filter(Boolean);
  const count = materials.length;
  const active = materials[Math.min(index, count - 1)];
  const autoplay = count > 1 && inView && !paused && !chosen;

  useEffect(() => {
    if (!autoplay) return undefined;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), AUTO_MS);
    return () => clearTimeout(t);
  }, [autoplay, index, count]);

  if (!count) return null;

  const choose = (i) => {
    setIndex(i);
    setChosen(true);
  };

  return (
    <section
      ref={sectionRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden bg-[#0b0b0b] py-20 text-white md:py-28"
    >
      {/* Soft glow behind the photo */}
      <div className="pointer-events-none absolute -left-40 top-1/3 h-[480px] w-[480px] rounded-full bg-[#C40D2E]/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 md:px-8">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-10 flex items-end justify-between gap-6 md:mb-14"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Crafted with</p>
            <h2 className="mt-3 text-3xl font-light tracking-tight md:text-5xl">Key materials</h2>
          </div>
          {count > 1 && (
            <p className="text-sm tabular-nums text-white/40">
              <span className="text-white">{pad(index + 1)}</span> / {pad(count)}
            </p>
          )}
        </motion.div>

        {/* One wide card: the photo fills it, the index sits on its dark right side */}
        <div className="relative overflow-hidden rounded-2xl bg-black ring-1 ring-white/10 md:min-h-[560px] md:rounded-3xl">
          <div className="relative aspect-[16/9] w-full md:absolute md:inset-0 md:aspect-auto md:h-full">
            <AnimatePresence initial={false}>
              {active?.image_path && (
                <motion.img
                  key={active.id}
                  src={active.image_path}
                  alt={active.material}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover object-left"
                  initial={{ opacity: 0, scale: 1.06 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ opacity: { duration: 0.8 }, scale: { duration: 2.4, ease: EASE } }}
                />
              )}
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent md:bg-gradient-to-r md:from-transparent md:via-black/40 md:to-black" />
            <AnimatePresence mode="wait">
              <motion.p
                key={active.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="absolute bottom-7 left-7 hidden text-[11px] font-semibold uppercase tracking-[0.3em] text-white/80 md:block"
              >
                <MaterialName name={active.material} />
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Numbered index of materials */}
          <div className="relative px-5 pb-4 md:ml-auto md:flex md:min-h-[560px] md:w-1/2 md:flex-col md:justify-center md:px-14 md:py-12">
            <ol className="border-t border-white/10">
              {materials.map((m, i) => {
                const isActive = i === index;
                return (
                  <li key={m.id} className="border-b border-white/10">
                    <button
                      type="button"
                      onClick={() => choose(i)}
                      aria-expanded={isActive}
                      className="group flex w-full cursor-pointer items-baseline py-5 text-left md:py-6"
                    >
                      <span className={`w-10 shrink-0 text-xs tabular-nums transition-colors md:w-14 ${isActive ? "text-[#C40D2E]" : "text-white/30"}`}>
                        {pad(i + 1)}
                      </span>
                      <span
                        className={`text-2xl font-light tracking-tight transition-colors duration-300 md:text-4xl ${
                          isActive ? "text-white" : "text-white/35 group-hover:text-white/70"
                        }`}
                      >
                        <MaterialName name={m.material} />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isActive && (
                        <motion.div
                          key="body"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.5, ease: EASE }}
                          className="overflow-hidden"
                        >
                          <p className="pb-6 pl-10 text-sm leading-relaxed text-white/60 md:pb-8 md:pl-14 md:text-[15px]">
                            {tm(m.description)}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Time left on this material, while it moves on by itself */}
                    {count > 1 && !chosen && (
                      <div className="-mb-px h-px w-full">
                        {isActive && (
                          <motion.div
                            key={`${index}-${autoplay}`}
                            className="h-px origin-left bg-[#C40D2E]"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: autoplay ? 1 : 0 }}
                            transition={{ duration: autoplay ? AUTO_MS / 1000 : 0.3, ease: "linear" }}
                          />
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

export default KeyMaterials;
