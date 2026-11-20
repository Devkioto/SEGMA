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
  const [hovered, setHovered] = useState(false);
  const { isFavorite, toggleItem } = useDashboard();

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

    const rect = mainImageContainerRef.current.getBoundingClientRect();
    setTransitionTarget({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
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
      // Animate back to original position
      gsap.to(zoomImg, {
        top: window.innerWidth <= 768 ? "50%" : "25.5%",
        left: window.innerWidth <= 768 ? "50%" : "17%",
        x: window.innerWidth <= 768 ? "-50%" : 0,
        y: window.innerWidth <= 768 ? "-50%" : 0,
        width: `${rect.width}px`,
        height: '400px',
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
            initial={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
            animate={{
              top: transitionTarget.top,
              left: transitionTarget.left,
              width: transitionTarget.width,
              height: transitionTarget.height,
              borderRadius: 16,
            }}
            exit={{
              opacity: 0,
              transition: { duration: 0.2 }
            }}
            transition={{
              type: "spring",
              stiffness: 160,
              damping: 24,
              mass: 0.8,
            }}
            style={{ 
              position: "fixed",
              zIndex: 1000,
              objectFit: "contain",
              willChange: "top, left, width, height",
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

        <div
          className="flex flex-row flex-wrap my-20 mx-auto w-full justify-between md:justify-center gap-4"
          style={{
            padding: "1rem",
            paddingLeft: "10px",
            paddingRight: "10px",
          }}>
          <motion.div
            className="circle absolute top-[-22%] right-[-15%] md:block hidden"
            style={{
              width: "500px",
              height: "500px",
              borderRadius: "50%",
              backgroundColor: watch?.color,
            }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1, ease: "easeInOut" }}></motion.div>

          {/* Left Column - Image Gallery */}
          <div className="w-full md:w-[680px] justify-center items-center bg-[#F2F2F2] p-4">
            <div className="mt-6">
              <BackButton />
            </div>
            <div className="flex w-full justify-end mt-4 text-3xl items-center gap-3">
              <button
                type="button"
                onClick={handleShare}
                title="Share this watch"
                className="text-gray-400 hover:text-[#C40D2E] transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleLike}
                onMouseEnter={() => !liked && setHovered(true)}
                onMouseLeave={() => setHovered(false)}>
                <FontAwesomeIcon
                  icon={liked || hovered ? faSolidHeart : faRegularHeart}
                  className="text-[#C40D2E] rounded mr-4 cursor-pointer"
                />
              </button>
            </div>
            <div className="w-full flex justify-center flex-wrap gap-4">
              {/* Main Image Container */}
              <div
                className="h-[400px] w-[400px] flex items-center justify-center relative"
                ref={mainImageContainerRef}
                style={{
                  visibility: showAnimatedImage ? "hidden" : "visible",
                  opacity: showAnimatedImage ? 0 : 1,
                  transition: "opacity 0.3s ease",
                }}>
                {!mainImageLoaded && (
                  <div className="absolute inset-0 bg-gray-200 animate-pulse rounded-lg"></div>
                )}
                {imageSrc && (
                  <img
                    src={imageSrc}
                    className={`max-w-full max-h-full object-contain ${!mainImageLoaded ? 'opacity-0' : 'opacity-100 transition-opacity duration-300'} cursor-zoom-in`}
                    loading="eager"
                    alt={watch?.title || "Watch image"}
                    onLoad={() => setMainImageLoaded(true)}
                    onClick={() => handleImageClick(imageSrc)}
                  />
                )}
              </div>

              {/* Additional Images Container */}
              <div className="h-[500px] w-[500px] flex flex-col items-center ">
                {Array.isArray(watch?.watch_images) &&
                  watch.watch_images.map((img, i) => (
                    <div key={i} className="relative w-full h-full mb-4">
                      {!imageCache.has(img) && (
                        <div className="absolute inset-0 bg-gray-200 animate-pulse rounded-lg"></div>
                      )}
                      <img
                        src={img}
                        className={`w-full h-full object-contain mx-auto ${!imageCache.has(img) ? 'opacity-0' : 'opacity-100 transition-opacity duration-300'} cursor-zoom-in`}
                        loading="lazy"
                        alt={`${watch?.title || "Watch"} ${i}`}
                        onLoad={() => setAdditionalImagesLoaded(prev => prev + 1)}
                        onClick={() => handleImageClick(img)}
                      />
                    </div>
                  ))}
              </div>
            </div>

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
            className="w-full md:w-[600px] z-10">
{/* <span className="text-[9px]  text-[#C40D2E] ">{watch?.technical_data.reference}</span> //! Reference sometimes couse problme idk why */}
            <h2 className="text-3xl font-bold">{watch?.title} </h2>
            <p className="text-sm text-[#6B7280] mb-2 ">{watch?.subtitle}</p>
            <p className="mb-2 text-[#C40D2E] text-[25px]">
              {watch?.price !== undefined
                ? formatCurrency(watch.price)
                : "$0.00"}{" "}
              <span className="text-sm text-[#6B7280]">USD</span>
            </p>
            <p>
              <span className="text-[#6B7280]">Review:</span>{" "}
              <span className="text-[13px]">
                {watch?.review} {watch?.review && renderStars(watch.review)}
              </span>
            </p>

            {/* "Add to Cart" Button */}
            <motion.button
              initial={{ y: 20, scale: 0.8 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, scale: 0.8 }}
              transition={{
                duration: 0.3,
                delay: 0.4
              }}
               onClick={()=> addItem(watch)}
              className="btn__Add from-center mt-10 mb-8 rounded-[10px] w-full md:w-[400px]"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}>
              Add to Cart
            </motion.button>

            <div className="flex flex-wrap Made__in w-[80%] justify-center md:justify-between">
              <div className="mr-4 text-[18px] ">
                <FontAwesomeIcon icon={faCheck} className="mr-2 text-[gray]" />{" "}
                {watch?.warranty}-years warranty
              </div>
              <div className="mr-4 text-[18px]">
                <FontAwesomeIcon icon={faCheck} className="mr-2 text-[gray]" />{" "}
                {watch?.made_in}
              </div>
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
                content={watch?.case_materials?.map((item) => item.material)}
                iconClass="plus-icon"
              />
              {watch?.technical_data &&
                typeof watch.technical_data === "object" && (
                  <AccordionItem
                    title="Technical Data"
                    content={Object.entries(watch.technical_data).map(
                      ([key, value]) => (
                        <p key={key}>
                          <strong>{key}:</strong> {value}
                        </p>
                      )
                    )}
                    iconClass="plus-icon"
                  />
                )}
              {watch?.features && typeof watch.features === "object" && (
                <AccordionItem
                  title="Features"
                  className="flex flex-row flex-wrap gap-3"
                  content={Object.entries(watch.features).map(
                    ([key, value]) => (
                      <p className="bg-gray-200 text-black font-medium px-4 py-2 rounded-[15px]" key={key}>{value}</p>
                    )
                  )}
                  iconClass="plus-icon"
                />
              )}
            </motion.div>
          </motion.div>
        </div>

        {/* Additional Sections */}
        {!showAnimatedImage && watch?.case_materials && (
          <KeyMaterials caseMaterial={watch.case_materials} />
        )}
        {videoSrc && videoSrc.length !== 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="video-container w-full max-w-5xl mx-auto my-10 h-[80vh]">
            <video
              controls
              width="100%"
              style={{ borderRadius: "10px" }}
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