// components/SmoothScrolling.jsx
import { useEffect, useState } from 'react';
import Lenis from '@studio-freight/lenis';

const SmoothScrolling = ({ children }) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // More reliable mobile detection
    const checkIfMobile = () => {
      return (
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) // iPad Pro detection
      );
    };

    const mobileStatus = checkIfMobile();
    setIsMobile(mobileStatus);

    if (!mobileStatus) {
      const lenis = new Lenis({
        lerp: 0.08, // Smoother value
        duration: 1.2,
        smoothWheel: true,
        smoothTouch: false,
        touchMultiplier: 1.5,
        wheelMultiplier: 1.2,
        infinite: false,
      });

      // Performance-optimized RAF
      let animationFrameId;
      const animate = (time) => {
        lenis.raf(time);
        animationFrameId = requestAnimationFrame(animate);
      };
      animationFrameId = requestAnimationFrame(animate);

      // Handle resize events
      const handleResize = () => lenis.resize();
      window.addEventListener('resize', handleResize);

      return () => {
        cancelAnimationFrame(animationFrameId);
        lenis.destroy();
        window.removeEventListener('resize', handleResize);
      };
    }
  }, []); // Empty dependency array ensures this runs once

  // Optional: Add CSS class to body when Lenis is active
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