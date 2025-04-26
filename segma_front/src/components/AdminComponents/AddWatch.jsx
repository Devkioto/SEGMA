import React, { useState } from 'react';
import axios from 'axios';
import { AddWatchInfo } from '../../services/watchApi';

function AddWatch() {
    const [formData, setFormData] = useState({
        title: '',
        underTitle: '',  // Added underTitle
        price: '',
        review: '',
        colorOfWatch: '',
        madeIn: '',
        warranty: '',
        stoque: '',
        date: '',
        caseMaterial: [],
        strapOption: '',
        description: '',
        src: '',
        moreImgs: [],
        videos: [],
        serialNumber: '',
        technicalData: {
            reference: '',
            caseDiameter: '',
            thickness: '',
            waterResistance: '',
            movement: '',
            batteryLife: '',
            crystal: '',
            weight: ''
        },
        features: []
    });

    const handleChange = (e) => {
        const { name, value } = e.target;

        // Handle technicalData change
        if (name.includes("technicalData.")) {
            const field = name.split(".")[1];
            setFormData(prev => ({
                ...prev,
                technicalData: {
                    ...prev.technicalData,
                    [field]: value
                }
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleArrayChange = (e, field) => {
        setFormData(prev => ({
            ...prev,
            [field]: e.target.value.split(",")
        }));
    };

    const handleFeatureChange = (e) => {
        const { value, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            features: checked
                ? [...prev.features, value]
                : prev.features.filter((feature) => feature !== value)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        alert("Watch Data:\n\n" + JSON.stringify(formData, null, 2));

        await AddWatchInfo(formData);
    };

    return (
        <div className="max-w-4xl mx-auto p-6 bg-white shadow-lg rounded-xl mt-10">
            <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Add New Watch</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input className="input" name="title" placeholder="Title" onChange={handleChange} />
                <input className="input" name="underTitle" placeholder="Under Title" onChange={handleChange} /> {/* New input */}
                <input className="input" name="price" type="number" placeholder="Price" onChange={handleChange} />
                <input className="input" name="review" type="number" step="0.1" placeholder="Review (Max 5)" onChange={handleChange} max="5" /> {/* Limiting review to 5 */}

                {/* Color Selection Buttons */}
                <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
                    <div className="flex flex-wrap gap-2">
                        {["white", "black", "brown", "blue", "green", "gold", "red"].map((color) => (
                            <button
                                key={color}
                                type="button"
                                onClick={() =>
                                    setFormData((prev) => ({ ...prev, colorOfWatch: color }))
                                }
                                className={`px-3 py-1 rounded border 
                                    ${formData.colorOfWatch === color ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-800"} 
                                    hover:bg-blue-500 hover:text-white transition`}
                            >
                                {color}
                            </button>
                        ))}
                    </div>
                </div>

                <input className="input" name="madeIn" placeholder="Made In" onChange={handleChange} />
                <input className="input" name="warranty" placeholder="Warranty" onChange={handleChange} />
                <input className="input" name="stoque" type="number" placeholder="Stoque" onChange={handleChange} />
                <input className="input" name="date" type="date" onChange={handleChange} />

                {/* Case Material Checkboxes */}
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Case Materials</label>
                    <div className="flex flex-wrap gap-4">
                        {["stainlessSteel", "sednaGold", "diamonds", "moonShine"].map((material) => (
                            <label key={material} className="flex items-center space-x-2 text-sm">
                                <input
                                    type="checkbox"
                                    value={material}
                                    checked={formData.caseMaterial.includes(material)}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        setFormData((prev) => ({
                                            ...prev,
                                            caseMaterial: prev.caseMaterial.includes(value)
                                                ? prev.caseMaterial.filter((m) => m !== value)
                                                : [...prev.caseMaterial, value],
                                        }));
                                    }}
                                    className="form-checkbox text-blue-600"
                                />
                                <span className="capitalize">{material}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <input className="input" name="strapOption" placeholder="Strap Option" onChange={handleChange} />
                <input className="input" name="description" placeholder="Description" onChange={handleChange} />
                <input className="input" name="src" placeholder="Main Image (e.g., W1.png)" onChange={handleChange} />
                <input className="input" name="moreImgs" placeholder="More Images (comma separated)" onChange={(e) => handleArrayChange(e, "moreImgs")} />
                <input className="input" name="videos" placeholder="Videos (comma separated)" onChange={(e) => handleArrayChange(e, "videos")} />
                <input className="input" name="serialNumber" placeholder="Serial Number" onChange={handleChange} />

                {/* Features Checkboxes */}
                <div className="col-span-1 md:col-span-2 mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Features</label>
                    <div className="flex flex-wrap gap-4">
                        {["diamand", "antiMagnetique", "antiWater"].map((feature) => (
                            <label key={feature} className="flex items-center space-x-2 text-sm">
                                <input
                                    type="checkbox"
                                    value={feature}
                                    checked={formData.features.includes(feature)}
                                    onChange={handleFeatureChange}
                                    className="form-checkbox text-blue-600"
                                />
                                <span className="capitalize">{feature.replace(/([A-Z])/g, ' $1').trim()}</span>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Technical Data Section */}
                <div className="col-span-1 md:col-span-2 mt-4">
                    <h3 className="text-xl font-semibold mb-2">Technical Data</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input className="input" name="technicalData.reference" placeholder="Reference" onChange={handleChange} />
                        <input className="input" name="technicalData.caseDiameter" placeholder="Case Diameter" onChange={handleChange} />
                        <input className="input" name="technicalData.thickness" placeholder="Thickness" onChange={handleChange} />
                        <input className="input" name="technicalData.waterResistance" placeholder="Water Resistance" onChange={handleChange} />
                        <input className="input" name="technicalData.movement" placeholder="Movement" onChange={handleChange} />
                        <input className="input" name="technicalData.batteryLife" placeholder="Battery Life" onChange={handleChange} />
                        <input className="input" name="technicalData.crystal" placeholder="Crystal" onChange={handleChange} />
                        <input className="input" name="technicalData.weight" placeholder="Weight" onChange={handleChange} />
                    </div>
                </div>

                <button
                    type="submit"
                    className="col-span-1 md:col-span-2 mt-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition duration-300"
                >
                    Add Watch
                </button>
            </form>
        </div>
    );
}

export default AddWatch;
