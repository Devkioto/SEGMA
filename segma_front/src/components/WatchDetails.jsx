import React, { useEffect, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCamera, faCheck, faCube, faStar, faStarHalfStroke } from '@fortawesome/free-solid-svg-icons';
import { faHeart } from '@fortawesome/free-regular-svg-icons';
import { motion, AnimatePresence } from 'framer-motion';
import AccordionItem from './AccordionItem ';
import Layout from '../components/Layout';
import KeyMaterials from './KeyMaterials';
import { useWatch } from '../hooks/useWatch';
import { getImage, getVideo } from '../utils/imgUtils';
import "./WatchDetails.css";
const renderStars = (rating) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  const stars = [];

  for (let i = 0; i < fullStars; i++) {
    stars.push(<span key={`full-${i}`} className="text-yellow-500"><FontAwesomeIcon icon={faStar} /></span>);
  }

  if (hasHalfStar) {
    stars.push(<span key="half" className="text-yellow-500"><FontAwesomeIcon icon={faStarHalfStroke} /></span>);
  }

  for (let i = 0; i < emptyStars; i++) {
    stars.push(<span key={`empty-${i}`} className="text-gray-400"><FontAwesomeIcon icon={faStar} /></span>);
  }

  return stars;
};

function WatchDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const { watch, loading, error, watchFetched } = useWatch();
  const [showAnimatedImage, setShowAnimatedImage] = useState(true);

  useEffect(() => {
    if (id) watchFetched(id);
  }, [id, watchFetched]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>{error}</p>;

  const { rect, src } = state || {};
  const imageSrc = getImage(watch.src);
  const moreImgs = getImage(watch.moreImgs);
  const videoSrc = getVideo(watch.video);

  return (
    <Layout>
      {/* Animated flying image that disappears after animation */}
      <AnimatePresence>
      {showAnimatedImage && state?.rect && (
  <motion.img
    key="animated-image"
    src={getImage(src)}
    initial={{
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: 'auto',
      position: 'fixed',
      zIndex: 1000,
    }}
    animate={{
      top: window.innerWidth <= 768 ? '50%' : '20%',
      left: window.innerWidth <= 768 ? '50%' : '17%',
      x: window.innerWidth <= 768 ? '-50%' : 0,
      y: window.innerWidth <= 768 ? '-50%' : 0,
      width: window.innerWidth <= 768 ? Math.min(400, window.innerWidth * 0.8) : 400,
      height: 'auto',
      borderRadius: 16,
      duration: 0.5,
    }}
    exit={{
      opacity: 0,
      transition: { duration: 0.1 }
    }}
    transition={{
      type: 'easeInOut',
      stiffness: 50,
      damping: 25,
      mass: 1,
      duration: 1

    }}
    style={{ objectFit: 'cover' }}
    onAnimationComplete={() => setShowAnimatedImage(false)}
  />
)}
      </AnimatePresence>

      {/* Product details - always visible */}
      <motion.div
        initial={{ opacity: 0.7 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className='flex flex-row flex-wrap my-20 mx-auto w-full justify-between md:justify-center gap-4' style={{ padding: '1rem', paddingLeft: '10px', paddingRight: '10px' }}>
          <motion.div
            className="circle absolute top-[-22%] right-[-15%] md:block hidden"
            style={{ width: '500px', height: '500px', borderRadius: '50%', backgroundColor: watch.colorOfWatch }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1, ease: 'easeInOut' }}
          ></motion.div>
          
          {/* Left Column - Image Gallery */}
          <div className='w-full md:w-[680px] justify-center items-center bg-[#F2F2F2] p-4'>
            <div className='flex w-full justify-end mt-4 text-3xl'>
              <FontAwesomeIcon icon={faHeart} className='mr-4 text-[#C40D2E]' />
            </div>
            <div className='w-full flex justify-center flex-wrap gap-4'>
  {/* Main image container - maintains space during animation */}
  <div 
    className='h-[400px] w-[400px] flex items-center justify-center'
    style={{ 
      visibility: showAnimatedImage ? 'hidden' : 'visible',
      opacity: showAnimatedImage ? 0 : 1,
      transition: 'opacity 0.3s ease'
    }}
  >
    {imageSrc && (
      <img
        src={imageSrc}
        className='max-w-full max-h-full object-contain'
        loading='lazy'
        alt={watch.title}
      />
    )}
  </div>
  
  {/* Additional images container */}
  <div className='h-[400px] w-[400px] flex flex-col items-center'>
    {  Array.isArray(watch.moreImgs) && watch.moreImgs.map((img, i) => (
      <img
        key={i}
        src={getImage(img)}
        className='max-w-full max-h-full object-contain'
        loading='lazy'
        alt={`${watch.title} ${i}`}
        style={{ marginBottom: '1rem' }}
      />
    ))}
  </div>
</div>
            
            <div className='flex flex-row flex-wrap justify-center mt-4 '>
              <Link className='mr-4 bg-[#C40D2E] text-white px-4 py-2 w-[200px] text-center mb-4 hover:bg-[#a30e0e] transition duration-300 ease-in-out rounded-[5px]'>
                <FontAwesomeIcon icon={faCube} /> View in 3D
              </Link>
              <Link className='mr-4 bg-[#C40D2E] text-white px-4 py-2 w-[200px] text-center mb-4 hover:bg-[#a30e0e] transition duration-300 ease-in-out rounded-[5px]'>
                <FontAwesomeIcon icon={faCamera} /> Try AR View
              </Link>
            </div>
          </div>
          
          {/* Right Column - Product Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3 }}
            className='w-full md:w-[600px] z-10'
          >
            <h2 className='text-3xl font-bold'>{watch.title}</h2>
            <p className='text-sm text-[#6B7280] mb-4'>{watch.underTitle}</p>
            <p className='mb-2 text-[#C40D2E] text-[25px]'> ${watch.price} <span className='text-sm text-[#6B7280]'>USD</span></p>
            <p>
              <span className='text-[#6B7280]'>Review:</span> <span className='text-[13px]'>{watch.review} {renderStars(watch.review)}</span>
            </p>
            
            <motion.div
              initial={{ y: 20, scale: 0.8 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, scale: 0.8 }}
              transition={{ duration: 0.3 }}
              className="btn__Add from-center mt-10 mb-8 rounded-[10px] w-full md:w-[400px]"
            >
              Add to Cart
            </motion.div>
            
            <div className='flex flex-wrap Made__in w-[400px] justify-center md:justify-between'>
              <div className='mr-4 text-[18px]'><FontAwesomeIcon icon={faCheck} className='mr-2 text-[gray]' /> {watch.warranty}-years warranty</div>
              <div className='mr-4 text-[18px]'> <FontAwesomeIcon className='mr-2 text-[gray]' icon={faCheck} /> {watch.madeIn}</div>
            </div>
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="mx-auto mt-5"
            >
              <AccordionItem
                title="Description"
                content={watch.description}
                iconClass="plus-icon"
              />
              <AccordionItem
                title="Case Material"
                content={watch.caseMaterial}
                iconClass="plus-icon"
              />
              {watch.technicalData && typeof watch.technicalData === 'object' && (
                <AccordionItem
                  title="Technical Data"
                  content={Object.entries(watch.technicalData).map(([key, value], index) => (
                    <p key={index}>
                      <strong>{key}:</strong> {value}
                    </p>
                  ))}
                  iconClass="plus-icon"
                />
              )}
              {watch.features && typeof watch.features === 'object' && (
                <AccordionItem
                  title="Features"
                  content={Object.entries(watch.features).map(([key, value], index) => (
                    <p key={index}>
                      - {value}
                    </p>
                  ))}
                  iconClass="plus-icon"
                />
              )}
            </motion.div>
          </motion.div>
        </div>
        
        {/* Additional Sections */}
        {!showAnimatedImage && watch.caseMaterial && (
          <KeyMaterials caseMaterial={watch.caseMaterial} />
        )}
        
        { videoSrc && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="video-container w-full max-w-4xl mx-auto my-10 h-[80vh]"
          >
            <video
              controls
              width="100%"
              style={{ borderRadius: "10px" }}
              autoPlay
              loop
            >
              <source src={videoSrc} />
            </video>
          </motion.div>
        )}
        
        {!showAnimatedImage && (
          <div style={{ overflow: 'hidden' }}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
              onAnimationStart={() => document.body.style.overflow = 'hidden'}
              onAnimationComplete={() => document.body.style.overflow = 'auto'}
              
            >

            </motion.div>
          </div>
        )}
      </motion.div>
    </Layout>
  );
}

export default WatchDetails;
