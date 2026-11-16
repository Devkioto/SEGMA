import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import "./KeyMaterials.css";
import { getImage } from "../utils/imgUtils";
import { getCaseMaterials } from "../services/CaseMaterialsApi";
const variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 1 } },
};

function KeyMaterials({ caseMaterial }) {
  if (!caseMaterial || caseMaterial.length === 0) {
    return null;
  }

  const [selectedMaterial, setSelectedMaterial] = useState(caseMaterial[0].id);

  const handleMaterialSelect = (material_id) => {
    setSelectedMaterial(material_id);
  };

  useEffect(() => {
    const fetchMaterialDetails = async () => {
      try {
        const response = await getCaseMaterials();
        setMaterialDetails(response.data);
      } catch (error) {
        console.error("Error fetching material details:", error);
      }
    };

    fetchMaterialDetails();
  }, []);

  const [materialDetails, setMaterialDetails] = useState();

  return (
    <>
      <motion.h2
        className="text-[20px] p-5 w-full text-center"
        variants={variants}
        initial="hidden"
        whileInView="visible">
        Key Materials
      </motion.h2>

      {materialDetails && (
        <div className="w-full bg-black  justify-end  hidden md:flex space-between ">
          <motion.img
            className="w-full h-auto"
            variants={variants}
            initial="hidden"
            animate="visible"
            src={
              materialDetails.find(
                (material) => material.id === selectedMaterial
              )?.image_path
            }
            alt={materialDetails[selectedMaterial]?.material}
          />

          <motion.div
            className="watch-materials w-1/2 absolute mt-10 right-0 bg-black/80 text-white"
            variants={variants}
            initial="hidden"
            animate="visible">
            <nav className="material-nav ">
              {caseMaterial.map((material) => (
                <span
                  key={material.id}
                  className={selectedMaterial === material.id ? "active" : ""}
                  onClick={() => handleMaterialSelect(material.id)}>
                  {
                    materialDetails.find(
                      (case_material) => case_material.id === material.id
                    )?.material
                  }
                </span>
              ))}
            </nav>
            <div className="material-description p-4 mt-10">
              <h2>
                {
                  materialDetails.find(
                    (case_material) => case_material.id === selectedMaterial
                  )?.material
                }
              </h2>
              <p>
                {
                  materialDetails.find(
                    (case_material) => case_material.id === selectedMaterial
                  )?.description
                }
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}

export default KeyMaterials;