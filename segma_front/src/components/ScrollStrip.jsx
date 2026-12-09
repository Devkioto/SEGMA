import React, { useCallback, useEffect, useRef, useState } from "react";

/**
 * A horizontal row that scrolls sideways without a scrollbar. The edge that has
 * more items fades out softly (so a half-visible item looks intended), small
 * arrows appear on hover on desktop, and a clicked item slides fully into view.
 */
const FADE = 48; // px

const Arrow = ({ side, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={side === "left" ? "Scroll left" : "Scroll right"}
    className={`absolute top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/95 text-gray-800 opacity-0 shadow-md ring-1 ring-black/5 transition-opacity duration-200 hover:text-black group-hover/strip:opacity-100 focus-visible:opacity-100 md:flex ${
      side === "left" ? "left-1" : "right-1"
    }`}
  >
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      {side === "left" ? (
        <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
      ) : (
        <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
      )}
    </svg>
  </button>
);

export default function ScrollStrip({ children, className = "" }) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const count = React.Children.count(children);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, count]);

  const scrollByPage = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };

  // Bring a clicked, partly hidden item fully into view
  const revealClicked = (event) => {
    const item = event.target.closest?.("button, a");
    if (item && ref.current?.contains(item)) {
      item.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }
  };

  const mask =
    edges.left && edges.right
      ? `linear-gradient(to right, transparent, #000 ${FADE}px, #000 calc(100% - ${FADE}px), transparent)`
      : edges.right
        ? `linear-gradient(to right, #000 calc(100% - ${FADE}px), transparent)`
        : edges.left
          ? `linear-gradient(to right, transparent, #000 ${FADE}px)`
          : "none";

  return (
    <div className="group/strip relative">
      <div
        ref={ref}
        onScroll={update}
        onClick={revealClicked}
        className={`flex overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {children}
      </div>
      {edges.left && <Arrow side="left" onClick={() => scrollByPage(-1)} />}
      {edges.right && <Arrow side="right" onClick={() => scrollByPage(1)} />}
    </div>
  );
}
