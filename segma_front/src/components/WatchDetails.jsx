import React, { useEffect, useLayoutEffect, useState, useRef } from "react";
import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faStar,
  faStarHalfStroke,
  faHeart as faSolidHeart,
} from "@fortawesome/free-solid-svg-icons";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import AccordionItem from "./AccordionItem";
import Layout from "../components/Layout";
import PageMeta from "./PageMeta";
import KeyMaterials from "./KeyMaterials";
import { useWatch } from "../hooks/useWatch";
import "./WatchDetails.css";
import { formatCurrency } from "../utils/cartUtils";
import { useCart } from "../hooks/useCart";
import { faHeart as faRegularHeart } from "@fortawesome/free-regular-svg-icons";
import { useDashboard } from "../hooks/useDashboard";
import BackButton from "./BackButton";
import Loading from "./Loading";
import { showToast } from "../utils/toast";
import { StrapThumb, WatchOnStrap, canAssemble } from "./StrapVisual";
import {
  boxPapersLabel,
  conditionLabel,
  dialColorName,
  featureLabel,
  movementLabel,
  strapClaspLabel,
  strapMaterialLabel,
  techLabel,
} from "../utils/watchLabels";

// Image cache implementation
const imageCache = new Map();

const preloadImage = (url) => {
  if (!url || imageCache.has(url)) return Promise.resolve();

  return new Promise((resolve) => {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      imageCache.set(url, true);
      resolve();
    };
    img.onerror = resolve;
  });
};

// Helper function to render star ratings
const renderStars = (rating) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  const stars = [];

  for (let i = 0; i < fullStars; i++) {
    stars.push(
      <span key={`full-${i}`} className="text-yellow-500">
        <FontAwesomeIcon icon={faStar} />
      </span>
    );
  }

  if (hasHalfStar) {
    stars.push(
      <span key="half" className="text-yellow-500">
        <FontAwesomeIcon icon={faStarHalfStroke} />
      </span>
    );
  }

  for (let i = 0; i < emptyStars; i++) {
    stars.push(
      <span key={`empty-${i}`} className="text-gray-400">
        <FontAwesomeIcon icon={faStar} />
      </span>
    );
  }

  return stars;
};

function WatchDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { state } = useLocation();
  const { watch: storedWatch, error, watchFetched } = useWatch();
  const { watches } = useWatch();
  const watch = String(storedWatch?.id) === String(id) ? storedWatch : null;

  // Specifications: readable labels, empty values hidden
  const specRows = watch
    ? [
        ["Movement", movementLabel(watch.movement_type)],
        ["Calibre", watch.calibre],
        ["Production year", watch.production_year],
        ["Dial colour", watch.dial_color ? dialColorName(watch.dial_color) : null],
        ...Object.entries(watch.technical_data ?? {}).map(([key, value]) => [techLabel(key), value]),
        ["Limited edition", watch.limited_edition],
      ].filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "")
    : [];
  const { addItem } = useCart();
  const [showAnimatedImage, setShowAnimatedImage] = useState(
    Boolean(state?.rect && state?.src)
  );
  const [transitionTarget, setTransitionTarget] = useState(null);
  const [mainImageLoaded, setMainImageLoaded] = useState(false);
  const [additionalImagesLoaded, setAdditionalImagesLoaded] = useState(0);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const zoomContainerRef = useRef(null);
  const zoomImageRef = useRef(null);
  const mainImageContainerRef = useRef(null);
  const mainImageRef = useRef(null);
  const measuredForRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [activeImg, setActiveImg] = useState(null);
  const { isFavorite, toggleItem } = useDashboard();

  // ── Strap selector ──
  // Linked straps are optional extras. Nothing is selected by default
  // (null = "As shown": the watch on the strap in its photos).
  const straps = Array.isArray(watch?.straps) ? watch.straps : [];
  const [selectedStrapId, setSelectedStrapId] = useState(null);
  useEffect(() => {
    setActiveImg(null);
    setSelectedStrapId(null);
  }, [id]);
  const selectedStrap = straps.find((s) => s.id === selectedStrapId) ?? null;
  // Photo of the watch on the chosen strap, if the admin uploaded one
  const strapPhoto = selectedStrap?.worn_image ?? null;
  // No photo, but a "watch without strap" image + a two-piece strap: assemble them
  const showAssembled = Boolean(selectedStrap && !strapPhoto && !activeImg && canAssemble(watch?.head_img, selectedStrap));
  // Otherwise show the watch and the strap side by side
  const showStrapPairing = Boolean(selectedStrap && !strapPhoto && !activeImg && !showAssembled);

  const chooseStrap = (strapId) => {
    setSelectedStrapId(strapId);
    setActiveImg(null);
  };
  // Full-screen strap viewer (index into straps, or null)
  const [strapViewIndex, setStrapViewIndex] = useState(null);
  const viewedStrap = strapViewIndex !== null ? straps[strapViewIndex] : null;
  const openStrapView = (strapId) => setStrapViewIndex(Math.max(0, straps.findIndex((s) => s.id === strapId)));
  useEffect(() => {
    if (strapViewIndex === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setStrapViewIndex(null);
      if (e.key === "ArrowRight") setStrapViewIndex((i) => (i + 1) % straps.length);
      if (e.key === "ArrowLeft") setStrapViewIndex((i) => (i - 1 + straps.length) % straps.length);
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [strapViewIndex, straps.length]);

  const handleAddToCart = () =>
    addItem(
      selectedStrap
        ? {
            ...watch,
            strap_id: selectedStrap.id,
            selected_strap: {
              id: selectedStrap.id,
              name: selectedStrap.name,
              description: selectedStrap.description,
              color_name: selectedStrap.color_name,
              image: selectedStrap.image ?? selectedStrap.image_upper,
            },
          }
        : watch
    );

  const handleLike = () => {
    toggleItem(watch);
  };

  const liked = isFavorite(watch?.id);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: watch?.title, text: watch?.subtitle, url });
      } catch {
        // user cancelled — do nothing
      }
    } else {
      await navigator.clipboard.writeText(url);
      showToast({ icon: "📋", title: "Link copied!", message: watch?.title });
    }
  };

  // Fetch or select the watch when id changes.
  useEffect(() => {
    if (id) {
      watchFetched(id);
    }
  }, [id, watchFetched]);

  useLayoutEffect(() => {
    if (!state?.rect || !state?.src) {
      setTransitionTarget(null);
      setShowAnimatedImage(false);
      return;
    }

    if (!watch || !mainImageContainerRef.current) return;
    // The full watch arrives after the quick list copy: don't re-measure mid-flight
    if (measuredForRef.current === id) return;
    measuredForRef.current = id;

    // Jump to the top before measuring, otherwise the route's smooth scroll moves the target mid-flight
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    // Land on the real image (85% of the box), not on the grey box around it
    const box = mainImageContainerRef.current.getBoundingClientRect();
    const img = mainImageRef.current?.getBoundingClientRect();
    const target = img && img.width > 0
      ? img
      : {
          top: box.top + box.height * 0.075,
          left: box.left + box.width * 0.075,
          width: box.width * 0.85,
          height: box.height * 0.85,
        };
    setTransitionTarget({
      top: target.top,
      left: target.left,
      width: target.width,
      height: target.height,
    });
  }, [id, state?.rect, state?.src, watch]);

  // Preload images when watch data is available
  useEffect(() => {
    if (watch) {
      // Preload main image
      if (watch.main_img) {
        preloadImage(watch.main_img).then(() => setMainImageLoaded(true));
      }

      // Preload additional images
      if (Array.isArray(watch.watch_images)) {
        watch.watch_images.forEach((img) => {
          preloadImage(img).then(() => {
            setAdditionalImagesLoaded((prev) => prev + 1);
          });
        });
      }
    }
  }, [watch]);

  const handleAnimationComplete = () => {
    setShowAnimatedImage(false);
  };

  const handleImageClick = (imgSrc) => {
    setZoomedImage(imgSrc);
    setIsZoomed(true);
    
    // Store original position and size
    const clickedImg = document.querySelector(`img[src="${imgSrc}"]`);
    const rect = clickedImg.getBoundingClientRect();
    
    // Create zoom overlay
    const zoomOverlay = document.createElement('div');
    zoomOverlay.className = 'fixed inset-0 bg-white z-50 flex items-center justify-center';
    zoomOverlay.id = 'zoom-overlay';
    document.body.appendChild(zoomOverlay);
    
    // Create zoom image
    const zoomImg = document.createElement('img');
    zoomImg.src = imgSrc;
    zoomImg.className = 'max-h-screen max-w-screen object-contain cursor-zoom-out';
    zoomImg.style.position = 'absolute';
    zoomImg.style.top = `${rect.top}px`;
    zoomImg.style.left = `${rect.left}px`;
    zoomImg.style.width = `${rect.width}px`;
    zoomImg.style.height = 'auto';
    zoomOverlay.appendChild(zoomImg);
    zoomImg.style.cursor = 'zoom-out';
    
    // Animate to full screen
    gsap.to(zoomImg, {
      top: '50%',
      left: '50%',
      x: '-50%',
      y: '-50%',
      width: '80vw',
      height: '80vh',
      duration: 1.5,
      ease: 'power2.out'
    });
    
    // Add click handler to close
    zoomOverlay.onclick = () => {
      gsap.to(zoomImg, {
        top: rect.top,
        left: rect.left,
        x: 0,
        y: 0,
        width: rect.width,
        height: rect.height,
        duration: 0.7,
        ease: 'power2.in',
        onComplete: () => {
          document.body.removeChild(zoomOverlay);
          setIsZoomed(false);
        }
      });
    };
  };

  if (error && !watch)
    return (
      <Layout>
        <div className="flex justify-center items-center h-screen">
          <div className="text-red-500 text-2xl">{error}</div>
        </div>
      </Layout>
    );

  if (!watch)
    return (
      <Layout>
        <div className="flex justify-center items-center h-screen">
          <Loading />
        </div>
      </Layout>
    );

  const { rect, src } = state || {};
  const imageSrc = watch?.main_img;
  const moreImgs = watch?.watch_images;
  const videoSrc = watch?.watch_videos;
  const allAdditionalImagesLoaded = Array.isArray(watch?.watch_images) && 
                                  additionalImagesLoaded >= watch.watch_images.length;

  return (
    <Layout>
      <PageMeta
        title={watch?.title}
        description={watch?.subtitle || `${watch?.title} — View details, specs, and add to cart.`}
        image={watch?.main_img}
      />
      {/* Breadcrumb */}
      <nav className="px-6 pt-6 pb-0 text-sm text-gray-400 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-[#C40D2E] transition-colors">Home</Link>
        <span>/</span>
        <Link to="/catalogue" className="hover:text-[#C40D2E] transition-colors">Catalogue</Link>
        <span>/</span>
        <span className="text-gray-700 font-medium truncate max-w-[200px]">{watch?.title}</span>
      </nav>

      {/* Animated flying image that disappears after animation */}
      <AnimatePresence>
        {showAnimatedImage && state?.rect && transitionTarget && (
          <motion.img
            key="animated-image"
            src={src}
            alt=""
            initial={{
              x: rect.left - transitionTarget.left,
              y: rect.top - transitionTarget.top,
              scaleX: rect.width / transitionTarget.width,
              scaleY: rect.height / transitionTarget.height,
            }}
            animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
            style={{
              position: "fixed",
              top: transitionTarget.top,
              left: transitionTarget.left,
              width: transitionTarget.width,
              height: transitionTarget.height,
              transformOrigin: "0 0",
              zIndex: 1000,
              objectFit: "contain",
              pointerEvents: "none",
              willChange: "transform",
            }}
            onAnimationComplete={handleAnimationComplete}
          />
        )}
      </AnimatePresence>

      {/* Main product details */}
      <motion.div
        initial={{ opacity: 0.7 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}>

        <div className="relative overflow-x-clip">
          <motion.div
            className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full opacity-60 hidden md:block pointer-events-none"
            style={{ backgroundColor: watch?.color }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1, ease: "easeInOut" }}
          />

          <div className="relative max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-12 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-14">
          {/* Left Column - Image Gallery */}
          <div className="w-full flex flex-col gap-3">
            <motion.div
              ref={mainImageContainerRef}
              className="relative w-full aspect-square bg-[#F2F2F2] rounded-2xl flex items-center justify-center overflow-hidden"
              initial={{ opacity: state?.rect && state?.src ? 0 : 1 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}>
              <div className="absolute top-3 left-3 z-10">
                <BackButton
                  label="Back"
                  className="h-10 pl-3 pr-4 rounded-full bg-white/90 shadow-sm text-sm hover:text-[#C40D2E] transition-colors"
                />
              </div>
              <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  title="Share this watch"
                  className="w-10 h-10 rounded-full bg-white/90 shadow-sm flex items-center justify-center text-gray-500 hover:text-[#C40D2E] transition-colors cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleLike}
                  onMouseEnter={() => !liked && setHovered(true)}
                  onMouseLeave={() => setHovered(false)}
                  title="Add to favorites"
                  className="w-10 h-10 rounded-full bg-white/90 shadow-sm flex items-center justify-center cursor-pointer">
                  <FontAwesomeIcon
                    icon={liked || hovered ? faSolidHeart : faRegularHeart}
                    className="text-[#C40D2E] text-lg"
                  />
                </button>
              </div>

              {!mainImageLoaded && (
                <div className="absolute inset-0 bg-gray-200 animate-pulse"></div>
              )}
              {imageSrc && !showStrapPairing && !showAssembled && (
                <img
                  ref={mainImageRef}
                  key={activeImg ?? strapPhoto ?? imageSrc}
                  src={activeImg ?? strapPhoto ?? imageSrc}
                  style={{ visibility: showAnimatedImage ? "hidden" : "visible" }}
                  className={`w-[85%] h-[85%] object-contain ${!mainImageLoaded ? 'opacity-0' : 'opacity-100 transition-opacity duration-300'} cursor-zoom-in`}
                  loading="eager"
                  alt={selectedStrap ? `${watch?.title} on ${selectedStrap.description || selectedStrap.name}` : watch?.title || "Watch image"}
                  onLoad={() => setMainImageLoaded(true)}
                  onClick={() => handleImageClick(activeImg ?? strapPhoto ?? imageSrc)}
                />
              )}
              {/* The watch head assembled on the chosen two-piece strap */}
              {showAssembled && (
                <div className="h-full w-full">
                  <WatchOnStrap
                    headImg={watch.head_img}
                    strap={selectedStrap}
                    alt={`${watch?.title} on ${selectedStrap.description || selectedStrap.name}`}
                  />
                </div>
              )}
              {/* No "on this strap" photo yet: the watch (without strap if available) next to the chosen strap */}
              {showStrapPairing && (
                <div className="flex h-[85%] w-[90%] items-center justify-center gap-6">
                  <img src={watch?.head_img || imageSrc} alt={watch?.title} className="h-full w-1/2 object-contain" />
                  <span className="h-1/2 w-px bg-gray-300" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => openStrapView(selectedStrap.id)}
                    className="flex h-[80%] w-[35%] cursor-zoom-in items-center justify-center"
                    aria-label={`View ${selectedStrap.description || selectedStrap.name} up close`}>
                    <StrapThumb strap={selectedStrap} className="h-full w-full" />
                  </button>
                </div>
              )}
            </motion.div>

            {Array.isArray(moreImgs) && moreImgs.length > 0 && (
              <div className="flex gap-2 md:gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {[imageSrc, ...moreImgs].filter(Boolean).map((img, i) => {
                  const selected = (activeImg ?? imageSrc) === img;
                  return (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setActiveImg(img)}
                      className={`flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-xl bg-[#F2F2F2] flex items-center justify-center overflow-hidden border-2 transition-colors cursor-pointer ${
                        selected ? "border-[#C40D2E]" : "border-transparent hover:border-gray-300"
                      }`}
                    >
                      <img
                        src={img}
                        className="w-[85%] h-[85%] object-contain"
                        loading="lazy"
                        alt={`${watch?.title || "Watch"} ${i + 1}`}
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Strap selector (only for watches with linked straps) */}
            {straps.length > 0 && (
              <div className="mt-2 rounded-2xl bg-white/70 p-4 ring-1 ring-black/5">
                <div className="flex items-baseline justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                    Strap options <span className="font-normal normal-case tracking-normal text-gray-400">· optional</span>
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {straps.length} extra strap{straps.length === 1 ? "" : "s"}
                  </p>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  The watch comes as shown in the photos. Pick another strap if you prefer.
                </p>
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {/* "As shown": the watch on the strap in its photos (no extra strap) */}
                  <button
                    type="button"
                    onClick={() => chooseStrap(null)}
                    aria-pressed={selectedStrapId === null}
                    title="As shown in the photos"
                    className={`flex w-16 flex-shrink-0 flex-col items-center rounded-xl border-2 bg-[#F2F2F2] p-1.5 pt-3 transition-colors md:w-20 ${
                      selectedStrapId === null ? "border-[#C40D2E]" : "border-transparent hover:border-gray-300"
                    }`}>
                    <img src={imageSrc} alt="" className="h-16 w-full object-contain md:h-20" />
                    <span className="mt-1 w-full truncate text-center text-[10px] text-gray-600">As shown</span>
                  </button>
                  {straps.map((s) => {
                    const selected = s.id === selectedStrapId;
                    return (
                      <div key={s.id} className="relative flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => chooseStrap(s.id)}
                          aria-pressed={selected}
                          title={s.description || s.name}
                          className={`flex w-16 flex-col items-center rounded-xl border-2 bg-[#F2F2F2] p-1.5 pt-3 transition-colors md:w-20 ${
                            selected ? "border-[#C40D2E]" : "border-transparent hover:border-gray-300"
                          }`}>
                          <StrapThumb strap={s} className="h-16 w-full md:h-20" />
                          <span className="mt-1 w-full truncate text-center text-[10px] text-gray-600">{s.color_name || s.name}</span>
                        </button>
                        {/* See the strap up close */}
                        <button
                          type="button"
                          onClick={() => openStrapView(s.id)}
                          className="absolute right-1 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-gray-500 shadow-sm hover:text-[#C40D2E]"
                          aria-label={`View ${s.description || s.name} up close`}
                          title="View up close">
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14zM11 8v6M8 11h6" />
                          </svg>
                        </button>
                      </div>
                    );
                  })}
                </div>
                {!selectedStrap && (
                  <p className="mt-3 border-t border-gray-100 pt-3 text-center text-xs text-gray-500">
                    As shown in the photos · no extra strap selected
                  </p>
                )}
                {selectedStrap && (
                  <div className="mt-3 border-t border-gray-100 pt-3 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-800">
                      {selectedStrap.name}
                    </p>
                    {selectedStrap.description && <p className="mt-0.5 text-sm text-gray-600">{selectedStrap.description}</p>}
                    {selectedStrap.reference && <p className="mt-0.5 text-xs tracking-wider text-gray-400">{selectedStrap.reference}</p>}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column - Product Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{
              duration: 0.3,
              delay: 0.2
            }}
            className="w-full z-10 md:sticky md:top-24 self-start">
            {watch?.brand && (
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#C40D2E] mb-2">{watch.brand}</p>
            )}
            <h2 className="text-2xl md:text-4xl font-bold leading-tight">{watch?.title}</h2>
            {watch?.subtitle && (
              <p className="text-sm md:text-base text-[#6B7280] mt-1">{watch.subtitle}</p>
            )}
            <p className="mt-4 text-[#C40D2E] text-2xl md:text-3xl font-semibold tabular-nums">
              {watch?.price !== undefined
                ? formatCurrency(Number(watch.price))
                : "$0.00"}{" "}
              <span className="text-sm font-normal text-[#6B7280]">USD</span>
              {Number(watch?.retail_price) > Number(watch?.price) && (
                <span className="ml-3 align-middle text-base font-normal text-[#9CA3AF] line-through" title="Retail price">
                  {formatCurrency(Number(watch.retail_price))}
                </span>
              )}
            </p>
            {/* Condition, box & papers, limited edition */}
            {(watch?.condition || watch?.box_papers || watch?.limited_edition) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {watch?.condition && (
                  <span className="rounded-full bg-gray-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                    {conditionLabel(watch.condition)}
                  </span>
                )}
                {watch?.box_papers && (
                  <span className="rounded-full border border-gray-300 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-gray-700">
                    {boxPapersLabel(watch.box_papers)}
                  </span>
                )}
                {watch?.limited_edition && (
                  <span className="rounded-full border border-[#C40D2E]/40 bg-[#C40D2E]/5 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#C40D2E]">
                    Limited edition · {watch.limited_edition}
                  </span>
                )}
              </div>
            )}
            {watch?.review ? (
              <div className="mt-2 flex items-center gap-2 text-[13px]">
                <span className="flex gap-0.5">{renderStars(watch.review)}</span>
                <span className="text-[#6B7280]">{watch.review} / 5</span>
              </div>
            ) : null}

            {/* "Add to Cart" Button */}
            <motion.button
              initial={{ y: 20, scale: 0.8 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, scale: 0.8 }}
              transition={{
                duration: 0.3,
                delay: 0.4
              }}
               onClick={handleAddToCart}
              className="btn__Add from-center mt-8 mb-6 rounded-[10px] w-full"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}>
              Add to Cart
            </motion.button>

            <div className="grid grid-cols-2 gap-3 py-5 border-y border-gray-200">
              {watch?.warranty && (
                <div className="flex items-center gap-2.5 text-sm md:text-base text-gray-700">
                  <span className="w-7 h-7 flex-shrink-0 rounded-full bg-gray-100 flex items-center justify-center">
                    <FontAwesomeIcon icon={faCheck} className="text-[#C40D2E] text-xs" />
                  </span>
                  {watch.warranty}-year warranty
                </div>
              )}
              {watch?.made_in && (
                <div className="flex items-center gap-2.5 text-sm md:text-base text-gray-700">
                  <span className="w-7 h-7 flex-shrink-0 rounded-full bg-gray-100 flex items-center justify-center">
                    <FontAwesomeIcon icon={faCheck} className="text-[#C40D2E] text-xs" />
                  </span>
                  Made in {watch.made_in}
                </div>
              )}
              {watch?.movement_type && (
                <div className="flex items-center gap-2.5 text-sm md:text-base text-gray-700">
                  <span className="w-7 h-7 flex-shrink-0 rounded-full bg-gray-100 flex items-center justify-center">
                    <FontAwesomeIcon icon={faCheck} className="text-[#C40D2E] text-xs" />
                  </span>
                  {movementLabel(watch.movement_type)}
                </div>
              )}
              {watch?.production_year && (
                <div className="flex items-center gap-2.5 text-sm md:text-base text-gray-700">
                  <span className="w-7 h-7 flex-shrink-0 rounded-full bg-gray-100 flex items-center justify-center">
                    <FontAwesomeIcon icon={faCheck} className="text-[#C40D2E] text-xs" />
                  </span>
                  Year {watch.production_year}
                </div>
              )}
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="mx-auto mt-5">
              <AccordionItem
                title="Description"
                content={watch?.description}
                iconClass="plus-icon"
              />
              <AccordionItem
                title="Case Material"
                content={watch?.case_materials?.map((item) => String(item.material).replace(/TM(?=\s|$)/g, "™"))}
                iconClass="plus-icon"
              />
              {specRows.length > 0 && (
                <AccordionItem
                  title="Specifications"
                  content={
                    <dl className="divide-y divide-gray-100">
                      {specRows.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-4 py-2 text-sm">
                          <dt className="text-[#6B7280]">{label}</dt>
                          <dd className="text-right font-medium text-gray-900">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  }
                  iconClass="plus-icon"
                />
              )}
              {Array.isArray(watch?.features) && watch.features.filter(Boolean).length > 0 && (
                <AccordionItem
                  title="Features"
                  className="flex flex-row flex-wrap gap-3"
                  content={watch.features.filter(Boolean).map((value) => (
                    <p className="bg-gray-200 text-black font-medium px-4 py-2 rounded-[15px]" key={value}>{featureLabel(value)}</p>
                  ))}
                  iconClass="plus-icon"
                />
              )}
            </motion.div>
          </motion.div>
          </div>
        </div>

        {/* Full-screen strap viewer: see the leather, stitching and buckle up close */}
        <AnimatePresence>
          {viewedStrap && (
            <motion.div
              className="fixed inset-0 z-[300] flex items-center justify-center bg-black/85 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setStrapViewIndex(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`${viewedStrap.name} up close`}>
              <button
                type="button"
                onClick={() => setStrapViewIndex(null)}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Close">
                ✕
              </button>
              {straps.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setStrapViewIndex((i) => (i - 1 + straps.length) % straps.length); }}
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 md:left-8"
                    aria-label="Previous strap">
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setStrapViewIndex((i) => (i + 1) % straps.length); }}
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 md:right-8"
                    aria-label="Next strap">
                    ›
                  </button>
                </>
              )}

              <motion.div
                key={viewedStrap.id}
                className="flex max-h-full w-full max-w-3xl flex-col items-center"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => e.stopPropagation()}>
                <div className="h-[68vh] w-full max-w-xl rounded-xl bg-[#F2F2F2] p-6">
                  <StrapThumb strap={viewedStrap} className="h-full w-full" />
                </div>
                <div className="mt-4 text-center text-white">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em]">{viewedStrap.name}</p>
                  {viewedStrap.description && <p className="mt-1 text-sm text-white/80">{viewedStrap.description}</p>}
                  <p className="mt-1 text-xs text-white/50">
                    {[strapMaterialLabel(viewedStrap.material), viewedStrap.color_name, viewedStrap.clasp && strapClaspLabel(viewedStrap.clasp), viewedStrap.reference]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    {viewedStrap.id === selectedStrapId ? (
                      <span className="rounded-md border border-white/30 px-4 py-2 text-sm text-white/80">✓ Selected</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { chooseStrap(viewedStrap.id); setStrapViewIndex(null); }}
                        className="rounded-md bg-[#C40D2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a30e0e]">
                        Choose this strap
                      </button>
                    )}
                    {straps.length > 1 && (
                      <span className="text-xs text-white/50">{strapViewIndex + 1} / {straps.length}</span>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Additional Sections */}
        {!showAnimatedImage && watch?.case_materials && (
          <KeyMaterials caseMaterial={watch.case_materials} />
        )}
        {videoSrc && videoSrc.length !== 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-5xl mx-auto my-10 md:my-16 px-4">
            <video
              controls
              className="w-full aspect-video object-cover rounded-xl md:rounded-2xl bg-black shadow-lg"
              autoPlay
              loop
              muted
              playsInline
              preload="auto">
              <source src={videoSrc} />
            </video>
          </motion.div>
        )}

        {/* Similar Watches Section */}
        {watch?.categories && watch.categories.length > 0 && watches?.all?.filter((w) => w.id !== watch.id && w.categories?.some((cat) => watch.categories.some((wc) => wc.id === cat.id))).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full my-20 px-4 md:px-10">
            <div className="max-w-7xl mx-auto">
              <motion.h2
                className="text-2xl md:text-3xl font-bold mb-2"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 0.6 }}>
                Similar Timepieces
              </motion.h2>
              <motion.p
                className="text-sm md:text-base text-gray-600 mb-8 md:mb-10"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.1 }}>
                Other watches from {watch.categories[0]?.name || 'this collection'}
              </motion.p>

              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
                {watches?.all
                  ?.filter(
                    (w) =>
                      w.id !== watch.id &&
                      w.categories?.some((cat) =>
                        watch.categories.some((wc) => wc.id === cat.id)
                      )
                  )
                  ?.slice(0, 8)
                  ?.map((similarWatch, index) => (
                    <motion.div
                      key={similarWatch.id}
                      className="cursor-pointer h-auto group"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      onClick={(e) => {
                        const img = e.currentTarget.querySelector('img');
                        const rect = img.getBoundingClientRect();
                        navigate(`/details/${similarWatch.id}`, {
                          state: {
                            rect: {
                              top: rect.top,
                              left: rect.left,
                              width: rect.width,
                              height: rect.height,
                            },
                            src: similarWatch.main_img,
                            name: similarWatch.title,
                            price: similarWatch.price
                          }
                        });
                      }}>
                      <div className="relative overflow-hidden rounded-lg bg-[#f5f5f5] flex items-center justify-center mb-3 aspect-square md:mb-4">
                        <img
                          src={similarWatch.main_img}
                          alt={similarWatch.title}
                          className="max-w-[90%] max-h-[90%] object-contain transition duration-300 ease-in-out group-hover:scale-110"
                          loading="lazy"
                        />
                      </div>
                      <h3 className="font-semibold text-gray-800 text-sm md:text-base truncate group-hover:text-[#C40D2E] transition duration-300 line-clamp-2">
                        {similarWatch.title}
                      </h3>
                      <p className="text-[#C40D2E] font-bold text-sm md:text-lg mt-2">
                        {formatCurrency(similarWatch.price)}
                      </p>
                    </motion.div>
                  ))}
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </Layout>
  );
}

export default WatchDetails;