import React, { useState } from "react";
import { addPost } from "../services/postApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faX } from "@fortawesome/free-solid-svg-icons";
import { motion } from "framer-motion";

const AddPostForm = ({ onClose, onPostAdded }) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    watch_img: null,
  });
  
  const [previewImage, setPreviewImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.match('image.*')) {
      setErrorMsg("Please select a valid image (JPEG, PNG, WEBP)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Image size must be less than 5MB");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      watch_img: file,
    }));

    const reader = new FileReader();
    reader.onload = (event) => {
      setPreviewImage(event.target.result);
    };
    reader.readAsDataURL(file);
    setErrorMsg("");
  };

  const handleDeleteImage = () => {
    setFormData((prev) => ({
      ...prev,
      watch_img: null,
    }));
    setPreviewImage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    
    if (!formData.watch_img) {
      return setErrorMsg("Please select an image");
    }
    if (!formData.title.trim()) {
      return setErrorMsg("Title is required");
    }
    if (formData.title.length > 200) {
      return setErrorMsg("Title must be less than 200 characters");
    }
    if (!formData.description.trim()) {
      return setErrorMsg("Description is required");
    }

    const formDataToSend = new FormData();
    formDataToSend.append("title", formData.title);
    formDataToSend.append("description", formData.description);
    formDataToSend.append("watch_img", formData.watch_img);

    setLoading(true);
    try {
      const response = await addPost(formDataToSend);
      
      setFormData({
        title: "",
        description: "",
        watch_img: null,
      });
      setPreviewImage(null);
      setSuccessMsg("Post created successfully!");
      
      setTimeout(() => {
        onPostAdded();
        onClose();
      }, 2000);
    } catch (error) {
      console.error("Error creating post:", error);
      let errorMessage = "An error occurred while creating the post";
      
      if (error.response) {
        if (error.response.status === 401) {
          errorMessage = "Please login to create a post";
        } else if (error.response.data?.errors) {
          errorMessage = Object.values(error.response.data.errors).flat().join(", ");
        } else if (error.response.data?.message) {
          errorMessage = error.response.data.message;
        }
      }
      
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 20 }}
      className="fixed inset-y-0 h-[80vh] top-[60px] right-0 w-full max-w-md bg-white z-50 rounded-l-lg  shadow-xl overflow-y-auto"
    >
      <div className="p-6 h-full">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Create New Post</h2>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-xl"
          >
            <FontAwesomeIcon icon={faX} />
          </button>
        </div>
        
        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md">
            {errorMsg}
          </div>
        )}
        
        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-md">
            {successMsg}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block mb-2 font-medium text-gray-700">
              Title *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.title}
              onChange={handleChange}
              maxLength={200}
              placeholder="Enter post title"
              required
            />
            <p className="mt-1 text-sm text-gray-500">
              {formData.title.length}/200 characters
            </p>
          </div>
          
          <div>
            <label htmlFor="description" className="block mb-2 font-medium text-gray-700">
              Description *
            </label>
            <textarea
              id="description"
              name="description"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.description}
              onChange={handleChange}
              rows={5}
              placeholder="Enter post description"
              required
            />
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">
              Watch Image *
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center transition-colors hover:border-blue-400">
              {previewImage ? (
                <div className="relative inline-block">
                  <img
                    src={previewImage}
                    alt="Preview"
                    className="rounded-lg shadow-md max-h-64 mx-auto"
                  />
                  <button
                    type="button"
                    onClick={handleDeleteImage}
                    className="absolute -top-3 -right-3 bg-white rounded-full p-2 shadow-md hover:bg-red-50 transition-colors"
                    aria-label="Remove image"
                  >
                    <FontAwesomeIcon icon={faX} className="text-red-500 h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="file"
                    name="watch_img"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="watch_img_input"
                    required
                  />
                  <label
                    htmlFor="watch_img_input"
                    className="cursor-pointer inline-flex items-center px-4 py-2 bg-gray-50 border border-gray-200 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <svg className="-ml-1 mr-2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                    </svg>
                    Upload Image
                  </label>
                  <p className="text-sm text-gray-500">
                    JPEG, PNG, or WEBP (Max 5MB)
                  </p>
                </div>
              )}
            </div>
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mb-6 px-4 bg-[#C40D2E] hover:bg-[#C40D2E] text-white font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Creating Post...
              </>
            ) : (
              "Create Post"
            )}
          </button>
        </form>
      </div>
    </motion.div>
  );
};

export default AddPostForm;