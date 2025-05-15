import React, { useEffect, useState } from 'react';
import { AddWatchInfo } from '../../services/watchApi';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faX } from '@fortawesome/free-solid-svg-icons';
import { getCaseMaterials } from '../../services/CaseMaterialsApi';
import { getCategories } from '../../services/CategorieApi';
function AddWatch() {
    const [categories, setCategories] = useState([]);
    const [caseMaterials, setCaseMaterials] = useState([]);
    useEffect(() => {
       const fetchData = async()=>{
            await getCategories().then((res) => {
                setCategories(res.data);
                console.log(res.data);
            });
            await getCaseMaterials().then((res) => {
                setCaseMaterials(res.data);
                console.log(res.data);
            });
        }
        fetchData();
    },[])
    const [formData, setFormData] = useState({
        title: '',
        subTitle: '',
        price: '',
        review: '',
        color: '#000000',
        dial_color: '',
        made_in: '',
        warranty: '',
        stock: '',
        release_date: '',
        size: '',
        case_materials: [],
        description: '',
        main_img: null,
        moreImgs: [],
        video: null,
        serial_number: '',
        gender: '',
        catalogue: '',
        technicalData: {
            reference: '',
            case_diameter: '',
            case_thickness: '',
            water_resistance: '',
            movement: '',
            battery_life: '',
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
                main_img: file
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
            setFormData(prev => ({
                ...prev,
                moreImgs: [...prev.moreImgs, ...files]
            }));

            files.forEach(file => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPreviewMoreImages(prev => [...prev, { file, url: reader.result }]);
                };
                reader.readAsDataURL(file);
            });
        }
    };

    const handleDeleteMoreImg = (index) => {
        setFormData(prev => ({
            ...prev,
            moreImgs: prev.moreImgs.filter((_, i) => i !== index)
        }));
        setPreviewMoreImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleVideoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData(prev => ({
                ...prev,
                video: file
            }));
        }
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
        console.log(formData);
        const formDataToSend = new FormData();
        
        // Append all non-file fields
        Object.keys(formData).forEach(key => {
            if (key !== 'main_img' && key !== 'moreImgs' && key !== 'video' && key !== 'technicalData') {
                if (Array.isArray(formData[key])) {
                    formData[key].forEach(item => formDataToSend.append(`${key}[]`, item));
                } else {
                    formDataToSend.append(key, formData[key]);
                }
            }
        });
        
        // Append technical data
        Object.keys(formData.technicalData).forEach(key => {
            formDataToSend.append(`technicalData[${key}]`, formData.technicalData[key]);
        });
        
        // Append files
        if (formData.main_img) {
            formDataToSend.append('main_img', formData.main_img);
        }
        
        formData.moreImgs.forEach((file, index) => {
            formDataToSend.append(`moreImgs[${index}]`, file);
        });
        
        if (formData.video) {
            formDataToSend.append('video', formData.video);
        }

        try {
            await AddWatchInfo(formDataToSend);
            alert("Watch added successfully!");
            // Reset form after successful submission
            setFormData({
                title: '',
                subTitle: '',
                price: '',
                review: '',
                color: '#000000',
                dial_color: '',
                made_in: '',
                warranty: '',
                stock: '',
                release_date: '',
                size: '',
                case_materials: [],
                description: '',
                main_img: null,
                moreImgs: [],
                video: null,
                serial_number: '',
                gender: '',
                catalogue: '',
                technicalData: {
                    reference: '',
                    case_diameter: '',
                    case_thickness: '',
                    water_resistance: '',
                    movement: '',
                    battery_life: '',
                    crystal: '',
                    weight: ''
                },
                features: []
            });
            setPreviewImage(null);
            setPreviewMoreImages([]);
        } catch (error) {
            alert("Error adding watch: " + (error.response?.data?.message || error.message));
        }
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
      
    return (
        <div className="max-w-5xl mx-auto p-8 bg-white shadow-xl rounded-2xl mt-10">
            <h2 className="text-3xl font-bold mb-8 text-center text-gray-800">Add New Watch</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6" encType="multipart/form-data">

                <input className="input border p-2 rounded" name="title" placeholder="Title" value={formData.title} onChange={handleChange} required />
                <input className="input border p-2 rounded" name="subTitle" placeholder="Under Title" value={formData.subTitle} onChange={handleChange} required />
                <input className="input border p-2 rounded" name="price" type="number" placeholder="Price" value={formData.price} onChange={handleChange} required />
                <input className="input border p-2 rounded" name="review" type="number" placeholder="Review (max 5)" step="0.1" max="5" value={formData.review} onChange={handleChange} required />

                {/* Color selection */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Choose Color For Watchdetails Circle</label>
                    <input
                        type="color"
                        name="color"
                        value={formData.color}
                        onChange={handleChange}
                        className="w-1/2 h-10 p-1 rounded border cursor-pointer"
                        required
                    />
                </div>

                <input className="input border p-2 rounded" name="made_in" placeholder="Made In" value={formData.made_in} onChange={handleChange} required />
                <input className="input border p-2 rounded" name="warranty" placeholder="Warranty" value={formData.warranty} onChange={handleChange} required />
                <input className="input border p-2 rounded" name="stock" type="number" placeholder="Stock" value={formData.stock} onChange={handleChange} required />
                <input className="input border p-2 rounded" name="release_date" type="date" value={formData.release_date} onChange={handleChange} required />

                {/* Gender Selection */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Gender</label>
                    <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        className="input border p-2 rounded w-full"
                        required
                    >
                        <option value="">Select Gender</option>
                        <option value="0">Unisex</option>
                        <option value="1">Male</option>
                        <option value="2">Women</option>
                    </select>
                </div>

                {/* Dial color Selection */}
                <div>
                    <label className="block font-semibold mb-2">DIAL COLOUR</label>
                    <div className="grid grid-cols-4 gap-3">
                        {dialColors.map((color) => (
                            <div
                                key={color.hex}
                                onClick={() =>
                                    setFormData((prev) => ({ ...prev, dial_color: color.hex }))
                                }
                                className={`w-8 h-8 rounded-full border-2 cursor-pointer transition duration-200 ${
                                    formData.dial_color === color.hex
                                        ? "border-blue-500 scale-120"
                                        : "border-gray-400"
                                }`}
                                style={{ backgroundColor: color.hex }}
                                title={color.name}
                            />
                        ))}
                    </div>
                </div>

                {/* Catalogue Dropdown */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Catalogue</label>
                    <select
                        name="catalogue"
                        value={formData.catalogue}
                        onChange={handleChange}
                        className="input border p-2 rounded w-full"
                        required
                    >
                        {/* ["constellation", "seamaster", "speedmaster", "De ville", "Astronomia regulator", "Jacob&co", "Rolex"] */} 
                        <option value="">Select Catalogue</option>
                        {categories.map((option) => (
                            <option key={option.id} value={option.id}>{option.name}</option>
                        ))}
                    </select>
                </div>

                {/* Size */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Size</label>
                    <select
                        name="size"
                        value={formData.size}
                        onChange={handleChange}
                        className="input border p-2 rounded w-full"
                        required
                    >
                        <option value="">Select Size</option>
                        <option value="Boold">Bold</option>
                        <option value="Discreet">Discreet</option>
                    </select>
                </div>

                {/* Case Materials */}
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Case Materials</label>
                    <div className="flex flex-wrap gap-4">
                    {/* ["stainlessSteel", "sednaGold", "diamonds", "moonShine", "sapphireCrystal", "motherOfPearl", "yellowGold", "Ceramic","Aluminium","Titanium"] */}
                    {caseMaterials.map(material => (
                        <label key={material.id} className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                value={material.id}
                                checked={formData.case_materials.includes(material.id)}
                                onChange={(e) => {
                                    const value = parseInt(e.target.value, 10); // Convert to number
                                    setFormData(prev => ({
                                        ...prev,
                                        case_materials: prev.case_materials.includes(value)
                                            ? prev.case_materials.filter(m => m !== value)
                                            : [...prev.case_materials, value]
                                    }));
                                }}
                                className="form-checkbox text-blue-600"
                            />
                            <span className="capitalize">{material.material}</span>
                        </label>
                    ))}

                    </div>
                </div>

                <textarea 
                    className="input border p-2 rounded" 
                    name="description" 
                    placeholder="Description" 
                    value={formData.description} 
                    onChange={handleChange} 
                    required 
                    rows="4"
                />

                {/* Upload Main Image */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Main Image</label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleSingleFileChange}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        required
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
                    <div className="flex flex-wrap gap-4 mt-4">
                        {previewMoreImages.map((file, index) => (
                            <div key={index} className="relative">
                                <img src={file.url} alt="More Preview" className="w-24 h-24 rounded-lg object-cover shadow" />
                                <button
                                    type="button"
                                    onClick={() => handleDeleteMoreImg(index)}
                                    className="absolute top-0 right-0 text-white rounded-full text-[12px] cursor-pointer"
                                >
                                    <FontAwesomeIcon icon={faX} className="p-1 text-gray-600 hover:text-red-600" />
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
                        onChange={handleVideoChange}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                </div>

                <input className="input border p-2 rounded" name="serial_number" placeholder="Serial Number" value={formData.serial_number} onChange={handleChange} required />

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
                        {Object.entries(formData.technicalData).map(([key, value]) => (
                            <input
                                key={key}
                                className="input border p-2 rounded"
                                name={`technicalData.${key}`}
                                placeholder={key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                                value={value}
                                onChange={handleChange}
                                required
                            />
                        ))}
                    </div>
                </div>

                {/* Submit */}
                <button
                    type="submit"
                    className="col-span-1 md:col-span-2 mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition duration-200"
                >
                    Add Watch
                </button>
            </form>
        </div>
    );
}

export default AddWatch;