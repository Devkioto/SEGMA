import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import "./KeyMaterials.css";
import { getCaseMaterials } from "../services/CaseMaterialsApi";

const variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 1 } },
};

function KeyMaterials({ caseMaterial }) {
  const [selectedMaterial, setSelectedMaterial] = useState(caseMaterial?.[0]?.id || null);
  const [materialDetails, setMaterialDetails] = useState();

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

  return (
    <>
      <motion.h2
        className="text-[20px] p-5 w-full text-center"
        variants={variants}
        initial="hidden"
        whileInView="visible"
      >
        Key Materials
      </motion.h2>

      {materialDetails && (
        <div className="w-full bg-black flex flex-col md:flex-row relative overflow-hidden">
          <motion.img
            className="w-full md:w-1/2 object-cover"
            variants={variants}
            initial="hidden"
            animate="visible"
            src={
              materialDetails.find((m) => m.id === selectedMaterial)
                ?.image_path
            }
            alt={
              materialDetails.find((m) => m.id === selectedMaterial)
                ?.material
            }
          />

          <motion.div
            className="watch-materials w-full md:w-1/2 p-4 relative"
            variants={variants}
            initial="hidden"
            animate="visible"
          >
            <nav className="material-nav flex flex-wrap justify-center md:justify-start gap-6">
              {caseMaterial.map((material) => (
                <span
                  key={material.id}
                  className={
                    selectedMaterial === material.id ? "active" : ""
                  }
                  onClick={() => handleMaterialSelect(material.id)}
                >
                  {
                    materialDetails.find(
                      (case_material) => case_material.id === material.id
                    )?.material
                  }
                </span>
              ))}
            </nav>
            <div className="material-description mt-10 overflow-y-auto break-words max-h-[300px]">
              <h2>
                {
                  materialDetails.find(
                    (m) => m.id === selectedMaterial
                  )?.material
                }
              </h2>
              <p>
                {
                  materialDetails.find(
                    (m) => m.id === selectedMaterial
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
