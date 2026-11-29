import React, { useEffect, useState } from "react";
import { AddWatchInfo, updateWatch } from "../../services/watchApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faX } from "@fortawesome/free-solid-svg-icons";
import { getCaseMaterials } from "../../services/CaseMaterialsApi";
import { getCategories } from "../../services/CategorieApi";
import { getBrands } from "../../services/BrandApi";
import { motion } from "framer-motion";

const createInitialFormData = (watch = null) => ({
  title: watch?.title ?? "",
  subTitle: watch?.subtitle ?? watch?.subTitle ?? "",
  price: watch?.price ?? "",
  review: watch?.review ?? "",
  color: watch?.color ?? "#000000",
  dial_color: watch?.dial_color ?? watch?.technical_data?.dial_color ?? "",
  made_in: watch?.made_in ?? "",
  warranty: watch?.warranty ?? "",
  stock: watch?.stock ?? "",
  release_date: watch?.release_date?.slice(0, 10) ?? "",
  size: watch?.size ?? "",
  case_materials: watch?.case_materials?.map((material) => Number(material.id)) ?? [],
  description: watch?.description ?? "",
  main_img: null,
  moreImgs: [],
  video: null,
  serial_number: watch?.serial_number ?? "",
  gender: String(watch?.gender ?? ""),
  catalogue: String(watch?.categories?.[0]?.id ?? ""),
  technicalData: {
    reference: watch?.technical_data?.reference ?? "",
    case_diameter: watch?.technical_data?.case_diameter ?? "",
    case_thickness: watch?.technical_data?.case_thickness ?? "",
    water_resistance: watch?.technical_data?.water_resistance ?? "",
    movement: watch?.technical_data?.movement ?? "",
    battery_life: watch?.technical_data?.battery_life ?? "",
    crystal: watch?.technical_data?.crystal ?? "",
    weight: watch?.technical_data?.weight ?? "",
  },
  features: Array.isArray(watch?.features) ? watch.features : [],
});

function AddWatch({ onClose, onWatchAdded, onWatchUpdated, watchToEdit = null }) {
  const isEditing = Boolean(watchToEdit);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [caseMaterials, setCaseMaterials] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes, caseMaterialsRes, brandsRes] = await Promise.all([
          getCategories(),
          getCaseMaterials(),
          getBrands().catch(() => ({ data: [] })),
        ]);
        setCategories(categoriesRes.data);
        setBrands(Array.isArray(brandsRes.data) ? brandsRes.data : []);
        setCaseMaterials(caseMaterialsRes.data);
      } catch (error) {
        console.error("Failed to fetch categories or case materials", error);
      }
    };
    fetchData();
  }, []);

  const [formData, setFormData] = useState(() => createInitialFormData(watchToEdit));

  // Brand picker: UI-only, narrows the collection list
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [brandTouched, setBrandTouched] = useState(false);

  // When editing, preselect the brand of the watch's current collection
  useEffect(() => {
    if (brandTouched || !formData.catalogue) return;
    const current = categories.find((c) => String(c.id) === String(formData.catalogue));
    if (current?.brand_id) setSelectedBrandId(String(current.brand_id));
  }, [categories, formData.catalogue, brandTouched]);

  const collectionOptions = selectedBrandId
    ? categories.filter((c) => String(c.brand_id) === selectedBrandId)
    : categories;

  const handleBrandSelect = (e) => {
    const brandId = e.target.value;
    setBrandTouched(true);
    setSelectedBrandId(brandId);
    // Clear the collection if it belongs to another brand
    setFormData((prev) => {
      const current = categories.find((c) => String(c.id) === String(prev.catalogue));
      return brandId && current && String(current.brand_id) !== brandId
        ? { ...prev, catalogue: "" }
        : prev;
    });
  };

  const [previewImage, setPreviewImage] = useState(watchToEdit?.main_img ?? null);
  const [previewMoreImages, setPreviewMoreImages] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes("technicalData.")) {
      const field = name.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        technicalData: {
          ...prev.technicalData,
          [field]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSingleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({
        ...prev,
        main_img: file,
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
      setFormData((prev) => ({
        ...prev,
        moreImgs: [...prev.moreImgs, ...files],
      }));

      files.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewMoreImages((prev) => [
            ...prev,
            { file, url: reader.result },
          ]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleDeleteMoreImg = (index) => {
    setFormData((prev) => ({
      ...prev,
      moreImgs: prev.moreImgs.filter((_, i) => i !== index),
    }));
    setPreviewMoreImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({
        ...prev,
        video: file,
      }));
    }
  };

  const handleFeatureChange = (e) => {
    const { value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      features: checked
        ? [...prev.features, value]
        : prev.features.filter((feature) => feature !== value),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setIsSaving(true);
    const formDataToSend = new FormData();

    // Append all non-file fields
    Object.keys(formData).forEach((key) => {
      if (
        key !== "main_img" &&
        key !== "moreImgs" &&
        key !== "video" &&
        key !== "technicalData"
      ) {
        if (Array.isArray(formData[key])) {
          formData[key].forEach((item) =>
            formDataToSend.append(`${key}[]`, item)
          );
        } else {
          formDataToSend.append(key, formData[key]);
        }
      }
    });

    // Append technical data
    Object.keys(formData.technicalData).forEach((key) => {
      formDataToSend.append(
        `technicalData[${key}]`,
        formData.technicalData[key]
      );
    });

    // Append files
    if (formData.main_img) {
      formDataToSend.append("main_img", formData.main_img);
    }

    formData.moreImgs.forEach((file) => {
      formDataToSend.append("moreImgs[]", file);
    });

    if (formData.video) {
      formDataToSend.append("video", formData.video);
    }

    if (isEditing) {
      formDataToSend.append("_method", "PUT");
      formDataToSend.append("case_materials_present", "1");
      formDataToSend.append("features_present", "1");
    }

    try {
      const response = isEditing
        ? await updateWatch(watchToEdit.id, formDataToSend)
        : await AddWatchInfo(formDataToSend);

      if (isEditing) {
        onWatchUpdated?.(response.data);
      } else {
        setFormData(createInitialFormData());
        setPreviewImage(null);
        setPreviewMoreImages([]);
        onWatchAdded?.(response.data);
      }
    } catch (error) {
      const validationErrors = Object.values(error.response?.data?.errors ?? {}).flat();
      setErrorMessage(
        validationErrors[0] ||
          error.response?.data?.message ||
          error.message ||
          `Unable to ${isEditing ? "update" : "add"} watch.`
      );
    } finally {
      setIsSaving(false);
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
    <motion.div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}>
      <motion.div
        className="bg-white shadow-xl rounded-2xl max-w-5xl w-full mx-4 p-8 relative max-h-[90vh] overflow-y-auto"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}>
        {/* Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full p-2 transition-colors"
            aria-label="Close">
            <FontAwesomeIcon icon={faX} className="w-5 h-5" />
          </button>
        )}

        <h2 className="text-3xl font-bold mb-8 text-center text-gray-800">
          {isEditing ? "Edit Watch" : "Add New Watch"}
        </h2>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
          encType="multipart/form-data">
        {errorMessage && (
          <p role="alert" className="md:col-span-2 rounded bg-red-50 p-3 text-red-700">
            {errorMessage}
          </p>
        )}
        <input
          className="input border p-2 rounded"
          name="title"
          placeholder="Title"
          value={formData.title}
          onChange={handleChange}
          required
        />
        <input
          className="input border p-2 rounded"
          name="subTitle"
          placeholder="Under Title"
          value={formData.subTitle}
          onChange={handleChange}
          required
        />
        <input
          className="input border p-2 rounded"
          name="price"
          type="number"
          placeholder="Price"
          value={formData.price}
          onChange={handleChange}
          required
        />
        <input
          className="input border p-2 rounded"
          name="review"
          type="number"
          placeholder="Review (max 5)"
          step="0.1"
          max="5"
          value={formData.review}
          onChange={handleChange}
          required
        />

        {/* Color selection */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Choose Color For Watchdetails Circle
          </label>
          <input
            type="color"
            name="color"
            value={formData.color}
            onChange={handleChange}
            className="w-1/2 h-10 p-1 rounded border cursor-pointer"
            required
          />
        </div>

        <input
          className="input border p-2 rounded"
          name="made_in"
          placeholder="Made In"
          value={formData.made_in}
          onChange={handleChange}
          required
        />
        <input
          className="input border p-2 rounded"
          name="warranty"
          placeholder="Warranty"
          value={formData.warranty}
          onChange={handleChange}
          required
        />
        <input
          className="input border p-2 rounded"
          name="stock"
          type="number"
          placeholder="Stock"
          value={formData.stock}
          onChange={handleChange}
          required
        />
        <input
          className="input border p-2 rounded"
          name="release_date"
          type="date"
          value={formData.release_date}
          onChange={handleChange}
          required
        />

        {/* Gender Selection */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Gender
          </label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            className="input border p-2 rounded w-full"
            required>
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

        {/* Brand (narrows the collection list; the watch takes its collection's brand) */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Brand
          </label>
          <select
            value={selectedBrandId}
            onChange={handleBrandSelect}
            className="input border p-2 rounded w-full">
            <option value="">All brands</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        </div>

        {/* Collection Dropdown */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Collection
          </label>
          <select
            name="catalogue"
            value={formData.catalogue}
            onChange={handleChange}
            className="input border p-2 rounded w-full"
            required>
            <option value="">Select collection</option>
            {collectionOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
                {!selectedBrandId && option.brand ? ` (${option.brand})` : ""}
              </option>
            ))}
          </select>
          {selectedBrandId && collectionOptions.length === 0 && (
            <p className="mt-1 text-xs text-gray-500">
              This brand has no collections yet. Add one in Catalogue options.
            </p>
          )}
        </div>

        {/* Size */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Size
          </label>
          <select
            name="size"
            value={formData.size}
            onChange={handleChange}
            className="input border p-2 rounded w-full"
            required>
            <option value="">Select Size</option>
            <option value="Bold">Bold</option>
            <option value="Discreet">Discreet</option>
          </select>
        </div>

        {/* Case Materials */}
        <div className="col-span-1 md:col-span-2">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Case Materials
          </label>
          <div className="flex flex-wrap gap-4">
            {/* ["stainlessSteel", "sednaGold", "diamonds", "moonShine", "sapphireCrystal", "motherOfPearl", "yellowGold", "Ceramic","Aluminium","Titanium"] */}
            {caseMaterials.map((material) => (
              <label
                key={material.id}
                className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  value={material.id}
                  checked={formData.case_materials.includes(material.id)}
                  onChange={(e) => {
                    const value = parseInt(e.target.value, 10); // Convert to number
                    setFormData((prev) => ({
                      ...prev,
                      case_materials: prev.case_materials.includes(value)
                        ? prev.case_materials.filter((m) => m !== value)
                        : [...prev.case_materials, value],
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
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Main Image
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleSingleFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            required={!isEditing}
          />
          {previewImage && (
            <img
              src={previewImage}
              alt="Preview"
              className="mt-4 rounded-lg shadow-md w-32 h-32 object-cover"
            />
          )}
        </div>

        {/* Upload More Images */}
        <div className="col-span-1 md:col-span-2">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            More Images
          </label>
          {watchToEdit?.watch_images?.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-3">
              <p className="w-full text-sm text-gray-500">
                Current additional images (uploading new images replaces them).
              </p>
              {watchToEdit.watch_images.map((image, index) => (
                <img
                  key={`${image}-${index}`}
                  src={image}
                  alt={`Current additional watch image ${index + 1}`}
                  className="h-20 w-20 rounded-lg object-cover"
                />
              ))}
            </div>
          )}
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
                <img
                  src={file.url}
                  alt="More Preview"
                  className="w-24 h-24 rounded-lg object-cover shadow"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteMoreImg(index)}
                  className="absolute top-0 right-0 text-white rounded-full text-[12px] cursor-pointer">
                  <FontAwesomeIcon
                    icon={faX}
                    className="p-1 text-gray-600 hover:text-red-600"
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Upload Videos */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Videos
          </label>
          <input
            type="file"
            accept="video/*"
            onChange={handleVideoChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        <input
          className="input border p-2 rounded"
          name="serial_number"
          placeholder="Serial Number"
          value={formData.serial_number}
          onChange={handleChange}
          required
        />

        {/* Features */}
        <div className="col-span-1 md:col-span-2 mt-4">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Features
          </label>
          <div className="flex flex-wrap gap-4">
            {[
              "diamand",
              "antiMagnetique",
              "WaterResistant",
              "Chronometer",
              "Date",
              "MasterChronometerCertified",
              "Screw-inCrown",
              "SmallSeconds",
              "TransparentCaseback",
              "Time zone function",
              "Tourbillon",
              "Power Reserve Indicator",
              "Numbered Edition",
              "Chronograph",
              "Tachymeter", 
              "Very Rare"
            ].map((feature) => (
              <label key={feature} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  value={feature}
                  name="features"
                  checked={formData.features.includes(feature)}
                  onChange={handleFeatureChange}
                  className="form-checkbox text-blue-600"
                />
                <span className="capitalize">
                  {feature.replace(/([A-Z])/g, " $1").trim()}
                </span>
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
                placeholder={
                  key.charAt(0).toUpperCase() +
                  key.slice(1).replace(/([A-Z])/g, " $1")
                }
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
          disabled={isSaving}
          className="col-span-1 md:col-span-2 mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition duration-200 disabled:cursor-not-allowed disabled:opacity-60">
          {isSaving
            ? isEditing
              ? "Saving changes..."
              : "Adding watch..."
            : isEditing
              ? "Save Changes"
              : "Add Watch"}
        </button>
      </form>
      </motion.div>
    </motion.div>
  );
}

export default AddWatch;
