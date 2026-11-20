import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Watch from '../components/Watch';
import Watchbit from '../components/Watchbit';

gsap.registerPlugin(ScrollTrigger);

const PANEL_COUNT = 3;

/*
 * Horizontal scroll section.
 *
 * The section is a tall wrapper; inside it a `position: sticky` viewport stays
 * on screen while the user scrolls through the wrapper's height, and GSAP only
 * translates the panel track with `transform`.
 *
 * This replaces the old GSAP `pin`, which toggled the section between
 * `position: fixed` and normal flow. Chrome counted every toggle as a
 * full-screen layout shift (CLS ~1.0 each time). Sticky positioning and
 * transforms are never counted as layout shifts.
 */
function HorizontalSection({ dataWatch, dataAuction }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);

  useEffect(() => {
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

  return (
    <section
      id="horizontal"
      ref={sectionRef}
      className="section"
      style={{ '--panels': PANEL_COUNT }}
    >
      <div className="horizontal__viewport">
        <div className="horizontal__track" ref={trackRef}>
          <div className="content content_1">
            <Watch
              WatchList={dataWatch.exclusive}
              subtitle="Featured Collections"
              title="Exclusive"
              revealImagesSequentially
            />
          </div>
          <div className="content">
            <Watch
              WatchList={dataWatch.new}
              subtitle="Nouveautés"
              title="New Arrivals"
              revealImagesSequentially
            />
          </div>
          <div className="content">
            <Watchbit
              WatchList={dataAuction}
              title="Exclusive Auctions"
              subtitle="Limited Edition Watches"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default HorizontalSection;
