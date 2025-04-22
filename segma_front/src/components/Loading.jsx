import React, { useEffect, useRef } from 'react';

const Loading = () => {
  const path1Ref = useRef(null);
  const path2Ref = useRef(null);

  useEffect(() => {
    const path1Length = path1Ref.current.getTotalLength();
    const path2Length = path2Ref.current.getTotalLength();

    // Set the stroke-dasharray and stroke-dashoffset based on path length
    path1Ref.current.style.strokeDasharray = path1Length;
    path2Ref.current.style.strokeDasharray = path2Length;

    path1Ref.current.style.strokeDashoffset = path1Length;
    path2Ref.current.style.strokeDashoffset = path2Length;
  }, []);

  return (
    <div className="w-24 h-24 animate-draw">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 36"
        fill="none"
        stroke="#C40D2E"
        strokeWidth="2"
        className="w-full h-full">
        <path
          d="M32 27.0736V9.06376L15.8698 0V14.4392L19.3363 12.5951V5.66975L28.8341 10.9864V25.1313L19.3363 30.3302V34.0816L32 27.0736Z"
          className="animate-logo-draw"
          ref={path1Ref}
        />
        <path
          d="M0 9.06376V27.0736L15.8698 36V22.0708L12.5636 23.9738V30.3302L3.40639 25.1313V10.9864L12.5636 5.66975V1.88828L0 9.06376Z"
          className="animate-logo-draw delay-[200ms]"
          ref={path2Ref}
        />
      </svg>
    </div>
  );
};

export default Loading;
