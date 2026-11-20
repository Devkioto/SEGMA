import React, { useState, useRef } from "react";
import { addPost } from "../services/postApi";
import { motion, AnimatePresence } from "framer-motion";

const BRANDS = [
  "Rolex", "Patek Philippe", "Audemars Piguet", "Richard Mille", "Vacheron Constantin",
  "A. Lange & Söhne", "Jaeger-LeCoultre", "IWC", "Omega", "Breitling",
  "TAG Heuer", "Hublot", "Cartier", "Panerai", "Tudor", "Other",
];

const MAX_IMAGES = 3;

const AddPostForm = ({ onClose, onPostAdded }) => {
  const [images, setImages] = useState([null, null, null]); // [File|null, ...]
  const [previews, setPreviews] = useState([null, null, null]);
  const [activeSlot, setActiveSlot] = useState(0); // which big preview is shown
  const [formData, setFormData] = useState({ title: "", description: "", brand: "" });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [draggingSlot, setDraggingSlot] = useState(null);
  const fileRefs = [useRef(null), useRef(null), useRef(null)];

  const processFile = (file, slot) => {
    if (!file) return;
    if (!file.type.match("image.*")) { setErrorMsg("Please select a valid image (JPEG, PNG, WEBP)"); return; }
    if (file.size > 5 * 1024 * 1024) { setErrorMsg("Image size must be less than 5MB"); return; }
    setErrorMsg("");
    const reader = new FileReader();
    reader.onload = (e) => {
      setImages((prev) => { const n = [...prev]; n[slot] = file; return n; });
      setPreviews((prev) => { const n = [...prev]; n[slot] = e.target.result; return n; });
      setActiveSlot(slot);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e, slot) => processFile(e.target.files[0], slot);

  const handleDrop = (e, slot) => {
    e.preventDefault();
    setDraggingSlot(null);
    processFile(e.dataTransfer.files[0], slot);
  };

  const removeImage = (slot) => {
    setImages((prev) => { const n = [...prev]; n[slot] = null; return n; });
    setPreviews((prev) => { const n = [...prev]; n[slot] = null; return n; });
    if (activeSlot === slot) {
      const next = previews.findIndex((p, i) => p && i !== slot);
      setActiveSlot(next >= 0 ? next : 0);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (!images[0]) return setErrorMsg("Please add at least one image");
    if (!formData.title.trim()) return setErrorMsg("Title is required");
    if (formData.title.length > 200) return setErrorMsg("Title must be less than 200 characters");
    if (!formData.description.trim()) return setErrorMsg("Description is required");

    const payload = new FormData();
    payload.append("title", formData.title);
    payload.append("description", formData.description);
    payload.append("watch_img", images[0]);
    if (images[1]) payload.append("watch_img_2", images[1]);
    if (images[2]) payload.append("watch_img_3", images[2]);
    if (formData.brand) payload.append("brand", formData.brand);

    setLoading(true);
    try {
      await addPost(payload);
      setSuccessMsg("Post published!");
      setTimeout(() => { onPostAdded(); onClose(); }, 1200);
    } catch (error) {
      let msg = "An error occurred while creating the post";
      if (error.response?.status === 401) msg = "Please log in to create a post";
      else if (error.response?.data?.errors) msg = Object.values(error.response.data.errors).flat().join(", ");
      else if (error.response?.data?.message) msg = error.response.data.message;
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const slotLabels = ["Main photo", "2nd photo", "3rd photo"];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 16 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-3xl bg-[#111] rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-white/5">
          <div>
            <h2 className="text-xl font-bold text-white">Share Your Watch</h2>
            <p className="text-xs text-white/35 mt-0.5">Up to 3 photos · first photo is the cover</p>
          </div>
          <button onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col md:flex-row gap-6">

          {/* Left — image upload area */}
          <div className="md:w-64 flex-shrink-0 flex flex-col gap-3">
            {/* Big preview / main drop zone */}
            <div className="aspect-square rounded-xl overflow-hidden bg-black relative group">
              {previews[activeSlot] ? (
                <>
                  <img src={previews[activeSlot]} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(activeSlot)}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-[#C40D2E] transition-colors text-xs opacity-0 group-hover:opacity-100">
                    ✕
                  </button>
                  {activeSlot === 0 && (
                    <span className="absolute bottom-2 left-2 text-[10px] font-bold bg-[#C40D2E] text-white px-2 py-0.5 rounded-full">COVER</span>
                  )}
                </>
              ) : (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDraggingSlot(activeSlot); }}
                  onDragLeave={() => setDraggingSlot(null)}
                  onDrop={(e) => handleDrop(e, activeSlot)}
                  onClick={() => fileRefs[activeSlot].current?.click()}
                  className={`w-full h-full flex flex-col items-center justify-center cursor-pointer border-2 border-dashed transition-all gap-3 ${
                    draggingSlot === activeSlot ? "border-[#C40D2E] bg-[#C40D2E]/5" : "border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                    <svg className="w-5 h-5 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium text-white/40">{slotLabels[activeSlot]}</p>
                    <p className="text-[10px] text-white/20 mt-0.5">Drop or click</p>
                  </div>
                </div>
              )}
            </div>

            {/* Three thumbnail slots */}
            <div className="flex gap-2">
              {[0, 1, 2].map((slot) => (
                <div key={slot} className="flex-1 flex flex-col gap-1">
                  <div
                    className={`aspect-square rounded-lg overflow-hidden relative cursor-pointer border-2 transition-all ${
                      activeSlot === slot ? "border-[#C40D2E]" : "border-white/10 hover:border-white/25"
                    }`}
                    onClick={() => { setActiveSlot(slot); if (!previews[slot]) fileRefs[slot].current?.click(); }}
                    onDragOver={(e) => { e.preventDefault(); setDraggingSlot(slot); }}
                    onDragLeave={() => setDraggingSlot(null)}
                    onDrop={(e) => handleDrop(e, slot)}
                  >
                    {previews[slot] ? (
                      <>
                        <img src={previews[slot]} alt={`Slot ${slot + 1}`} className="w-full h-full object-cover" />
                        {slot === 0 && (
                          <span className="absolute bottom-0.5 left-0.5 text-[8px] font-bold bg-[#C40D2E] text-white px-1 py-0.5 rounded">COVER</span>
                        )}
                      </>
                    ) : (
                      <div className={`w-full h-full flex items-center justify-center ${draggingSlot === slot ? "bg-[#C40D2E]/10" : "bg-white/[0.02]"}`}>
                        <svg className="w-4 h-4 text-white/15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className="text-[9px] text-white/20 text-center truncate">{slotLabels[slot]}</p>
                </div>
              ))}
            </div>

            {/* Hidden inputs */}
            {[0, 1, 2].map((slot) => (
              <input key={slot} ref={fileRefs[slot]} type="file" accept="image/*"
                onChange={(e) => handleFileChange(e, slot)} className="hidden" />
            ))}

            <p className="text-[10px] text-white/15 text-center">JPEG · PNG · WEBP · 5MB max each</p>
          </div>

          {/* Right — form */}
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-4">
            <AnimatePresence>
              {errorMsg && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="p-3 bg-red-900/30 border border-red-500/20 text-red-400 rounded-xl text-sm">
                  {errorMsg}
                </motion.div>
              )}
              {successMsg && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="p-3 bg-green-900/30 border border-green-500/20 text-green-400 rounded-xl text-sm flex items-center gap-2">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  {successMsg}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Brand */}
            <div>
              <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
                Brand <span className="text-white/20 normal-case tracking-normal font-normal">— optional</span>
              </label>
              <select name="brand" value={formData.brand} onChange={handleChange}
                className="w-full bg-white/5 border border-white/8 rounded-xl px-4 py-2.5 text-sm text-white/70 outline-none focus:ring-1 focus:ring-white/20 transition-all appearance-none">
                <option value="" className="bg-[#111]">Select brand…</option>
                {BRANDS.map(b => <option key={b} value={b} className="bg-[#111]">{b}</option>)}
              </select>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
                Title <span className="text-[#C40D2E]">*</span>
              </label>
              <input type="text" name="title" value={formData.title} onChange={handleChange}
                maxLength={200} placeholder="e.g. My Daytona ref. 116500LN"
                className="w-full bg-white/5 border border-white/8 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:ring-1 focus:ring-white/20 transition-all"
                required />
              <p className="mt-1.5 text-[11px] text-white/20 text-right">{formData.title.length}/200</p>
            </div>

            {/* Description */}
            <div className="flex-1">
              <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
                Description <span className="text-[#C40D2E]">*</span>
              </label>
              <textarea name="description" value={formData.description} onChange={handleChange}
                rows={5} placeholder="Tell the community about this watch — reference, story, what makes it special…"
                className="w-full bg-white/5 border border-white/8 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:ring-1 focus:ring-white/20 transition-all resize-none"
                required />
            </div>

            {/* Submit */}
            <motion.button type="submit" disabled={loading || !!successMsg}
              whileHover={{ scale: loading ? 1 : 1.01 }} whileTap={{ scale: loading ? 1 : 0.98 }}
              className="w-full py-3 bg-[#C40D2E] hover:bg-[#a00b26] text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm">
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Publishing…
                </>
              ) : "Publish Post"}
            </motion.button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};

export default AddPostForm;
