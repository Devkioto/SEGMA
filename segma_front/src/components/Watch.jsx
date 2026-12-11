import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { formatCurrency } from '../utils/cartUtils';
import { useMediaQuery } from '../hooks/useMediaQuery';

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

// mobileLimit: max watches shown on small screens (≤768px); omit to show all.
function Watch({ WatchList, title, subtitle, revealImagesSequentially = false, mobileLimit }) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isSmallScreen = useMediaQuery('(max-width: 768px)');
  // Only start the sequential reveal once the grid is on screen, so sections
  // that start off-screen (e.g. the Home page horizontal scroll) still animate.
  const gridRef = useRef(null);
  const gridInView = useInView(gridRef, { once: true });
  const displayedWatches = useMemo(
    () => (mobileLimit && isSmallScreen ? WatchList.slice(0, mobileLimit) : WatchList),
    [WatchList, mobileLimit, isSmallScreen]
  );
  const placeholderCount = mobileLimit && isSmallScreen ? mobileLimit : 10;
  const [readyImageKeys, setReadyImageKeys] = useState(() => new Set());
  const [revealedImageKeys, setRevealedImageKeys] = useState(() => new Set());
  const [nextImageIndex, setNextImageIndex] = useState(0);
  const imageSequenceKeys = displayedWatches.map(
    (item, index) => `${item.id ?? index}:${item.main_img}`
  );
  const imageSequenceSignature = JSON.stringify(imageSequenceKeys);
  const nextImageKey = imageSequenceKeys[nextImageIndex];
  const nextImageReady = nextImageKey
    ? readyImageKeys.has(nextImageKey)
    : false;

  useEffect(() => {
    if (revealImagesSequentially) {
      setRevealedImageKeys(new Set());
      setNextImageIndex(0);
    }
  }, [imageSequenceSignature, revealImagesSequentially]);

  useEffect(() => {
    if (!revealImagesSequentially || !gridInView || !nextImageReady) {
      return;
    }

    const timer = setTimeout(() => {
      setRevealedImageKeys((keys) => new Set(keys).add(nextImageKey));
      setNextImageIndex((index) => index + 1);
    }, nextImageIndex === 0 ? 0 : 120);

    return () => clearTimeout(timer);
  }, [
    gridInView,
    imageSequenceSignature,
    nextImageIndex,
    nextImageKey,
    nextImageReady,
    revealImagesSequentially,
  ]);

  const handleWatchClick = (e, item) => {
    const img = e.currentTarget.querySelector('img');
    const rect = img.getBoundingClientRect();
    
    navigate(`/details/${item.id}`, {
      state: {
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
        src: item.main_img,
        name: item.title,
        price: item.price
      }
    });
  };

  return (
    <motion.div
      ref={gridRef}
      id="Watch__exclusive"
      className="py-5 grid  grid-cols-1 items-center sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-10 w-full"
    >
      {(title || subtitle) && (
        <motion.div
          className="col-span-2 justify-self-center"
          id="text__exclusive__watch"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.5 }}
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
          }}
        >
          {subtitle && <p className="text-[20px] md:ml-10">{subtitle}</p>}
          {title && (
            <h1 className="justify-self-center md:ml-10">
              <p className="text__title  ">{title}</p>
              <p>Timepieces</p>
            </h1>
          )}
        </motion.div>
      )}

      {displayedWatches.length === 0 &&
        Array.from({ length: placeholderCount }, (_, i) => (
          <div key={i} className="watch__skeleton h-auto w-[190px] justify-self-center">
            <div className="watch__img w-[200px] h-[200px] bg-gray-200 animate-pulse rounded-lg" />
            <div className="mt-3 h-3 bg-gray-200 animate-pulse rounded w-3/4 mx-auto" />
            <div className="mt-2 h-3 bg-gray-200 animate-pulse rounded w-1/2 mx-auto" />
          </div>
        ))}

      {displayedWatches.map((item, index) => {
        const imageKey = imageSequenceKeys[index];
        const imageRevealed =
          !revealImagesSequentially || revealedImageKeys.has(imageKey);

        const markImageReady = () => {
          if (revealImagesSequentially) {
            setReadyImageKeys((keys) => new Set(keys).add(imageKey));
          }
        };

        return (
          <motion.div
            key={item.id || index}
            className="cursor-pointer h-auto w-[190px] justify-self-center group"
            id="exclusive__watch__card"
            initial={revealImagesSequentially ? { opacity: 0 } : false}
            animate={
              revealImagesSequentially
                ? { opacity: imageRevealed ? 1 : 0 }
                : undefined
            }
            transition={
              revealImagesSequentially
                ? { duration: 1.1  }
                : undefined
            }
            onClick={(e) => handleWatchClick(e, item)}
          >
            <img
              src={item.main_img}
              style={{
                width: '200px',
                height: '200px',
                visibility: imageRevealed ? 'visible' : 'hidden',
              }}
              onLoad={markImageReady}
              onError={markImageReady}
              className="w-auto h-auto max-w-full object-contain transition duration-200 ease-in-out group-hover:scale-110 watch__img"
              alt={item.title}
            />
            <br />

            <div style={{ visibility: imageRevealed ? 'visible' : 'hidden' }}>
              <p className="w-full text-center text-sm font-semibold text-gray-500">
                {item.title}
              </p>
              <p className="text-gray-500 text-sm text-center">
                {formatCurrency(item.price)}
              </p>
              {item.seller?.type === "member" && (
                <p className="mt-1.5 text-center">
                  <span className="inline-block rounded-full border border-neutral-300 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
                    Private seller
                  </span>
                </p>
              )}
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export default Watch;