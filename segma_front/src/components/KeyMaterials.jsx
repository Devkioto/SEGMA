import React, { useState } from 'react';
import { motion } from 'framer-motion';
import './KeyMaterials.css';

const variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.5 } }
};

function KeyMaterials({ caseMaterial }) {
  const [selectedMaterial, setSelectedMaterial] = useState(caseMaterial[0]);

  const handleMaterialSelect = (material) => {
    setSelectedMaterial(material);
  };

  const materialDetails = {
    sednaGold: {
      title: 'SEDNA™ GOLD',
      description: 'Sedna™ Gold is an 18K rose gold alloy that contains copper and palladium for color and durability. It is used for select OMEGA watch models.',
      img : "../../public/keyMaterials/SednaGold.webp"
    },
    stainlessSteel: {
      title: 'STAINLESS STEEL',
      description: 'Stainless steel is certainly the most conventional of watchmaking materials for outer craftsmanship, and offers beauty, strength and affordability. OMEGA uses 316L stainless steel. Known for its corrosion-resistance and high lustre after polishing, this material is often the ideal choice for watches in both daily-use and high-stress situations such as diving and adventure.',
      img : "../../public/keyMaterials/stainlessSteel.webp"
    },
    diamonds: {
      title: 'DIAMONDS',
      description: 'Diamond is recognised as the hardest material on Earth, graded 10 on the Mohs hardness scale, and is the only gem made entirely of carbon. In nature, it can only be formed under high temperature and pressure conditions that exist within a specific depth range (~100 miles) beneath the Earth s surface. To decorate its timepieces and jewellery, OMEGA uses "Top Wesselton" white diamonds with CLARITY ranging from pure to VVS (Very Very Small inclusions). Along with choosing the best weight in CARAT, the CUT is also carefully selected in order to maximise brightness and scintillation. It goes without saying that OMEGA is a certified member of the non-profit Responsible Jewellery Council (RJC), assuring customers that its processes involving people, materials and the environment are ethical and fair.',
      img : "../../public/keyMaterials/Daimand.webp"
    },
    sapphireCrystal: {
      title: 'SAPPHIRE CRYSTAL',
      description: 'Sapphire crystal is used in watchmaking for its hardness and scratch-resistance, commonly used for watch faces and exhibition case backs.',
      img : "../../public/keyMaterials/sapphireCrystal.webp"
    },
    Motherofpearl:{
      title: 'Mother of Pearl',
      description:'Also known as "nacre", mother-of-pearl is an organic-inorganic composite material produced by some molluscs as an inner shell layer, similar to pearls. It is strong, resilient and iridescent, with changing colours depending on the wavelengths of light at different viewing angles. Produced with exquisite skill and delicacy, OMEGAs ladies collection offers mother-of-pearl dials of top quality, enhanced with specific attributes.',
      img : "../../public/keyMaterials/Motherofpearl.webp"
    },
    YellowGold:{
      title: 'YELLOW GOLD',
      description: "Gold in its pure form (24K) is slightly reddish yellow and very soft. It is usually alloyed with other base metals for a diverse variety of uses. Considered to be the premium standard in watch and jewellery making, 18K golds (with at least 75% pure gold) provides the ultimate balance between purity and usefulness. Traditional 18K yellow gold is alloyed with copper-silver and offers an excellent resistance to corrosion, while being highly bio-chemically inert. It provides a beautiful hue that suits wearers even with sensitive skin.",
      img : "../../public/keyMaterials/YellowGold.webp"
    }
  };

  return (
    <div className='w-full bg-black  flex justify-end  hidden md:flex '>

        <motion.img className='' variants={variants} initial="hidden" animate="visible" src={materialDetails[selectedMaterial]?.img} alt={materialDetails[selectedMaterial]?.title} />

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
  );
}

export default KeyMaterials;

