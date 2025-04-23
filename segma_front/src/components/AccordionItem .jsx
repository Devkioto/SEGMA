import React, { useState, useRef, useEffect } from 'react';
import gsap from 'gsap';

const AccordionItem = ({ title, content }) => {
  const [isOpen, setIsOpen] = useState(false);
  const contentRef = useRef();

  useEffect(() => {
    if (isOpen) {
      gsap.to(contentRef.current, {
        height: 'auto',
        opacity: 1,
        duration: 0.4,
        ease: 'power2.out',
      });
    } else {
      gsap.to(contentRef.current, {
        height: 0,
        opacity: 0,
        duration: 0.3,
        ease: 'power2.in',
      });
    }
  }, [isOpen]);

  return (
    <div className="overflow-hidden">
      <button
        className="w-full text-left py-4 px-6 flex justify-between items-center"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span
          style={{
            WebkitFontSmoothing: 'antialiased',
            appearance: 'auto',
            boxSizing: 'border-box',
            color: '#C40D2E',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 700,
            letterSpacing: '0.56px',
            lineHeight: '18px',
            padding: '5px 0px',
            position: 'relative',
            textAlign: 'left',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </span>
        <span
          className={`relative w-5 h-5 transition-transform duration-300 ${
            isOpen ? 'minus-icon' : 'plus-icon'
          }`}
        ></span>
      </button>

      <div
        ref={contentRef}
        className="px-6 text-[#555555] text-[15px] overflow-hidden"
        style={{ height: 0, opacity: 0 }}
      >
        {Array.isArray(content) ? (
          content.map((item, index) => (
            <div className="py-2" key={index}>
              {item}
            </div>
          ))
        ) : (
          <div className="py-2">{content}</div>
        )}
      </div>
    </div>
  );
};

export default AccordionItem;
