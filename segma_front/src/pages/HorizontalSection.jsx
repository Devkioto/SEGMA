import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Watch from '../components/Watch';
import Watchbit from '../components/Watchbit';

gsap.registerPlugin(ScrollTrigger);

const PANEL_COUNT = 3;
const PANEL_LABELS = ['Exclusive', 'New Arrivals', 'Auctions'];
// Small screens (≤768px) show fewer items per panel; desktop shows them all (up to 10).
const MOBILE_ITEM_LIMIT = 6;

function HorizontalSection({ dataWatch, dataAuction }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const viewportRef = useRef(null);
  const panelRefs = useRef([]);
  const [activePanel, setActivePanel] = useState(0);
  const [hintVisible, setHintVisible] = useState(true);

  // ── Desktop: GSAP sticky scroll ──────────────────────────────────────────
  useEffect(() => {
    if (window.matchMedia('(max-width: 768px)').matches) return undefined;

    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return undefined;

    const ctx = gsap.context(() => {
      const steps = PANEL_COUNT - 1;
      gsap.to(track, {
        xPercent: (-100 * steps) / PANEL_COUNT,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          invalidateOnRefresh: true,
          snap: {
            snapTo: 1 / steps,
            duration: { min: 0.25, max: 0.7 },
            delay: 0.08,
            ease: 'power2.inOut',
          },
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  // ── Mobile: IntersectionObserver to track which panel is in view ─────────
  useEffect(() => {
    if (!window.matchMedia('(max-width: 768px)').matches) return undefined;

    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = panelRefs.current.indexOf(entry.target);
            if (idx !== -1) {
              setActivePanel(idx);
              // Hide hint once user has swiped past the first panel
              if (idx > 0) setHintVisible(false);
            }
          }
        });
      },
      { threshold: 0.55, root: viewport }
    );

    panelRefs.current.forEach((p) => p && observer.observe(p));
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="horizontal"
      ref={sectionRef}
      className="section"
      style={{ '--panels': PANEL_COUNT }}
    >
      <div className="horizontal__viewport" ref={viewportRef}>
        <div className="horizontal__track" ref={trackRef}>
          {/* Panel 1 — Exclusive */}
          <div
            className="content content_1 height-auto"
            ref={(el) => (panelRefs.current[0] = el)}
          >
            <Watch
              WatchList={dataWatch.exclusive}
              subtitle="Featured Collections"
              title="Exclusive"
              revealImagesSequentially
              mobileLimit={MOBILE_ITEM_LIMIT}
            />
          </div>

          {/* Panel 2 — New Arrivals */}
          <div
            className="content"
            ref={(el) => (panelRefs.current[1] = el)}
          >
            <Watch
              WatchList={dataWatch.new}
              subtitle="Nouveautés"
              title="New Arrivals"
              revealImagesSequentially
              mobileLimit={MOBILE_ITEM_LIMIT}
            />
          </div>

          {/* Panel 3 — Auctions */}
          <div
            className="content"
            ref={(el) => (panelRefs.current[2] = el)}
          >
            <Watchbit
              WatchList={dataAuction}
              title="Exclusive"
              titleSuffix="Auctions"
              subtitle="Limited Edition Watches"
              mobileLimit={MOBILE_ITEM_LIMIT}
            />
          </div>
        </div>
      </div>

      {/* ── Mobile swipe indicator ── */}
      <div className="md:hidden absolute bottom-5 left-0 right-0 flex flex-col items-center gap-2 z-20 pointer-events-none">
        {/* Dots */}
        <div className="flex gap-2">
          {PANEL_LABELS.map((label, i) => (
            <div
              key={label}
              className={`rounded-full transition-all duration-300 ${
                activePanel === i
                  ? 'w-5 h-2 bg-[#C40D2E]'
                  : 'w-2 h-2 bg-gray-300'
              }`}
            />
          ))}
        </div>

        {/* Swipe hint — fades out after the user swipes */}
        <AnimatePresence>
          {hintVisible && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.4 }}
              className="flex items-center gap-1.5 bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm"
            >
              <motion.span
                animate={{ x: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
                className="text-[#C40D2E]"
              >
                ›
              </motion.span>
              <span className="text-xs font-medium text-gray-600">Swipe to explore</span>
              <motion.span
                animate={{ x: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut', delay: 0.1 }}
                className="text-[#C40D2E]"
              >
                ›
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

export default HorizontalSection;
