import React, { useEffect, useState } from 'react';
import { getAllWatches } from '../services/watchApi';
import Layout from '../components/Layout';
import Watch from '../components/Watch';

function Catalogue() {
  const [dataWatch, setDataWatch] = useState([]);
  const [filteredWatches, setFilteredWatches] = useState([]);
  const [orderBy, setOrderBy] = useState('');

  const [filters, setFilters] = useState({
    priceRange: [0, 20000],
    caseMaterial: '',
    color: '',
    gender: '',
    catalogue: '',
    
  });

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
    let result = dataWatch.filter(watch => {
      const price = parseInt(watch.price, 10);
  
      const genderMatch = filters.gender
        ? watch.title.toLowerCase().includes(filters.gender.toLowerCase())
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
  
      const priceMatch = price >= filters.priceRange[0] && price <= filters.priceRange[1];
  
      return genderMatch && colorMatch && caseMatch && catalogueMatch && priceMatch;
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
      <h1 className=' text-center text-3xl  py-5 text-[#C40D2E]  bg-[#f5f5f5] '>WATCH FINDER</h1>
      <div className="flex flex-col h-auto lg:h-h-screen lg:flex-row     ">
        {/* Sidebar Filters */}
        <div className="w-full pr-10 pl-10 h-full lg:w-1/4  rounded-tl-lg rounded-tr-lg bg-[#E5E7EB]">
          <h2 className="text-xl font-bold mb-4">Filters</h2>

          {/* Price Filter */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-[#C40D2E]">Max Price</label>
            <input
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
              className="w-full " 
            />
            <p className="text-sm  text-gray-600">Up to ${filters.priceRange[1]}</p>
          </div>

          {/* Case Material Filter */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-[#C40D2E]">Case Material</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                "stainlessSteel", "sednaGold", "diamonds", "moonShine",
                "sapphireCrystal", "motherOfPearl", "yellowGold", "Ceramic",
                "Aluminium", "Titanium"
              ].map(material => (
                <button
                  key={material}
                  type="button"
                  name="caseMaterial"
                  value={material}
                  onClick={handleFilterChange}
                  className={`px-2 py-1 text-sm border rounded-md ${filters.caseMaterial === material ? 'bg-[#C40D2E] text-white transition duration-500 ease-in-out' : 'bg-white'}`}
                >
                  {material.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                </button>
              ))}
            </div>
          </div>
{/* Catalogue Filter */}
<div className="mb-4">
  <label className="block text-sm font-medium text-[#C40D2E]">Catalogue</label>
  <div className="grid grid-cols-2 gap-2">
    {[
      "constellation", "seamaster", "speedmaster", "De ville", 
      "Astronomia regulator", "Jacob&co", "Rolex"
    ].map(catalogue => (
      <button
        key={catalogue}
        type="button"
        name="catalogue"
        value={catalogue}
        onClick={handleFilterChange}
        className={`px-2 py-1 text-sm border rounded-md ${filters.catalogue === catalogue ? 'bg-[#C40D2E] text-white transition duration-500 ease-in-out' : 'bg-white'}`}
      >
        {catalogue.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
      </button>
    ))}
  </div>
</div>

          {/* Gender Filter */}
          <div className="mb-4 ">
            <label className="block text-sm font-medium text-[#C40D2E]">Gender</label>
            <div className="grid grid-cols-3 gap-2">
              {["Men", "Women", "Unisex"].map(gender => (
                <button
                  key={gender}
                  type="button"
                  name="gender"
                  value={gender}
                  onClick={handleFilterChange}
                  className={`px-2 py-1 text-sm border rounded-md ${filters.gender === gender ? 'bg-[#C40D2E] text-white transition duration-500 ease-in-out' : 'bg-white'}`}
                >
                  {gender}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Watch List */}
        <div className="w-full h-auto lg:w-4/4 bg-[#f5f5f5] pl-6   transition duration-500 ease-in-out">
          <div className="flex justify-end">
            <select
              className="mr-5 lg:mr-20 p-2 border rounded-md mt-4 text-[#555555] "
              value={orderBy}
              onChange={e => setOrderBy(e.target.value)}
            >
              <option value="">Sort by</option>
              <option value="lowest">Lowest price</option>
              <option value="highest">Highest price</option>
            </select>
          </div>
          {filteredWatches.length === 0 ? (
            <p className=" p-10  text-center text-[20px]  text-[#555555]">No watches match the selected filters.</p>
          ) : (
            <Watch WatchList={filteredWatches} />
          )}
        </div>
      </div>
    </Layout>
  );
}

export default Catalogue;
