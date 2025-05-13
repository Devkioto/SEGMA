import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getImage } from '../utils/imgUtils';
import { formatCurrency } from '../utils/cartUtils';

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

function Watch({ WatchList, title, subtitle }) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const displayedWatches = useMemo(() => (isMobile ? WatchList.slice(0, 6) : WatchList), [isMobile, WatchList]);

  const fadeInUp = useMemo(() => ({
    hidden: { opacity: 0, y: 40 },
    visible: (custom) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: custom * 0.1,
        duration: 0.6,
        ease: 'easeOut',
      },
    }),
  }), []);

  const handleWatchClick = (e, item) => {
    const img = e.currentTarget.querySelector('img');
    const rect = img.getBoundingClientRect();
    
    navigate(`/details/${item.id}`, {
      state: {
        rect,
        src: item.main_img,
        name: item.title,
        price: item.price
      }
    });
  };

  return (
    <motion.div
      id="Watch__exclusive"
      className="py-5 grid grid-cols-1 items-center sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 w-full"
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
              <p className="text__title">{title}</p>
              <p>Timepieces</p>
            </h1>
          )}
        </motion.div>
      )}

      {displayedWatches.map((item, index) => (
        <motion.div
          key={item.id || index}
          className="cursor-pointer w-[190px] justify-self-center group"
          id="exclusive__watch__card"
          custom={index}
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          onClick={(e) => handleWatchClick(e, item)}
        >
          <img
            src={item.main_img}
            loading="lazy"
            style={{width: '200px', height: '200px'}}
            className="w-auto h-auto transition duration-300 ease-in-out group-hover:scale-110"
            alt={item.title}
          />
          <br />

          <p className={`w-full text-center transition-transform duration-300 ease-in-out group-hover:scale-110 ${item.title.length > 20 ? 'text-sm' : 'text-lg'} font-semibold text-gray-600`}>
            {item.title}
          </p>
          <p className="text-gray-600 text-lg text-center transition-transform duration-300 ease-in-out group-hover:scale-110">
            {formatCurrency(item.price)} 
          </p>
        </motion.div>
      ))}
    </motion.div>
  );
}

export default Watch;