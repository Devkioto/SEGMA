import React, { useEffect, useRef, useState, useCallback } from "react";
import { gsap } from "gsap";
import { Link } from "react-router-dom";

function useIsMobile(threshold = 800) {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= threshold);

  useEffect(() => {
    const handleResize = () => {
      clearTimeout(window.__resizeTimeout);
      window.__resizeTimeout = setTimeout(() => {
        setIsMobile(window.innerWidth <= threshold);
      }, 150);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      clearTimeout(window.__resizeTimeout);
      window.removeEventListener('resize', handleResize);
    };
  }, [threshold]);

  return isMobile;
}

const HeroSlider = () => {
  const isMobile = useIsMobile();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const heroRef = useRef(null);
  const sliderRef = useRef(null);
  const fullSizeRefs = useRef([]);
  const thumbnailsRef = useRef([]);
  const animationRef = useRef(null);
  const intervalRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchEndRef = useRef(null);

  const slides = [
    {
      image: "/WatchImgs/SeaMaster.webp",
      title: "Seamaster",
      // Mobile: one-line tagline and a soft glow tinted like the watch
      tagline: "Ocean-born since 1948, built for depth and daily wear.",
      glow: "rgba(31,61,122,0.22)", // navy dial
      desc: "Born in 1948, the Seamaster collection possess an exquisite range of timepiece designs, each with their own distinct style and purpose. From the classic elegance of the Aqua Terra to the ingenious functionality of the Diver 300M, there is a model to suit every taste and need. Celebrated for their exceptional craftsmanship and innovative technology...",
    },
    {
      image: "/WatchImgs/DeVilleRed.webp",
      title: "De Ville Red",
      tagline: "Quiet dress-watch refinement in deep burgundy.",
      glow: "rgba(142,27,44,0.2)", // burgundy dial and strap
      desc: "The De Ville collection, OMEGA s prestigious range of luxurious, Swiss‑made dress watches, are a symbol of contemporary refinement. Celebrated for its sleek design and masterful craftsmanship, the De Ville line presents a diverse ensemble of swiss watch models, catering to every discerning taste. Discover the captivating charm of these...",
    },
    {
      image: "/WatchImgs/conseltation.webp",
      title: "Constellation",
      tagline: "Iconic claws and a starry heritage, in emerald.",
      glow: "rgba(27,107,71,0.2)", // emerald dial and strap
      desc: "The Constellation collection, OMEGA s distinguished line of luxurious, Swiss‑made watches, are a symbol of classic sophistication. Admired for its elegant design and matchless artistry, the Constellation encompasses an impressive variety of designs that complement any style. Discover the heritage of these iconic Swiss watches and uncover your...",
    },
    {
      image: "/WatchImgs/Speedmaster38.webp",
      title: "Speedmaster",
      tagline: "The Moonwatch legend, sized at 38 mm.",
      glow: "rgba(0,0,0,0.12)", // white dial: neutral shadow glow
      desc: "Discover the legendary Speedmaster collection, OMEGA s esteemed line of luxury, Swiss‑made watches. With a rich heritage in space exploration, the Speedmaster boasts unparalleled precision and style, with diverse models that each offer distinct features and designs. Unravel the captivating history behind these iconic timepieces and find your...",
    },
  ];

  const goToSlide = useCallback(
    (index, direction = 1) => {
      if (
        index === currentSlide ||
        index < 0 ||
        index >= slides.length ||
        isAnimating
      )
        return;

      setIsAnimating(true);

      // Kill any ongoing animation
      if (animationRef.current) animationRef.current.kill();

      const currentFull = fullSizeRefs.current[currentSlide];
      const nextFull = fullSizeRefs.current[index];
      const currentThumb = thumbnailsRef.current[currentSlide];
      const nextThumb = thumbnailsRef.current[index];

      if (!currentFull || !nextFull) {
        setIsAnimating(false);
        return;
      }

      // Set initial positions based on direction
      gsap.set(nextFull, {
        x: direction > 0 ? "100%" : "-100%",
        opacity: 1,
        scale: 1,
        zIndex: 10,
      });

      // Animation timeline
      const tl = gsap.timeline({
        defaults: { ease: "power3.inOut", duration: 1.2 },
        onStart: () => {
          nextFull.classList.remove("opacity-0");
          nextFull.classList.add("z-10");
          currentFull.classList.remove("z-10");
        },
        onComplete: () => {
          currentFull.classList.add("opacity-0");
          nextFull.classList.remove("z-10");
          gsap.set(nextFull, { x: 0 });
          setIsAnimating(false);
        },
      });

      // Set current slide immediately on click
      setCurrentSlide(index);

      // Slide animation
      tl.to(
        currentFull,
        {
          x: direction > 0 ? "-100%" : "100%",
          opacity: 0.8,
        },
        0
      );

      tl.to(
        nextFull,
        {
          x: 0,
          opacity: 1,
        },
        0
      );

      // Thumbnail animation (only if thumbnails exist)
      if (currentThumb && nextThumb) {
        tl.to(
          currentThumb,
          {
            opacity: 0.5,
            scale: 0.95,
            duration: 0.5,
          },
          0
        );

        tl.to(
          nextThumb,
          {
            opacity: 1,
            scale: 1.05,
            duration: 0.5,
          },
          0
        );
      }

      // Text animation
      const words = nextFull.querySelectorAll(".word");
      if (words.length > 0) {
        tl.fromTo(
          words,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.02,
            ease: "back.out(1.7)",
          },
          0.4
        );
      }

      animationRef.current = tl;
    },
    [currentSlide, isAnimating]
  );

  const nextSlide = useCallback(() => {
    if (isAnimating) return;
    const nextIndex = (currentSlide + 1) % slides.length;
    goToSlide(nextIndex, 1);
  }, [currentSlide, goToSlide, isAnimating]);

  const prevSlide = useCallback(() => {
    if (isAnimating) return;
    const prevIndex = (currentSlide - 1 + slides.length) % slides.length;
    goToSlide(prevIndex, -1);
  }, [currentSlide, goToSlide, isAnimating]);

  // Touch handlers for mobile swipe
  // React touch listeners are passive, so we never call preventDefault() here.
  // The hero uses `touch-action: pan-y` instead: the browser keeps vertical page
  // scrolling and leaves horizontal swipes to us.
  const handleTouchStart = useCallback(
    (e) => {
      if (isMobile) {
        touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        touchEndRef.current = null;
      }
    },
    [isMobile]
  );

  const handleTouchMove = useCallback(
    (e) => {
      if (isMobile && touchStartRef.current) {
        touchEndRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    },
    [isMobile]
  );

  const handleTouchEnd = useCallback(() => {
    if (!isMobile || !touchStartRef.current || !touchEndRef.current) return;

    const dx = touchStartRef.current.x - touchEndRef.current.x;
    const dy = touchStartRef.current.y - touchEndRef.current.y;
    const threshold = 50;

    // Only a mostly-horizontal swipe changes slide; vertical scrolls are ignored
    if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }

    touchStartRef.current = null;
    touchEndRef.current = null;
  }, [nextSlide, prevSlide, isMobile]);

  // Auto-advance slides with pause on hover
  useEffect(() => {
    const startAutoSlide = () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(nextSlide, 4000);
    };

    const stopAutoSlide = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

    // Only start auto-slide if not on mobile and not animating
    if (!isMobile && !isAnimating) {
      startAutoSlide();
    }

    const slider = sliderRef.current;
    if (slider && !isMobile) {
      slider.addEventListener("mouseenter", stopAutoSlide);
      slider.addEventListener("mouseleave", startAutoSlide);
    }

    return () => {
      stopAutoSlide();
      if (slider && !isMobile) {
        slider.removeEventListener("mouseenter", stopAutoSlide);
        slider.removeEventListener("mouseleave", startAutoSlide);
      }
    };
  }, [nextSlide, isAnimating, isMobile]);

  // Split text into words for animation
  useEffect(() => {
    fullSizeRefs.current.forEach((ref, index) => {
      if (ref) {
        const title = ref.querySelector(".content__title");
        const desc = ref.querySelector(".content__desc");

        if (title) {
          title.innerHTML = title.textContent
            .split(" ")
            .map(
              (word) =>
                `<span class="word inline-block opacity-0">${word}</span>`
            )
            .join(" ");
        }

        if (desc) {
          desc.innerHTML = desc.textContent
            .split(" ")
            .map(
              (word) =>
                `<span class="word inline-block opacity-0">${word}</span>`
            )
            .join(" ");
        }

        // Initialize first slide
        if (index === 0) {
          ref.classList.remove("opacity-0");
          gsap.to(ref.querySelectorAll(".word"), {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.03,
            delay: 0.8,
            ease: "back.out(1.7)",
          });
        }
      }
    });
  }, []);

  return (
    <>
      <div
        ref={heroRef}
        className={`relative w-full bg-[#f5f5f5] overflow-hidden touch-pan-y ${isMobile ? "h-[100svh] min-h-[600px]" : "h-[100vh]"}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Fullsize slides */}
        <div className="absolute inset-0 w-full h-full overflow-hidden z-0">
          {slides.map((slide, index) => (
            <div
              key={`full-${index}`}
              ref={(el) => (fullSizeRefs.current[index] = el)}
              className={`content--hero absolute inset-0 w-full h-full overflow-hidden ${
                index === 0 ? "opacity-100" : "opacity-0"
              }`}
            >
              {isMobile ? (
                /* ── Mobile: stacked layout ── */
                <div className="absolute inset-0 flex flex-col bg-[#f5f5f5] pt-11">
                  {/* Text block */}
                  <div className="px-6 pt-7 flex-shrink-0">
                    <p className="text-[10px] font-semibold tracking-[0.3em] uppercase text-[#C40D2E]">
                      Omega · Collection
                    </p>
                    <h2
                      className="content__title mt-2 font-light text-[#111] leading-[1.05] tracking-tight"
                      style={{ fontSize: "clamp(30px, 10vw, 42px)" }}
                    >
                      {slide.title}
                    </h2>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#666] max-w-[300px]">
                      {slide.tagline}
                    </p>
                  </div>

                  {/* Image block: soft spotlight in the watch's own colour */}
                  <div className="flex-1 relative min-h-0">
                    <div
                      aria-hidden="true"
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78vw] h-[78vw] max-w-[420px] max-h-[420px] rounded-full"
                      style={{
                        background: `radial-gradient(circle, ${slide.glow} 0%, transparent 68%)`,
                      }}
                    />
                    <img
                      className="absolute inset-0 w-full h-full object-contain object-center px-6 py-2 drop-shadow-[0_18px_24px_rgba(0,0,0,0.18)]"
                      src={slide.image}
                      alt={slide.title}
                      loading={index === 0 ? "eager" : "lazy"}
                    />
                  </div>

                  {/* Bottom spacer reserved for the CTA + navigation */}
                  <div className="h-[132px] flex-shrink-0" />
                </div>
              ) : (
                /* ── Desktop: existing side-by-side layout ── */
                <>
                  <img
                    className="absolute h-full z-0 object-cover"
                    src={slide.image}
                    alt=""
                    loading={index === 0 ? "eager" : "lazy"}
                  />
                  <div className="absolute inset-0 w-full h-full via-gray-900/20 z-1" />
                  <div className="content__text relative left-[0%] top-[10%] w-full z-2 text-white p-8 md:left-[40%] md:p-16 lg:p-24 xl:p-32 max-w-2xl lg:max-w-3xl xl:max-w-4xl">
                    <h2 className="content__title text-[#C40D2E] text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold mb-4 md:mb-6">
                      {slide.title}
                    </h2>
                    <p className="content__desc text-base md:text-lg lg:text-xl xl:text-2xl leading-relaxed text-[#555555]">
                      {slide.desc}
                    </p>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Navigation buttons */}

        {!isMobile && (
          <div className="absolute bottom-4 md:bottom-8 left-0 right-0 flex items-center justify-center gap-4 px-4 z-20">
            <button
              onClick={prevSlide}
              className="w-10 h-10 md:w-12 md:h-12 bg-white/90 rounded-full flex items-center justify-center text-gray-800 hover:bg-white transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white"
              aria-label="Previous slide"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 md:h-6 md:w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>

            {/* Thumbnail navigation - now centered between arrows */}
            <div
              ref={sliderRef}
              className="flex items-center justify-center gap-3 md:gap-4 mx-4"
            >
              {slides.map((slide, index) => (
                <div
                  key={`thumb-${index}`}
                  ref={(el) => (thumbnailsRef.current[index] = el)}
                  className={`relative h-16 md:h-20 aspect-video rounded-lg overflow-hidden transition-all duration-300 ${
                    index === currentSlide
                      ? "opacity-100 ring-2 md:ring-3 ring-red-500 scale-105"
                      : "opacity-50 scale-95"
                  }`}
                  aria-label={`Slide ${index + 1}: ${slide.title}`}
                  onClick={() =>
                    goToSlide(index, index > currentSlide ? 1 : -1)
                  }
                  role="button"
                >
                  <img
                    className="absolute inset-0 w-full h-full md:h-full  object-cover"
                    src={slide.image}
                    alt=""
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gray-500/20"></div>
                  <h3 className="absolute bottom-0  left-0 right-0 p-1 md:p-2 text-xs md:text-sm font-semibold text-white truncate">
                    {slide.title}
                  </h3>
                </div>
              ))}
            </div>

            <button
              onClick={nextSlide}
              className="w-10 h-10 md:w-12 md:h-12 bg-white/90 rounded-full flex items-center justify-center text-gray-800 hover:bg-white transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white"
              aria-label="Next slide"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 md:h-6 md:w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Mobile footer — CTA, then counter + progress segments + arrows */}
        {isMobile && (
          <div className="absolute bottom-0 left-0 right-0 z-20 px-6 pb-6">
            <Link
              to={`/catalogue?search=${encodeURIComponent(slides[currentSlide].title.split(" ")[0])}`}
              className="flex items-center justify-center gap-2 w-full h-12 rounded-full bg-[#111] text-white text-[11px] font-semibold tracking-[0.25em] uppercase active:scale-[0.98] transition-transform"
            >
              Discover {slides[currentSlide].title.split(" ")[0]}
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>

            {/* pr-12 keeps the arrows clear of the fixed chat button (bottom-right, 40px) */}
            <div className="mt-5 pr-12 flex items-center gap-4">
              <span className="text-[11px] font-semibold tabular-nums text-[#111] w-10">
                {String(currentSlide + 1).padStart(2, "0")}
                <span className="text-[#aaa]"> / {String(slides.length).padStart(2, "0")}</span>
              </span>

              <div className="flex-1 flex items-center gap-1.5">
                {slides.map((slide, index) => (
                  <button
                    key={`indicator-${index}`}
                    onClick={() => goToSlide(index, index > currentSlide ? 1 : -1)}
                    disabled={isAnimating}
                    className="flex-1 py-2"
                    aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                    aria-current={index === currentSlide}
                  >
                    <span
                      className={`block h-[2px] rounded-full transition-colors duration-500 ${
                        index === currentSlide ? "bg-[#C40D2E]" : "bg-[#d4d4d4]"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {[
                  { onClick: prevSlide, label: "Previous slide", d: "M15 19l-7-7 7-7" },
                  { onClick: nextSlide, label: "Next slide", d: "M9 5l7 7-7 7" },
                ].map((b) => (
                  <button
                    key={b.label}
                    onClick={b.onClick}
                    disabled={isAnimating}
                    className="w-9 h-9 rounded-full border border-[#d4d4d4] flex items-center justify-center text-[#111] active:bg-white transition-colors disabled:opacity-40"
                    aria-label={b.label}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d={b.d} />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default HeroSlider;