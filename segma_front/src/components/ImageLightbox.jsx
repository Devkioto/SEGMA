import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { pauseSmoothScroll } from "../utils/smoothScroll";

const ZOOM = 2.5;

const IconButton = ({ label, onClick, className = "", children }) => (
  <button
    type="button"
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white text-gray-800 shadow-md ring-1 ring-black/5 transition-colors hover:text-[#C40D2E] ${className}`}
  >
    {children}
  </button>
);

const Chevron = ({ dir }) => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
    {dir === "left" ? (
      <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
    ) : (
      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
    )}
  </svg>
);

/**
 * Full-screen photo viewer for the watch page.
 * Click (or tap) the photo to zoom in where you clicked, move the mouse (or drag
 * a finger) to look around, click again to zoom out. Arrows / keyboard switch
 * photos; × , Escape or clicking the background closes it.
 */
export default function ImageLightbox({ images, index, onIndexChange, onClose, alt = "" }) {
  const open = index !== null && index >= 0 && images.length > 0;
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const dragging = useRef(false);
  const count = images.length;

  const go = useCallback(
    (step) => {
      setZoomed(false);
      onIndexChange((i) => (i + step + count) % count);
    },
    [count, onIndexChange]
  );

  // Lock page scrolling and listen to the keyboard while open
  useEffect(() => {
    if (!open) return undefined;
    const releaseScroll = pauseSmoothScroll();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && count > 1) go(1);
      else if (e.key === "ArrowLeft" && count > 1) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      releaseScroll();
    };
  }, [open, count, go, onClose]);

  useEffect(() => {
    if (!open) setZoomed(false);
  }, [open]);

  const pointTo = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
    setOrigin(`${x}% ${y}%`);
  };

  const onImageClick = (e) => {
    e.stopPropagation();
    if (dragging.current) {
      dragging.current = false;
      return;
    }
    pointTo(e);
    setZoomed((z) => !z);
  };

  const onPointerMove = (e) => {
    if (!zoomed) return;
    // Mouse: follow the pointer. Touch: follow the finger while it's down.
    if (e.pointerType === "mouse" || e.buttons) {
      if (e.pointerType !== "mouse") dragging.current = true;
      pointTo(e);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          className="fixed inset-0 z-[300] flex items-center justify-center overflow-hidden bg-white/97 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
        >
          {/* Top bar */}
          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4 md:p-6">
            <span className="text-xs uppercase tracking-[0.2em] text-gray-500">
              {count > 1 ? `${index + 1} / ${count}` : ""}
            </span>
            <IconButton label="Close" onClick={onClose}>
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </IconButton>
          </div>

          {/* Photo */}
          <div
            className={`relative flex h-[80vh] w-[92vw] max-w-5xl items-center justify-center ${
              zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
            }`}
            style={{ touchAction: zoomed ? "none" : "auto" }}
            onClick={onImageClick}
            onPointerMove={onPointerMove}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={images[index]}
                src={images[index]}
                alt={alt}
                draggable={false}
                className="h-full w-full select-none object-contain"
                style={{ transformOrigin: origin }}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: zoomed ? ZOOM : 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            </AnimatePresence>
          </div>

          {/* Previous / next */}
          {count > 1 && (
            <>
              <IconButton label="Previous photo" onClick={() => go(-1)} className="absolute left-3 top-1/2 z-20 -translate-y-1/2 md:left-6">
                <Chevron dir="left" />
              </IconButton>
              <IconButton label="Next photo" onClick={() => go(1)} className="absolute right-3 top-1/2 z-20 -translate-y-1/2 md:right-6">
                <Chevron dir="right" />
              </IconButton>
            </>
          )}

          {/* Hint */}
          <p className="pointer-events-none absolute bottom-5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-4 py-1.5 text-xs text-gray-600 shadow-sm ring-1 ring-black/5">
            {zoomed ? "Move to explore · tap again to zoom out" : "Tap the photo to zoom in"}
          </p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
