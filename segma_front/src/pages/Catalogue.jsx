import React, { useEffect, useState } from "react";
import Watch from "../components/Watch";
import { motion, AnimatePresence } from "framer-motion";
import { useWatch } from "../hooks/useWatch";
import { formatCurrency } from "../utils/cartUtils";
import { getCaseMaterials } from "../services/CaseMaterialsApi";
import { getCategories } from "../services/CategorieApi";
import { getBrands } from "../services/BrandApi";
import ChatBox from "../components/ChatBox";
import Header from "../components/Header";
import PageMeta from "../components/PageMeta";
import { useSearchParams } from "react-router-dom";
import "./Catalogue.css";
function Catalogue() {
  const [filteredWatches, setFilteredWatches] = useState([]);
  const [orderBy, setOrderBy] = useState("");
  // Mobile only: the filter panel is collapsible (always shown on desktop)
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { watches, allWatchesFetched, loading, hasFetched } = useWatch();
  const [searchParams] = useSearchParams();
  const searchTerm = (searchParams.get("search") ?? "").trim().toLowerCase();
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);

  const [filters, setFilters] = useState({
    priceRange: [0, 50000],
    brand: searchParams.get("brand") ?? "", // e.g. /catalogue?brand=Omega
    case_materials: "",
    color: "",
    gender: "",
    catalogue: "",
    dial_color: "",
    Size: "",
  });

  const [materials, setMaterials] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  // Collections shown in the filter: the selected brand's, or all of them
  const selectedBrand = brands.find((b) => b.name === filters.brand);
  const visibleCollections = selectedBrand
    ? categories.filter((c) => c.brand_id === selectedBrand.id)
    : categories;

  // Keep the Brand filter in sync with ?brand= (e.g. side-menu brand links)
  const brandParam = searchParams.get("brand") ?? "";
  useEffect(() => {
    setFilters((prev) => (prev.brand === brandParam ? prev : { ...prev, brand: brandParam, catalogue: "" }));
  }, [brandParam]);

  // Picking a brand toggles it and clears a collection that belongs to another brand
  const handleBrandChange = (brandName) => {
    setFilters((prev) => {
      const brand = prev.brand === brandName ? "" : brandName;
      const brandObj = brands.find((b) => b.name === brand);
      const keepCollection =
        !brand ||
        categories.some((c) => String(c.id) === String(prev.catalogue) && c.brand_id === brandObj?.id);
      return { ...prev, brand, catalogue: keepCollection ? prev.catalogue : "" };
    });
  };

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
        when: "beforeChildren",
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.3 },
    },
  };

  const buttonVariants = {
    initial: { scale: 1 },
    tap: { scale: 0.95 },
    hover: { scale: 1.05 },
  };

  const colorDotVariants = {
    initial: { scale: 1 },
    hover: { scale: 1.2 },
    selected: { scale: 1.3, borderColor: "#C40D2E" },
  };

  useEffect(() => {
    allWatchesFetched();
    const fetchFilterData = async () => {
      try {
        const [resMaterials, resCategories, resBrands] = await Promise.all([
          getCaseMaterials(),
          getCategories(),
          getBrands().catch(() => ({ data: [] })),
        ]);
        setBrands(Array.isArray(resBrands.data) ? resBrands.data : []);
        setMaterials(
          resMaterials.data.map((material) => {
            return {
              id: material.id,
              material: material.material,
            };
          })
        );
        setCategories(resCategories.data);
        setIsLoadingFilters(false);
      } catch (error) {
        console.error("Error fetching material details:", error);
        setIsLoadingFilters(false);
      }
    };

    fetchFilterData();
  }, []);
  useEffect(() => {
    let result = watches.all.filter((watch) => {
      const price = parseFloat(watch.price);
      const searchMatch =
        !searchTerm ||
        [watch.title, watch.brand].some(
          (value) =>
            typeof value === "string" &&
            value.toLowerCase().includes(searchTerm)
        );
      const genderMatch = filters.gender
        ? watch.gender == filters.gender
        : true;
      const colorMatch = filters.color
        ? watch.color.toLowerCase() === filters.color.toLowerCase()
        : true;
      const caseMatch = filters.case_materials
        ? watch.case_materials.some(
            (material) =>
              parseInt(material.id) === parseInt(filters.case_materials)
          )
        : true;
      const brandMatch = filters.brand
        ? watch.brand?.toLowerCase() === filters.brand.toLowerCase()
        : true;
      const catalogueMatch = filters.catalogue
        ? watch.categories?.some(
            (category) => category.id === Number(filters.catalogue)
          )
        : true;

      const dialColorMatch = filters.dial_color
        ? watch.dial_color?.toLowerCase() === filters.dial_color.toLowerCase()
        : true;
      const sizeMatch = filters.Size
        ? watch.size?.toLowerCase() === filters.Size.toLowerCase()
        : true;
      const priceMatch =
        price >= filters.priceRange[0] && price <= filters.priceRange[1];

      return (
        searchMatch &&
        genderMatch &&
        colorMatch &&
        caseMatch &&
        brandMatch &&
        catalogueMatch &&
        dialColorMatch &&
        sizeMatch &&
        priceMatch
      );
    });

    if (orderBy === "lowest") {
      result.sort((a, b) => parseInt(a.price) - parseInt(b.price));
    } else if (orderBy === "highest") {
      result.sort((a, b) => parseInt(b.price) - parseInt(a.price));
    }

    setFilteredWatches(result);
  }, [filters, watches, orderBy, searchTerm]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: prev[name] === value ? "" : value,
    }));
  };
  return (
    <>
    <PageMeta
      title="Watch Catalogue"
      description="Browse our full catalogue of luxury watches. Filter by brand, price, material, and more."
    />
    <Header />
      <div className="flex flex-col bg-[#f5f5f5] pt-12 lg:flex-row">
        {/* Animated Sidebar Filters */}
        <motion.div
          className="w-full px-4 lg:px-10 mt-3 z-10 h-auto lg:w-1/4 shadow-lg shadow-right bg-[#f5f5f5]"
          initial="hidden"
          animate="visible"
          variants={containerVariants}>
          <div className="flex items-center justify-between mb-4">
            {/* Mobile: tap to show/hide the filters */}
            <motion.button
              type="button"
              className="lg:hidden flex items-center gap-2 text-lg font-bold py-2"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="catalogue__filters"
              variants={itemVariants}>
              Filters
              <svg
                className={`w-4 h-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </motion.button>
            <motion.h2 className="hidden lg:block text-xl font-bold" variants={itemVariants}>
              Filters
            </motion.h2>
            {isLoadingFilters && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-5 h-5"
              >
                <div className="w-5 h-5 border-2 border-[#C40D2E] border-t-transparent rounded-full"></div>
              </motion.div>
            )}
          </div>

          <div id="catalogue__filters" className={`${filtersOpen ? "block" : "hidden"} lg:block pb-4 lg:pb-0`}>
          {/* Price Filter with Animation */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm font-medium text-[#C40D2E]">
              Max Price
            </label>
            <motion.input
              type="range"
              name="priceRange"
              min="0"
              style={{ accentColor: "#C40D2E" }}
              max="50000"
              step="500"
              value={filters.priceRange[1]}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  priceRange: [0, parseInt(e.target.value)],
                }))
              }
              className="w-full"
              whileHover={{ scale: 1.02 }}
            />
            <motion.p
              className="text-sm text-gray-600"
              key={filters.priceRange[1]}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}>
              Up to {formatCurrency(filters.priceRange[1])}
            </motion.p>
          </motion.div>

          {/* Case Material Filter with Animation */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm font-medium text-[#C40D2E]">
              Case Material
            </label>
            <motion.div className="grid grid-cols-2 gap-2">
              {materials.length !== 0 &&
                materials.map((material) => (
                  <motion.button
                    key={material.id}
                    type="button"
                    name="case_materials"
                    value={material.id}
                    onClick={handleFilterChange}
                    className={`px-1 py-1 text-sm ${
                      parseInt(filters.case_materials) === parseInt(material.id)
                        ? "bg-[#C40D2E] text-white"
                        : "bg-white"
                    }`}
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap"
                    initial="initial">
                    {material.material.replace(/([A-Z])/g, " $1").toUpperCase()}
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
                      dial_color:
                        prev.dial_color === color.hex ? "" : color.hex,
                    }))
                  }
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                    filters.dial_color === color.hex
                      ? "border-gray-400"
                      : "border-gray-400"
                  }`}
                  style={{ backgroundColor: color.hex }}
                  title={color.name}
                  variants={colorDotVariants}
                  initial="initial"
                  whileHover="hover"
                  animate={
                    filters.dial_color === color.hex ? "selected" : "initial"
                  }
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                />
              ))}
            </motion.div>
          </motion.div>

          {/* Brand Filter */}
          {brands.length > 0 && (
            <motion.div className="mb-4" variants={itemVariants}>
              <label className="block text-sm font-bold pb-2">Brand</label>
              <motion.div className="grid grid-cols-2 gap-2">
                {brands.map((brand) => (
                  <motion.button
                    key={brand.id}
                    type="button"
                    onClick={() => handleBrandChange(brand.name)}
                    aria-pressed={filters.brand === brand.name}
                    className={`px-1 py-1 text-sm ${
                      filters.brand === brand.name ? "bg-[#C40D2E] text-white" : "bg-white"
                    }`}
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap">
                    {brand.name}
                  </motion.button>
                ))}
              </motion.div>
            </motion.div>
          )}

          {/* Collection Filter (only the selected brand's collections) */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm font-bold pb-2">
              {filters.brand ? `${filters.brand} collections` : "Collection"}
            </label>
            <motion.div className="grid grid-cols-2 gap-2">
              {visibleCollections.map((catalogue) => (
                <motion.button
                  key={catalogue.id}
                  type="button"
                  name="catalogue"
                  value={catalogue.id}
                  onClick={handleFilterChange}
                  className={`px-1 py-1 text-sm ${
                    parseInt(filters.catalogue) === parseInt(catalogue.id)
                      ? "bg-[#C40D2E] text-white"
                      : "bg-white"
                  }`}
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap">
                  {catalogue.name}
                </motion.button>
              ))}
              {visibleCollections.length === 0 && (
                <p className="col-span-2 text-xs text-gray-500">No collections for this brand yet.</p>
              )}
            </motion.div>
          </motion.div>

          {/* Gender Filter with Animation */}
          <motion.div className="mb-4" variants={itemVariants}>
            <label className="block text-sm  font-bold pb-2">Gender</label>
            <motion.div className="grid grid-cols-3 gap-2">
              {[
                { id: 1, title: "Men" },
                { id: 2, title: "Women" },
                { id: 0, title: "Unisex" },
              ].map((gender) => (
                <motion.button
                  key={gender.id}
                  type="button"
                  name="gender"
                  value={gender.id}
                  onClick={handleFilterChange}
                  className={`${
                    parseInt(filters.gender) === parseInt(gender.id)
                      ? "bg-[#C40D2E] text-white"
                      : "bg-white"
                  }`}
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap">
                  {gender.title}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>

          {/* Watch Size with Animation */}
          <motion.div variants={itemVariants}>
            <label className="block  text-sm font-semibold text-gray-700 mb-2">
              Size
            </label>
            <motion.select
              name="Size"
              value={filters.Size || ""}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, Size: e.target.value }))
              }
              className="input w-full p-5 border-b border-gray-300 focus:outline-none focus:ring-0"
              whileFocus={{ scale: 1.02 }}>
              <option value="">Select Size</option>
              <option value="Bold">Bold</option>
              <option value="Discreet">Discreet</option>
            </motion.select>
          </motion.div>
          </div>
        </motion.div>

        {/* Watch List */}
        <div id="catalogue__list" className="w-full h-auto bg-[#f5f5f5]   transition duration-500 ease-in-out">
          <div className="flex justify-end">
            <motion.select
              className="mr-5 lg:mr-20 p-2 mt-4 text-[#555555]"
              value={orderBy}
              onChange={(e) => setOrderBy(e.target.value)}
              whileHover={{ scale: 1.02 }}
              whileFocus={{ scale: 1.02 }}>
              <option value="">Sort by</option>
              <option value="lowest">Lowest price</option>
              <option value="highest">Highest price</option>
            </motion.select>
          </div>

          <AnimatePresence className="w-full">
            {!hasFetched ? (
              /* Still loading — show skeleton cards */
              <Watch WatchList={[]} />
            ) : filteredWatches.length === 0 ? (
              /* Data loaded but filters returned nothing */
              <motion.div
                className="flex flex-col items-center justify-center py-24 px-4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}>
                <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-gray-600 font-semibold text-lg mb-1">No watches match your filters</p>
                <p className="text-gray-400 text-sm">Try adjusting your selection or clearing the filters.</p>
              </motion.div>
            ) : (
              <Watch WatchList={filteredWatches} revealImagesSequentially />
            )}
          </AnimatePresence>

        </div>
      </div>
      <ChatBox />
    </>
  );
}

export default Catalogue;
