import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import Lenis from 'lenis';

const SmoothScrolling = ({ children }) => {
  const { pathname } = useLocation();
  const isEnabledPage =
    matchPath('/', pathname) !== null ||
    matchPath('/catalogue', pathname) !== null ||
    matchPath('/details/:id', pathname) !== null;

  useEffect(() => {
    const isMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    if (!isEnabledPage || isMobile) {
      return undefined;
    }

    const lenisInstance = new Lenis({
      lerp: 0.08,
      duration: 1.2,
      smoothWheel: true,
      smoothTouch: false,
      touchMultiplier: 1.5,
      wheelMultiplier: 1.2,
      infinite: false,
    });

    document.documentElement.classList.add('lenis', 'lenis-smooth');

    let resumeTimer;
    lenisInstance.on('scroll', (event) => {
      const scrollableElements = document.querySelectorAll('.scrollable-content');
      const shouldStop = Array.from(scrollableElements).some((element) =>
        element.contains(event.target)
      );

      if (shouldStop) {
        lenisInstance.stop();
        window.clearTimeout(resumeTimer);
        resumeTimer = window.setTimeout(() => lenisInstance.start(), 100);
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
      window.clearTimeout(resumeTimer);
      lenisInstance.destroy();
      window.removeEventListener('resize', handleResize);
      document.documentElement.classList.remove('lenis', 'lenis-smooth');
    };
  }, [isEnabledPage]);

  return children || null;
};

export default SmoothScrolling;
