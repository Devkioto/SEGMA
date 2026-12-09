// components/SmoothCursor.js
import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useLocation } from 'react-router-dom'; // Import useLocation

// Pages that keep the normal system cursor (the payment form is a Stripe
// iframe the custom cursor can't follow into)
const NO_CUSTOM_CURSOR = ['/payment'];

const SmoothCursor = () => {
  const cursorRef = useRef(null);
  const followerRef = useRef(null);
  const location = useLocation(); // Get current location
  const disabled = NO_CUSTOM_CURSOR.includes(location.pathname);

  useEffect(() => {
    // Skip on touch devices and on pages without the custom cursor
    if (disabled || 'ontouchstart' in window || navigator.maxTouchPoints) {
      return;
    }

    let posX = 0, posY = 0;
    let mouseX = 0, mouseY = 0;
    let isHovering = false;
    let animationId = null;
    
    const cursor = cursorRef.current;
    const follower = followerRef.current;
    
    // Initial setup
    gsap.set([cursor, follower], {
      xPercent: -50,
      yPercent: -50,
    });
    
    const handleMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    
    // Animation loop
    const animate = () => {
      // Apply different smoothing based on hover state
      const lag = isHovering ? 6 : 9;
      
      posX += (mouseX - posX) / lag;
      posY += (mouseY - posY) / lag;
      
      gsap.set(cursor, { x: mouseX, y: mouseY });
      gsap.set(follower, { x: posX, y: posY });
      
      animationId = requestAnimationFrame(animate);
    };
    
    animate();
    
    // Hover handlers
    const handleMouseEnter = () => {
      isHovering = true;
      gsap.to(follower, {
        scale: 2,
        duration: 0.3,
        ease: 'power2.out',
      });
    };
    
    const handleMouseLeave = () => {
      isHovering = false;
      gsap.to(follower, {
        scale: 1,
        duration: 0.3,
        ease: 'power2.out',
      });
    };
    
    // More comprehensive hover targets
    const hoverSelectors = [
      'a', 
      'button',
      'watch__img',
    ];
    
    let interactiveElements = [];
    
    const setupInteractiveElements = () => {
      interactiveElements = Array.from(document.querySelectorAll(hoverSelectors.join(',')));
      
      interactiveElements.forEach(el => {
        el.style.cursor = 'none'; // Hide default cursor
        el.addEventListener('mouseenter', handleMouseEnter);
        el.addEventListener('mouseleave', handleMouseLeave);
      });
    };
    
    // Initial setup
    setupInteractiveElements();
    
    // Hide cursor when mouse leaves window
    const handleMouseOut = () => {
      gsap.to([cursor, follower], { opacity: 0, duration: 0.3 });
    };
    
    const handleMouseOver = () => {
      gsap.to([cursor, follower], { opacity: 1, duration: 0.3 });
    };
    
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('mouseover', handleMouseOver);
    
    // Cleanup function
    const cleanup = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('mouseover', handleMouseOver);
      
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
      
      interactiveElements.forEach(el => {
        el.style.cursor = '';
        el.removeEventListener('mouseenter', handleMouseEnter);
        el.removeEventListener('mouseleave', handleMouseLeave);
      });
    };
    
    // Reset cursor position when route changes
    const resetCursorPosition = () => {
      gsap.set([cursor, follower], {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        opacity: 1,
        scale: 1
      });
      
      // Reinitialize interactive elements
      setupInteractiveElements();
    };
    
    // Call reset when location changes
    resetCursorPosition();
    
    return cleanup;
  }, [location.pathname, disabled]);

  if (disabled) return null;

  return (
    <>
      <div
        ref={cursorRef}
        className="custom-cursor"
        style={{
          position: 'fixed',
          pointerEvents: 'none',
          width: '8px',
          height: '8px',
          backgroundColor: 'var(--cursor-color, #000)',
          borderRadius: '50%',
          zIndex: 9999,
          mixBlendMode: 'difference',
          transform: 'translate(-50%, -50%)',
        }}
      />
      <div
        ref={followerRef}
        className="custom-cursor-follower"
        style={{
          position: 'fixed',
          pointerEvents: 'none',
          width: '35px',
          height: '35px',
          border: '1px solid var(--cursor-color, #000)',
          borderRadius: '50%',
          zIndex: 9998,
          transform: 'translate(-50%, -50%)',
          transition: 'border-color 0.3s ease',
        }}
      />
    </>
  );
};

export default SmoothCursor;