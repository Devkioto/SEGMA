import React, { useState } from 'react';
import { AddWatchInfo } from '../../services/watchApi';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCross, faX } from '@fortawesome/free-solid-svg-icons';

function AddWatch() {
    const [formData, setFormData] = useState({
        title: '',
        underTitle: '',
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

    const [previewImage, setPreviewImage] = useState(null);
    const [previewMoreImages, setPreviewMoreImages] = useState([]);

    const handleChange = (e) => {
        const { name, value } = e.target;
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

    const handleSingleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData(prev => ({
                ...prev,
                src: file.name
            }));

            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewImage(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleMoreImgsChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length) {
            const fileNames = files.map(file => file.name);
            setFormData(prev => ({
                ...prev,
                moreImgs: [...prev.moreImgs, ...fileNames]
            }));

            // Preview images
            files.forEach(file => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPreviewMoreImages(prev => [...prev, { name: file.name, url: reader.result }]);
                };
                reader.readAsDataURL(file);
            });
        }
    };

    const handleDeleteMoreImg = (fileName) => {
        setFormData(prev => ({
            ...prev,
            moreImgs: prev.moreImgs.filter(name => name !== fileName)
        }));
        setPreviewMoreImages(prev => prev.filter(file => file.name !== fileName));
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
        try {
            await AddWatchInfo(formData);
            alert("Watch added successfully!");
        } catch (error) {
            alert("Error adding watch: " + error.message);
        }
    };

    return (
        <div className="max-w-5xl mx-auto p-8 bg-white shadow-xl rounded-2xl mt-10">
            <h2 className="text-3xl font-bold mb-8 text-center text-gray-800">Add New Watch</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">

                <input className="input border p-2 rounded" name="title" placeholder="Title" onChange={handleChange} />
                <input className="input border p-2 rounded" name="underTitle" placeholder="Under Title" onChange={handleChange} />
                <input className="input border p-2 rounded" name="price" type="number" placeholder="Price" onChange={handleChange} />
                <input className="input border p-2 rounded" name="review" type="number" placeholder="Review (max 5)" step="0.1" max="5" onChange={handleChange} />

                {/* Color selection */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Color</label>
                    <div className="flex flex-wrap gap-2">
                        {["white", "black", "brown", "blue", "green", "gold", "red"].map(color => (
                            <button
                                type="button"
                                key={color}
                                onClick={() => setFormData(prev => ({ ...prev, colorOfWatch: color }))}
                                className={`px-3 py-1 rounded border 
                                    ${formData.colorOfWatch === color ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-800"} 
                                    hover:bg-blue-500 hover:text-white transition`}
                            >
                                {color}
                            </button>
                        ))}
                    </div>
                </div>

                <input className="input border p-2 rounded" name="madeIn" placeholder="Made In" onChange={handleChange} />
                <input className="input border p-2 rounded" name="warranty" placeholder="Warranty" onChange={handleChange} />
                <input className="input border p-2 rounded" name="stoque" type="number" placeholder="Stock" onChange={handleChange} />
                <input className="input border p-2 rounded" name="date" type="date" onChange={handleChange} />

                {/* Case Materials */}
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Case Materials</label>
                    <div className="flex flex-wrap gap-4">
                        {["stainlessSteel", "sednaGold", "diamonds", "moonShine", "sapphireCrystal", "motherOfPearl", "yellowGold"].map(material => (
                            <label key={material} className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    value={material}
                                    checked={formData.caseMaterial.includes(material)}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        setFormData(prev => ({
                                            ...prev,
                                            caseMaterial: prev.caseMaterial.includes(value)
                                                ? prev.caseMaterial.filter(m => m !== value)
                                                : [...prev.caseMaterial, value]
                                        }));
                                    }}
                                    className="form-checkbox text-blue-600"
                                />
                                <span className="capitalize">{material}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <input className="input border p-2 rounded" name="strapOption" placeholder="Strap Option" onChange={handleChange} />
                <textarea className="input border p-2 rounded" name="description" placeholder="Description" onChange={handleChange} />

                {/* Upload Main Image */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Main Image</label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleSingleFileChange}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {previewImage && (
                        <img src={previewImage} alt="Preview" className="mt-4 rounded-lg shadow-md w-32 h-32 object-cover" />
                    )}
                </div>

                {/* Upload More Images */}
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">More Images</label>
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleMoreImgsChange}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {/* Preview More Images */}
                    <div className="flex flex-wrap gap-4 mt-4">
                        {previewMoreImages.map((file, index) => (
                            <div key={index} className="relative">
                                <img src={file.url} alt="More Preview" className="w-24 h-24 rounded-lg object-cover shadow" />
                                <button
                                    type="button"
                                    onClick={() => handleDeleteMoreImg(file.name)}
                                    className="absolute top-0 right-0  text-white rounded-full  text-[12px] cursor-pointer  "
                                >
                                    <FontAwesomeIcon icon={faX} className='p-1  text-gray-600  hover:text-red-600' />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Upload Videos */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Videos</label>
                    <input
                        type="file"
                        accept="video/*"
                        multiple
                        onChange={(e) => {
                            const files = Array.from(e.target.files).map(file => file.name);
                            setFormData(prev => ({
                                ...prev,
                                videos: [...prev.videos, ...files]
                            }));
                        }}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                </div>

                <input className="input border p-2 rounded" name="serialNumber" placeholder="Serial Number" onChange={handleChange} />

                {/* Features */}
                <div className="col-span-1 md:col-span-2 mt-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Features</label>
                    <div className="flex flex-wrap gap-4">
                        {["diamand", "antiMagnetique", "antiWater"].map(feature => (
                            <label key={feature} className="flex items-center gap-2 text-sm">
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

                {/* Technical Data */}
                <div className="col-span-1 md:col-span-2 mt-6">
                    <h3 className="text-xl font-semibold mb-4">Technical Data</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.keys(formData.technicalData).map(key => (
                            <input
                                key={key}
                                className="input border p-2 rounded"
                                name={`technicalData.${key}`}
                                placeholder={key.charAt(0).toUpperCase() + key.slice(1)}
                                onChange={handleChange}
                            />
                        ))}
                    </div>
                </div>

                {/* Submit */}
                <button
                    type="submit"
                    className="col-span-1 md:col-span-2 mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-300"
                >
                    Add Watch
                </button>

            </form>
        </div>
    );
}

export default AddWatch;
