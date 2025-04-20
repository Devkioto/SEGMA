import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Link } from 'react-router-dom';
import W1 from '../assets/images/W1.png';
import Header from './Header';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar, faStarHalfStroke } from '@fortawesome/free-solid-svg-icons';

const getImage = (filename) => {
  try {
    return `/public/${filename}`;
  } catch (err) {
    console.warn(`Image not found: ${filename}`);
    return null;
  }
};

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
  const { id } = useParams(); // Get watch ID from URL
  const [watch, setWatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    axios.get(`http://localhost:3001/watches/${id}`)
      .then(res => {
        setWatch(res.data);
        setLoading(false);
      })
      .catch(err => {
        setError('Failed to fetch watch details');
        setLoading(false);
      });
  }, [id]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>{error}</p>;
  if (!watch) return <p>No watch found.</p>;

  const imageSrc = getImage(watch.src);

  return (
    <>
      <Header />
      <div className='flex flex-row flex-wrap border-2 h-[764px] my-20 mx-auto w-[90%] justify-between' style={{ padding: '1rem' }}>
        <div className='w-[680px] justify-center items-center'>
          <div className='bg-[#E5E7EB]'>
            {imageSrc && (
              <img
                src={imageSrc}
                className='mx-auto py-4'
                alt={watch.title}
                style={{ maxWidth: '300px', marginBottom: '1rem' }}
              />
            )}
          </div>
          <div className='flex flex-row flex-wrap justify-center'>
            <Link className='mr-4 bg-[#C40D2E] text-white px-4 py-2 w-[200px] text-center mb-4'>View in 3D</Link>
            <Link className='mr-4 bg-[#C40D2E] text-white px-4 py-2 w-[200px] text-center mb-4'>Try Ar View</Link>
          </div>
        </div>
        <div className='w-[600px] border-2 border-[#E5E7EB]'>
          <h2 className='text-3xl font-bold'>{watch.title}</h2>
          <p className='text-sm text-[#6B7280] mb-4'>Limited Edition Automatic Watch</p>
          <p className='mb-4  text-[#C40D2E] text-[25px]'> ${watch.price} <span className='text-sm text-[#6B7280]'>USD</span></p>
          <p>
            <strong>Review:</strong> {watch.review} {renderStars(watch.review)}
          </p>
          <p><strong>Case Material:</strong></p>
          <div>
            {watch.caseMaterial.map((material, index) => (
              <label key={material} className="block">
                <input type="radio" name="caseMaterial" value={material} />
                {material}
              </label>
            ))}
          </div>
          <p><strong>Strap Option:</strong> {watch.strapOption}</p>
          <p><strong>Description:</strong> {watch.description}</p>
        </div>
      </div>
    </>
  );
}

export default WatchDetails;

