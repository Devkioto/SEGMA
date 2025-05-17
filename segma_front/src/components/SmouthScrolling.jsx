import { useEffect, useState } from 'react';
import Lenis from '@studio-freight/lenis';

const SmoothScrolling = ({ children }) => {
  const [isMobile, setIsMobile] = useState(false);
  const [lenisInstance, setLenisInstance] = useState(null);

  useEffect(() => {
    const checkIfMobile = () => {
      return (
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      );
    };

    const mobileStatus = checkIfMobile();
    setIsMobile(mobileStatus);

    if (!mobileStatus) {
      const lenisOptions = {
        lerp: 0.08,
        duration: 1.2,
        smoothWheel: true,
        smoothTouch: false,
        touchMultiplier: 1.5,
        wheelMultiplier: 1.2,
        infinite: false,
      };
      const lenisInstance = new Lenis(lenisOptions);

      setLenisInstance(lenisInstance);

      // Custom scroll handler
      lenisInstance.on('scroll', (e) => {
        const scrollableElements = document.querySelectorAll('.scrollable-content');
        let shouldStop = false;
        
        scrollableElements.forEach(el => {
          if (el.contains(e.target)) {
            shouldStop = true;
          }
        });

        if (shouldStop) {
          lenisInstance.stop();
          setTimeout(() => lenisInstance.start(), 100);
        }
      });

      let animationFrameId;
      const animate = (time) => {
        lenisInstance.raf(time);
        animationFrameId = requestAnimationFrame(animate);
      };
      animationFrameId = requestAnimationFrame(animate);

      const handleResize = () => lenisInstance.resize();
      window.addEventListener('resize', handleResize);

      return () => {
        cancelAnimationFrame(animationFrameId);
        lenisInstance.destroy();
        window.removeEventListener('resize', handleResize);
      };
    }
  }, []);

  useEffect(() => {
    if (!isMobile) {
      document.documentElement.classList.add('lenis', 'lenis-smooth');
      return () => {
        document.documentElement.classList.remove('lenis', 'lenis-smooth');
      };
    }
  }, [isMobile]);

  return children || null;
};

export default SmoothScrolling;
