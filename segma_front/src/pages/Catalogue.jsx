import React, { useEffect, useState } from 'react';
import { getAllWatches } from '../services/watchApi';
import Layout from '../components/Layout';
import Watch from '../components/Watch';
import Header from '../components/Header';
import { motion, AnimatePresence } from "framer-motion";

function Catalogue() {
  const [dataWatch, setDataWatch] = useState([]);
  const [filteredWatches, setFilteredWatches] = useState([]);
  const [orderBy, setOrderBy] = useState('');
  const [expandedSection, setExpandedSection] = useState(null);
  
  const toggleSection = (section) => {
    setExpandedSection(prev => (prev === section ? null : section));
  };

  const [filters, setFilters] = useState({
    priceRange: [0, 20000],
    caseMaterial: '',
    color: '',
    gender: '',
    catalogue: '',
    DialColor: '',
    size: '',
  });

  const dialColors = [
    { name: "White", hex: "#FFFFFF" },
    { name: "Cream", hex: "#FDF1E6" },
    { name: "Light Grey", hex: "#F2F2F2" },
    { name: "Dark Grey", hex: "#666666" },
    { name: "Black", hex: "#000000" },
    { name: "Blue", hex: "#2C5FA0" },
    { name: "Brown", hex: "#5D4037" },
    { name: "Beige", hex: "#EDD1A2" },
    { name: "Purple", hex: "#6A4570" },
    { name: "Pink", hex: "#F9A5B1" },
    { name: "Red", hex: "#C60034" },
    { name: "Green", hex: "#16730F" },
  ];

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        staggerChildren: 0.1,
        when: "beforeChildren"
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.3 }
    }
  };

  const buttonVariants = {
    initial: { scale: 1 },
    tap: { scale: 0.95 },
    hover: { scale: 1.05 }
  };

  const colorDotVariants = {
    initial: { scale: 1 },
    hover: { scale: 1.2 },
    selected: { scale: 1.3, borderColor: "#3B82F6" }
  };

  useEffect(() => {
    getAllWatches()
      .then((res) => {
        setDataWatch(res.data);
        setFilteredWatches(res.data);
      })
      .catch((err) => {
        console.error("Failed to fetch watches:", err);
      });
  }, []);

  useEffect(() => {
    let result = dataWatch.filter((watch) => {
      const price = parseInt(watch.price, 10);
      const genderMatch = filters.gender
        ? watch.gender?.toLowerCase() === filters.gender.toLowerCase()
        : true;
      const colorMatch = filters.color
        ? watch.colorOfWatch.toLowerCase() === filters.color.toLowerCase()
        : true;
      const caseMatch = filters.caseMaterial
        ? watch.caseMaterial.includes(filters.caseMaterial)
        : true;
      const catalogueMatch = filters.catalogue
        ? watch.catalogue && watch.catalogue.toLowerCase().includes(filters.catalogue.toLowerCase())
        : true;
      const dialColorMatch = filters.DialColor
        ? watch.DialColor === filters.DialColor
        : true;
      const sizeMatch = filters.size
        ? watch.size === filters.size
        : true;
      const priceMatch = price >= filters.priceRange[0] && price <= filters.priceRange[1];

      return genderMatch && colorMatch && caseMatch && catalogueMatch && dialColorMatch && sizeMatch && priceMatch;
    });

    if (orderBy === 'lowest') {
      result.sort((a, b) => parseInt(a.price) - parseInt(b.price));
    } else if (orderBy === 'highest') {
      result.sort((a, b) => parseInt(b.price) - parseInt(a.price));
    }

    setFilteredWatches(result);
  }, [filters, dataWatch, orderBy]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: prev[name] === value ? '' : value
    }));
  };

  return (
    <Layout>
      <div className="flex flex-col h-[200vh] lg:h-h-screen lg:flex-row">
        {/* Animated Sidebar Filters */}
        <motion.div 
          className="w-full pr-10 pl-10 mt-15 h-auto lg:w-1/4 h-[auto] bg-[#f5f5f5] sticky top-0 shadow-lg"
          initial="hidden"
          animate="visible"
          variants={containerVariants}
        >
          <motion.h2 className="text-xl font-bold mb-4" variants={itemVariants}>
            Filters
          </motion.h2>

          {/* Price Filter with Animation */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm font-medium text-[#C40D2E]">Max Price</label>
            <motion.input
              type="range"
              name="priceRange"
              min="0"
              style={{ accentColor: "#C40D2E" }}
              max="20000"
              step="500"
              value={filters.priceRange[1]}
              onChange={(e) => setFilters(prev => ({
                ...prev,
                priceRange: [0, parseInt(e.target.value)]
              }))}
              className="w-full"
              whileHover={{ scale: 1.02 }}
            />
            <motion.p 
              className="text-sm text-gray-600"
              key={filters.priceRange[1]}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              Up to ${filters.priceRange[1]}
            </motion.p>
          </motion.div>

          {/* Case Material Filter with Animation */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm font-medium text-[#C40D2E]">Case Material</label>
            <motion.div className="grid grid-cols-2 gap-2">
              {[
                "stainlessSteel", "sednaGold", "diamonds", "moonShine",
                "sapphireCrystal", "motherOfPearl", "yellowGold", "Ceramic",
                "Aluminium", "Titanium"
              ].map(material => (
                <motion.button
                  key={material}
                  type="button"
                  name="caseMaterial"
                  value={material}
                  onClick={handleFilterChange}
                  className={`px-1 py-1 text-sm ${filters.caseMaterial === material ? 'bg-[#C40D2E] text-white' : 'bg-white'}`}
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap"
                  initial="initial"
                >
                  {material.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
          
          {/* Dial Color Filter with Enhanced Animation */}
          <motion.div variants={itemVariants}>
            <label className="block font-semibold mb-2">DIAL COLOUR</label>
            <motion.div className="grid grid-cols-4 gap-3 pb-5">
              {dialColors.map((color) => (
                <motion.div
                  key={color.hex}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      DialColor: prev.DialColor === color.hex ? "" : color.hex,
                    }))
                  }
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                    filters.DialColor === color.hex
                      ? "border-blue-500"
                      : "border-gray-400"
                  }`}
                  style={{ backgroundColor: color.hex }}
                  title={color.name}
                  variants={colorDotVariants}
                  initial="initial"
                  whileHover="hover"
                  animate={filters.DialColor === color.hex ? "selected" : "initial"}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                />
              ))}
            </motion.div>
          </motion.div>

          {/* Catalogue Filter with Animation */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm font-bold pb-2">Catalogue</label>
            <motion.div className="grid grid-cols-2 gap-2">
              {[
                "constellation", "seamaster", "speedmaster", "De ville", 
                "Astronomia regulator", "Jacob&co", "Rolex"
              ].map(catalogue => (
                <motion.button
                  key={catalogue}
                  type="button"
                  name="catalogue"
                  value={catalogue}
                  onClick={handleFilterChange}
                  className={`px-1 py-1 text-sm ${filters.catalogue === catalogue ? 'bg-[#C40D2E] text-white' : 'bg-white'}`}
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap"
                >
                  {catalogue.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>

          {/* Gender Filter with Animation */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm block font-bold pb-2">Gender</label>
            <motion.div className="grid grid-cols-3 gap-2">
              {["Men", "Women", "Unisex"].map(gender => (
                <motion.button
                  key={gender}
                  type="button"
                  name="gender"
                  value={gender}
                  onClick={handleFilterChange}
                  className={`${filters.gender === gender ? 'bg-[#C40D2E] text-white' : 'bg-white'}`}
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap"
                >
                  {gender}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>

          {/* Watch Size with Animation */}
          <motion.div variants={itemVariants}>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Size</label>
            <motion.select
              name="size"
              value={filters.size || ""}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, size: e.target.value }))
              }
              className="input w-full border-b border-gray-300 focus:outline-none focus:ring-0"
              whileFocus={{ scale: 1.02 }}
            >
              <option value="">Select Size</option>
              <option value="bord">Bord</option>
              <option value="discreet">Discreet</option>
            </motion.select>
          </motion.div>
        </motion.div>

        {/* Watch List */}
        <div className="w-full h-auto lg:w-4/4 bg-[#f5f5f5] pl-6 transition duration-500 ease-in-out">
          <div className="flex justify-end">
            <motion.select
              className="mr-5 lg:mr-20 p-2 mt-4 text-[#555555]"
              value={orderBy}
              onChange={e => setOrderBy(e.target.value)}
              whileHover={{ scale: 1.02 }}
              whileFocus={{ scale: 1.02 }}
            >
              <option value="">Sort by</option>
              <option value="lowest">Lowest price</option>
              <option value="highest">Highest price</option>
            </motion.select>
          </div>
          
          <AnimatePresence>
            {filteredWatches.length === 0 ? (
              <motion.p 
                className="p-10 text-center text-[20px] text-[#555555]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                No watches match the selected filters.
              </motion.p>
            ) : (
              <Watch WatchList={filteredWatches} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}

export default Catalogue;