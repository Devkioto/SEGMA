import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import './KeyMaterials.css';
import { getImage } from '../utils/imgUtils';
import { getKeyMaterials } from '../services/getKeyMaterials';
const variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 1 } }
};


function KeyMaterials({ caseMaterial }) {
  const [selectedMaterial, setSelectedMaterial] = useState(caseMaterial[0]);

  const handleMaterialSelect = (material) => {
    setSelectedMaterial(material);
  };


  useEffect(() => {

    const fetchMaterialDetails = async () => {
      try {
        const response = await getKeyMaterials();
        setMaterialDetails(response.data);
      } catch (error) {
        console.error('Error fetching material details:', error);
      }
    };

    fetchMaterialDetails();

  }, []);

  const [materialDetails, setMaterialDetails] = useState();
  

  return (
    <>
    <motion.h2 className='text-[20px] p-5 w-full text-center' variants={variants} initial="hidden" whileInView="visible">Key Materials</motion.h2>


    {
      materialDetails && <div className='w-full bg-black  flex justify-end  hidden md:flex '>

      <motion.img className='' variants={variants} initial="hidden" animate="visible" src={getImage(materialDetails[selectedMaterial]?.img , "keyMaterials")} alt={materialDetails[selectedMaterial]?.title} />

    <motion.div className="watch-materials w-1/2 absolute" variants={variants} initial="hidden" animate="visible">
      <nav className="material-nav">
        {caseMaterial.map((material) => (
          <span
            key={material}
            className={selectedMaterial === material ? 'active' : ''}
            onClick={() => handleMaterialSelect(material)}
          >
            {materialDetails[material]?.title}
          </span>
        ))}
      </nav>
      <div className="material-description p-4 mt-10">
        
        <h2>{materialDetails[selectedMaterial]?.title}</h2>
        <p>{materialDetails[selectedMaterial]?.description}</p>
      </div>
    </motion.div>
    
  </div>
    }
    </>
  );
}

export default KeyMaterials;

