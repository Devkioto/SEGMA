import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCamera, faCheck, faCube, faStar, faStarHalfStroke,  } from '@fortawesome/free-solid-svg-icons';
import {faHeart} from '@fortawesome/free-regular-svg-icons';
import "./WatchDetails.css";
import { motion } from 'framer-motion';
import AccordionItem from './AccordionItem ';
import Layout from '../components/Layout';
import KeyMaterials from './KeyMaterials';

import { useWatch } from '../hooks/useWatch';
import { getImage } from '../utils/imgUtils';
import {getVideo} from '../utils/imgUtils';

// const Caracteristique = ['description', 'features', 'technical_data'];

const renderStars = (rating) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  const stars = [];

  for (let i = 0; i < fullStars; i++) {
    stars.push(<span key={`full-${i}`} className="text-yellow-500"><FontAwesomeIcon icon={faStar} /></span>);
  }

  if (hasHalfStar) {
    stars.push(<span key="half" className="text-yellow-500"><FontAwesomeIcon icon={faStarHalfStroke} /></span>); // Or use a half star icon if available
  }

  for (let i = 0; i < emptyStars; i++) {
    stars.push(<span key={`empty-${i}`} className="text-gray-400"><FontAwesomeIcon icon={faStar} /></span>);
  }

  return stars;
};

function WatchDetails() {
  const { id } = useParams();
  const { watch, loading, error, watchFetched } = useWatch();

  useEffect(() => {
    if (id) watchFetched(id);
  }, [id, watchFetched]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>{error}</p>;



  const imageSrc = getImage(watch.src);
  const moreImgs = getImage(watch.moreImgs);

  const videoSrc = getVideo(watch.videos); // if watch.videos = "video1.mp4"
  console.log(videoSrc);
  return (
    <>
    <Layout>
            

            <div className='flex flex-row flex-wrap  my-20 mx-auto w-full justify-between md:justify-center gap-4' style={{ padding: '1rem', paddingLeft: '10px', paddingRight: '10px' }}>
              {/*//! middle Circle */}
              <motion.div
                className="circle absolute top-[-22%] right-[-15%] md:block hidden"
                style={{ width: '500px', height: '500px', borderRadius: '50%', backgroundColor: watch.colorOfWatch }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1, ease: 'easeInOut' }}
              ></motion.div>
              <div className='w-full  md:w-[680px]   justify-center items-center bg-[#F2F2F2] p-4'>
                 <div className='flex w-full justify-end mt-4 text-3xl  '>
                 <FontAwesomeIcon icon={faHeart} className='mr-4 text-[#C40D2E]' />
                </div>
                <div className='w-full flex justify-center flex-wrap gap-4'>
                  {imageSrc && (
                    <img
                      src={imageSrc}
                      className=' '
                      loading='lazy'
                      alt={watch.title}
                      style={{ maxWidth: '500px ', marginBottom: '1rem' }}
                    />
                  )}
                  
                {Array.isArray(watch.moreImgs) && watch.moreImgs.map((img, i) => (
                  <img
                    key={i}
                    src={getImage(img)}
                    className=''
                    loading='lazy'
                    alt={`${watch.title} ${i}`}
                    style={{ maxWidth: '400px', marginBottom: '1rem' }}
                  />
                ))}

                
                </div>
                

                  
                
      
                <div className='flex flex-row flex-wrap justify-center mt-4'>
                  <Link className='mr-4  bg-[#C40D2E] text-white px-4 py-2 w-[200px] text-center mb-4 hover:bg-[#a30e0e] transition duration-300 ease-in-out rounded-[5px]'><FontAwesomeIcon icon={faCube} />  View in 3D</Link>
                  <Link className='mr-4 bg-[#C40D2E] text-white px-4 py-2 w-[200px] text-center mb-4 hover:bg-[#a30e0e] transition duration-300 ease-in-out rounded-[5px]'><FontAwesomeIcon icon={faCamera} /> Try Ar View</Link>
                </div>
                  
                  
      
              </div>
      
              {/*//! Right Section */}
              <div className='w-full md:w-[600px] z-10  '>
                <h2 className='text-3xl font-bold'>{watch.title}</h2>
                <p className='text-sm text-[#6B7280] mb-4'>{watch.underTitle}</p>
                <p className='mb-2  text-[#C40D2E] text-[25px]'> ${watch.price} <span className='text-sm text-[#6B7280]'>USD</span></p>
                <p>
                  <span className='text-[#6B7280]'>Review:</span> <span className='text-[13px]'>{watch.review} {renderStars(watch.review)}</span>
                </p>
      
                <div className="btn__Add from-center mt-10 mb-8 rounded-[10px] w-full md:w-[400px]  ">Add to Cart</div>
      
                <div className='flex d flex-wrap Made__in w-[400px] justify-center md:justify-between'>
                  <div className='mr-4 text-[18px]'><FontAwesomeIcon icon={faCheck} className='mr-2 text-[gray]' /> {watch.warranty}-years warranty</div>
                  <div className='mr-4 text-[18px] '> <FontAwesomeIcon className='mr-2 text-[gray]' icon={faCheck} /> {watch.madeIn}</div>
                </div>
                
                <div className="mx-auto mt-5">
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
</div>

              </div>
            </div>  
          <div>
        </div>



        {watch.caseMaterial && (
          <KeyMaterials  caseMaterial={watch.caseMaterial} />
        )}
        


        {videoSrc && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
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
            Your browser does not support the video tag.
          </video>
        </motion.div>
      )}


          </Layout>
    </>
  );
}

export default WatchDetails;


