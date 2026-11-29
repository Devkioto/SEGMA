import { useEffect, useMemo, useRef, useState } from "react";
import { AddWatchInfo, getWatch, updateWatch, updateWatchShowcase } from "../../services/watchApi";
import { getStraps } from "../../services/strapApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faX, faCloudArrowUp, faTrash, faFilm, faCheck } from "@fortawesome/free-solid-svg-icons";
import { getCaseMaterials } from "../../services/CaseMaterialsApi";
import { getCategories } from "../../services/CategorieApi";
import { getBrands } from "../../services/BrandApi";
import { motion } from "framer-motion";
import { formatCurrency } from "../../utils/cartUtils";
import {
  BOX_PAPERS,
  CONDITIONS,
  DIAL_COLORS,
  FEATURES,
  GENDERS,
  MOVEMENT_TYPES,
  SIZES,
  TECH_FIELDS,
  conditionLabel,
} from "../../utils/watchLabels";

const COUNTRIES = ["Swiss", "Germany", "Japan", "France", "Italy", "United Kingdom", "United States"];

const createInitialFormData = (watch = null) => ({
  title: watch?.title ?? "",
  subTitle: watch?.subtitle ?? watch?.subTitle ?? "",
  price: watch?.price ?? "",
  retail_price: watch?.retail_price ?? "",
  color: watch?.color ?? "#000000",
  dial_color: watch?.dial_color ?? watch?.technical_data?.dial_color ?? "",
  made_in: watch?.made_in ?? "Swiss",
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
  gender: watch?.gender !== undefined && watch?.gender !== null ? String(watch.gender) : "",
  catalogue: String(watch?.categories?.[0]?.id ?? ""),
  condition: watch?.condition ?? "",
  box_papers: watch?.box_papers ?? "",
  production_year: watch?.production_year ?? "",
  movement_type: watch?.movement_type ?? "",
  calibre: watch?.calibre ?? "",
  limited_edition: watch?.limited_edition ?? "",
  technicalData: Object.fromEntries(
    TECH_FIELDS.map(({ key }) => [key, watch?.technical_data?.[key] ?? ""])
  ),
  features: Array.isArray(watch?.features) ? watch.features : [],
});

// Fields the server requires (label shown in the checklist)
const REQUIRED = [
  ["catalogue", "Collection"],
  ["title", "Title"],
  ["subTitle", "Subtitle"],
  ["serial_number", "Serial number"],
  ["price", "Price"],
  ["stock", "Stock"],
  ["warranty", "Warranty"],
  ["release_date", "Release date"],
  ["made_in", "Made in"],
  ["gender", "Gender"],
  ["size", "Size"],
  ["dial_color", "Dial colour"],
  ["description", "Description"],
];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/15";

/** Labelled field wrapper with an optional hint and the server's error message */
function Field({ label, required, hint, error, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-gray-600">
        {label}
        {required && <span className="text-[#C40D2E]">*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-gray-400">{hint}</span>}
      {error && <span className="mt-1 block text-[11px] font-medium text-[#C40D2E]">{error}</span>}
    </label>
  );
}

function Section({ id, title, subtitle, children }) {
  return (
    <section id={id} className="scroll-mt-4 rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-gray-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active ? "border-[#C40D2E] bg-[#C40D2E] text-white" : "border-gray-300 bg-white text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E]"
      }`}>
      {active && <FontAwesomeIcon icon={faCheck} className="h-2.5 w-2.5" />}
      {children}
    </button>
  );
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-gray-800">{label}</p>
        {hint && <p className="text-xs text-gray-500">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-[#C40D2E]" : "bg-gray-300"}`}>
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );
}

/** Drag-and-drop file area */
function DropZone({ accept, multiple, onFiles, children, className = "" }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const files = Array.from(e.dataTransfer.files || []);
        if (files.length) onFiles(multiple ? files : [files[0]]);
      }}
      className={`cursor-pointer rounded-xl border-2 border-dashed transition-colors ${
        dragging ? "border-[#C40D2E] bg-[#C40D2E]/5" : "border-gray-300 hover:border-[#C40D2E]/60"
      } ${className}`}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) onFiles(files);
          e.target.value = "";
        }}
      />
      {children}
    </div>
  );
}

const readAsDataUrl = (file) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });

function AddWatch({ onClose, onWatchAdded, onWatchUpdated, watchToEdit = null }) {
  const isEditing = Boolean(watchToEdit);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [caseMaterials, setCaseMaterials] = useState([]);
  const [formData, setFormData] = useState(() => createInitialFormData(watchToEdit));
  const [showcase, setShowcase] = useState({
    is_exclusive: Boolean(watchToEdit?.is_exclusive),
    is_new_arrival: Boolean(watchToEdit?.is_new_arrival),
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [previewImage, setPreviewImage] = useState(watchToEdit?.main_img ?? null);
  const [previewMoreImages, setPreviewMoreImages] = useState([]);
  const submitStatus = useRef("published");

  // ── Straps ──
  // Library of all straps, and this watch's links: [{ id, is_default, existingWorn, wornFile, wornPreview, removeWorn }]
  const [allStraps, setAllStraps] = useState([]);
  const [strapLinks, setStrapLinks] = useState([]);
  const [strapSearch, setStrapSearch] = useState("");
  // When editing, the straps are loaded from the watch first; until then the form
  // does not send the straps section, so existing links can never be wiped by accident.
  const [strapsLoaded, setStrapsLoaded] = useState(!isEditing);
  const [headImg, setHeadImg] = useState({ existing: watchToEdit?.head_img ?? null, file: null, preview: null, remove: false });

  useEffect(() => {
    getStraps().then((res) => setAllStraps(Array.isArray(res.data) ? res.data : [])).catch(() => setAllStraps([]));
    if (!isEditing) return;
    getWatch(watchToEdit.id)
      .then((res) => {
        const full = res.data?.data ?? res.data;
        setStrapLinks(
          (full?.straps ?? []).map((s) => ({ id: s.id, is_default: s.is_default, existingWorn: s.worn_image, wornFile: null, wornPreview: null, removeWorn: false }))
        );
        setHeadImg((h) => ({ ...h, existing: full?.head_img ?? null }));
        setStrapsLoaded(true);
      })
      .catch(() => setStrapsLoaded(false));
  }, [isEditing, watchToEdit?.id]);

  const strapById = useMemo(() => Object.fromEntries(allStraps.map((s) => [s.id, s])), [allStraps]);
  const linkedIds = new Set(strapLinks.map((l) => l.id));
  const strapResults = allStraps.filter((s) => {
    const q = strapSearch.trim().toLowerCase();
    return !q || [s.name, s.description, s.color_name, s.reference, s.material].some((v) => v?.toLowerCase().includes(q));
  });

  const toggleStrap = (strapId) =>
    setStrapLinks((links) => {
      if (links.some((l) => l.id === strapId)) {
        const next = links.filter((l) => l.id !== strapId);
        // keep exactly one default
        if (next.length && !next.some((l) => l.is_default)) next[0] = { ...next[0], is_default: true };
        return next;
      }
      return [...links, { id: strapId, is_default: links.length === 0, existingWorn: null, wornFile: null, wornPreview: null, removeWorn: false }];
    });
  const setDefaultStrap = (strapId) => setStrapLinks((links) => links.map((l) => ({ ...l, is_default: l.id === strapId })));
  const setWornPhoto = async (strapId, file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const preview = await readAsDataUrl(file);
    setStrapLinks((links) => links.map((l) => (l.id === strapId ? { ...l, wornFile: file, wornPreview: preview, removeWorn: false } : l)));
  };
  const removeWornPhoto = (strapId) =>
    setStrapLinks((links) => links.map((l) => (l.id === strapId ? { ...l, wornFile: null, wornPreview: null, removeWorn: Boolean(l.existingWorn) } : l)));
  const setHeadFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setHeadImg((h) => ({ ...h, file, preview: null, remove: false }));
    const preview = await readAsDataUrl(file);
    setHeadImg((h) => ({ ...h, preview }));
  };

  useEffect(() => {
    Promise.all([
      getCategories(),
      getCaseMaterials(),
      getBrands().catch(() => ({ data: [] })),
    ])
      .then(([categoriesRes, caseMaterialsRes, brandsRes]) => {
        setCategories(categoriesRes.data ?? []);
        setCaseMaterials(caseMaterialsRes.data ?? []);
        setBrands(Array.isArray(brandsRes.data) ? brandsRes.data : []);
      })
      .catch((error) => console.error("Failed to load form options", error));
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !isSaving && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, isSaving]);

  // Brand picker (UI only): narrows the collection list; the watch takes its collection's brand
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [brandTouched, setBrandTouched] = useState(false);
  useEffect(() => {
    if (brandTouched || !formData.catalogue) return;
    const current = categories.find((c) => String(c.id) === String(formData.catalogue));
    if (current?.brand_id) setSelectedBrandId(String(current.brand_id));
  }, [categories, formData.catalogue, brandTouched]);

  const collectionOptions = selectedBrandId
    ? categories.filter((c) => String(c.brand_id) === selectedBrandId)
    : categories;
  const selectedCollection = categories.find((c) => String(c.id) === String(formData.catalogue));
  const brandName = brands.find((b) => String(b.id) === selectedBrandId)?.name ?? selectedCollection?.brand ?? "";

  const set = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };
  const setTech = (key, value) =>
    setFormData((prev) => ({ ...prev, technicalData: { ...prev.technicalData, [key]: value } }));
  const onInput = (e) => set(e.target.name, e.target.value);

  const handleBrandSelect = (e) => {
    const brandId = e.target.value;
    setBrandTouched(true);
    setSelectedBrandId(brandId);
    const current = categories.find((c) => String(c.id) === String(formData.catalogue));
    if (brandId && current && String(current.brand_id) !== brandId) set("catalogue", "");
  };

  const toggleInList = (key, value) =>
    setFormData((prev) => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter((v) => v !== value) : [...prev[key], value],
    }));

  const handleMainImage = async ([file]) => {
    if (!file || !file.type.startsWith("image/")) return;
    set("main_img", file);
    setPreviewImage(await readAsDataUrl(file));
  };

  const handleMoreImages = async (files) => {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (!images.length) return;
    setFormData((prev) => ({ ...prev, moreImgs: [...prev.moreImgs, ...images] }));
    const urls = await Promise.all(images.map(readAsDataUrl));
    setPreviewMoreImages((prev) => [...prev, ...urls]);
  };

  const removeMoreImage = (index) => {
    setFormData((prev) => ({ ...prev, moreImgs: prev.moreImgs.filter((_, i) => i !== index) }));
    setPreviewMoreImages((prev) => prev.filter((_, i) => i !== index));
  };

  const missing = useMemo(() => {
    const list = REQUIRED.filter(([key]) => String(formData[key] ?? "").trim() === "").map(([, label]) => label);
    if (!isEditing && !formData.main_img) list.unshift("Main photo");
    if (formData.case_materials.length === 0) list.push("Case material");
    return list;
  }, [formData, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setFieldErrors({});
    if (missing.length) {
      setErrorMessage(`Please fill in: ${missing.join(", ")}.`);
      return;
    }
    setIsSaving(true);

    const fd = new FormData();
    const skip = new Set(["main_img", "moreImgs", "video", "technicalData"]);
    Object.entries(formData).forEach(([key, value]) => {
      if (skip.has(key)) return;
      if (Array.isArray(value)) value.forEach((item) => fd.append(`${key}[]`, item));
      else fd.append(key, value ?? "");
    });
    Object.entries(formData.technicalData).forEach(([key, value]) => fd.append(`technicalData[${key}]`, value ?? ""));
    fd.append("status", submitStatus.current);
    if (formData.main_img) fd.append("main_img", formData.main_img);
    formData.moreImgs.forEach((file) => fd.append("moreImgs[]", file));
    if (formData.video) fd.append("video", formData.video);

    // Watch without strap
    if (headImg.file) fd.append("head_img", headImg.file);
    else if (headImg.remove) fd.append("remove_head_img", "1");

    // Compatible straps (only once they were loaded, see strapsLoaded)
    if (strapsLoaded) {
      fd.append("straps_present", "1");
      strapLinks.forEach((link, i) => {
        fd.append(`straps[${i}][id]`, link.id);
        fd.append(`straps[${i}][is_default]`, link.is_default ? "1" : "0");
        if (link.removeWorn) fd.append(`straps[${i}][remove_worn]`, "1");
        if (link.wornFile) fd.append(`strap_worn_images[${link.id}]`, link.wornFile);
      });
    }

    if (isEditing) {
      fd.append("_method", "PUT");
      fd.append("case_materials_present", "1");
      fd.append("features_present", "1");
    }

    try {
      const response = isEditing ? await updateWatch(watchToEdit.id, fd) : await AddWatchInfo(fd);
      let saved = response.data?.data ?? response.data;

      // Homepage sections are saved separately (they have a 10-watch limit)
      const changedShowcase = {};
      if (showcase.is_exclusive !== Boolean(watchToEdit?.is_exclusive)) changedShowcase.is_exclusive = showcase.is_exclusive;
      if (showcase.is_new_arrival !== Boolean(watchToEdit?.is_new_arrival)) changedShowcase.is_new_arrival = showcase.is_new_arrival;
      let showcaseWarning = "";
      if (saved?.id && Object.keys(changedShowcase).length) {
        try {
          const res = await updateWatchShowcase(saved.id, changedShowcase);
          saved = { ...saved, is_exclusive: res.data.is_exclusive, is_new_arrival: res.data.is_new_arrival };
        } catch (err) {
          showcaseWarning = Object.values(err.response?.data?.errors ?? {}).flat()[0] || "Homepage selection not saved.";
        }
      }
      if (showcaseWarning) window.alert(`Watch saved. ${showcaseWarning}`);

      if (isEditing) onWatchUpdated?.(saved);
      else onWatchAdded?.(saved);
    } catch (error) {
      const errors = error.response?.data?.errors ?? {};
      const mapped = {};
      Object.entries(errors).forEach(([key, messages]) => {
        const normalised = key.startsWith("technicalData.") ? key : key.replace(/\.\d+$/, "");
        mapped[normalised] = messages[0];
      });
      setFieldErrors(mapped);
      setErrorMessage(
        Object.keys(mapped).length
          ? "Some fields need attention (marked in red)."
          : error.response?.data?.message || error.message || `Unable to ${isEditing ? "update" : "add"} watch.`
      );
    } finally {
      setIsSaving(false);
    }
  };

  const err = (key) => fieldErrors[key];
  const isDraft = (watchToEdit?.status ?? "published") === "draft";
  const sections = [
    ["identity", "Identity"],
    ["pricing", "Price & stock"],
    ["condition", "Condition"],
    ["media", "Photos & video"],
    ["look", "Look"],
    ["straps", "Straps"],
    ["specs", "Movement & specs"],
    ["features", "Features"],
    ["description", "Description"],
    ["homepage", "Homepage"],
  ];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 md:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && !isSaving && onClose?.()}>
      <motion.form
        onSubmit={handleSubmit}
        encType="multipart/form-data"
        noValidate
        className="flex h-full w-full max-w-6xl flex-col overflow-hidden bg-[#f7f7f7] shadow-2xl md:h-[92vh] md:rounded-2xl"
        initial={{ scale: 0.97, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.97, opacity: 0 }}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#C40D2E]">
              {isEditing ? "Edit watch" : "New watch"}
            </p>
            <h2 className="text-xl font-semibold text-gray-900">
              {formData.title || (isEditing ? "Untitled watch" : "Add a watch to the catalogue")}
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              aria-label="Close">
              <FontAwesomeIcon icon={faX} className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1">
          {/* Form sections */}
          <div className="min-w-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
            {errorMessage && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>
            )}

            <Section id="identity" title="Identity" subtitle="Which watch this is.">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Brand" hint="Narrows the collections; the watch takes its collection's brand.">
                  <select value={selectedBrandId} onChange={handleBrandSelect} className={inputClass}>
                    <option value="">All brands</option>
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </Field>
                <Field label="Collection" required error={err("catalogue")}>
                  <select name="catalogue" value={formData.catalogue} onChange={onInput} className={inputClass}>
                    <option value="">Select a collection</option>
                    {collectionOptions.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{!selectedBrandId && c.brand ? ` (${c.brand})` : ""}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Title" required error={err("title")}>
                  <input name="title" value={formData.title} onChange={onInput} maxLength={200} placeholder="e.g. Seamaster Aqua Terra" className={inputClass} />
                </Field>
                <Field label="Subtitle" required error={err("subTitle")} hint="Size, material and strap in one line.">
                  <input name="subTitle" value={formData.subTitle} onChange={onInput} maxLength={200} placeholder="e.g. 41 mm, steel on steel" className={inputClass} />
                </Field>
                <Field label="Serial number" required error={err("serial_number")}>
                  <input name="serial_number" value={formData.serial_number} onChange={onInput} placeholder="e.g. 220.10.41.21.03.004" className={inputClass} />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Gender" required error={err("gender")}>
                    <select name="gender" value={formData.gender} onChange={onInput} className={inputClass}>
                      <option value="">Select</option>
                      {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Size" required error={err("size")}>
                    <select name="size" value={formData.size} onChange={onInput} className={inputClass}>
                      <option value="">Select</option>
                      {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                </div>
              </div>
            </Section>

            <Section id="pricing" title="Price & stock">
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Price (USD)" required error={err("price")}>
                  <input name="price" type="number" min="0" step="0.01" value={formData.price} onChange={onInput} placeholder="e.g. 7400" className={inputClass} />
                </Field>
                <Field label="Retail price (USD)" error={err("retail_price")} hint="Optional. Shown crossed out when higher.">
                  <input name="retail_price" type="number" min="0" step="0.01" value={formData.retail_price} onChange={onInput} placeholder="e.g. 8200" className={inputClass} />
                </Field>
                <Field label="Stock" required error={err("stock")}>
                  <input name="stock" type="number" min="0" step="1" value={formData.stock} onChange={onInput} placeholder="e.g. 3" className={inputClass} />
                </Field>
                <Field label="Warranty (years)" required error={err("warranty")}>
                  <input name="warranty" type="number" min="0" max="20" value={formData.warranty} onChange={onInput} placeholder="e.g. 5" className={inputClass} />
                </Field>
                <Field label="Release date" required error={err("release_date")}>
                  <input name="release_date" type="date" value={formData.release_date} onChange={onInput} className={inputClass} />
                </Field>
                <Field label="Made in" required error={err("made_in")}>
                  <input name="made_in" list="watch-countries" value={formData.made_in} onChange={onInput} className={inputClass} />
                  <datalist id="watch-countries">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>
                </Field>
              </div>
            </Section>

            <Section id="condition" title="Condition & provenance" subtitle="What luxury buyers check first. All optional.">
              <div className="space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">Condition</p>
                  <div className="flex flex-wrap gap-2">
                    {CONDITIONS.map((c) => (
                      <Chip key={c.value} active={formData.condition === c.value} onClick={() => set("condition", formData.condition === c.value ? "" : c.value)}>
                        {c.label}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">Box & papers</p>
                  <div className="flex flex-wrap gap-2">
                    {BOX_PAPERS.map((b) => (
                      <Chip key={b.value} active={formData.box_papers === b.value} onClick={() => set("box_papers", formData.box_papers === b.value ? "" : b.value)}>
                        {b.label}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Production year" error={err("production_year")}>
                    <input name="production_year" type="number" min="1800" max={new Date().getFullYear() + 1} value={formData.production_year} onChange={onInput} placeholder={`e.g. ${new Date().getFullYear()}`} className={inputClass} />
                  </Field>
                  <Field label="Limited edition" error={err("limited_edition")} hint="Leave empty if not limited.">
                    <input name="limited_edition" value={formData.limited_edition} onChange={onInput} maxLength={50} placeholder="e.g. 0123 / 1000" className={inputClass} />
                  </Field>
                </div>
              </div>
            </Section>

            <Section id="media" title="Photos & video">
              <div className="grid gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Main photo {!isEditing && <span className="text-[#C40D2E]">*</span>}
                  </p>
                  <DropZone accept="image/*" onFiles={handleMainImage} className="relative aspect-square overflow-hidden bg-white">
                    {previewImage ? (
                      <>
                        <img src={previewImage} alt="Main" className="h-full w-full object-contain p-3" />
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-[11px] text-white">Click or drop to replace</span>
                      </>
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-gray-500">
                        <FontAwesomeIcon icon={faCloudArrowUp} className="h-7 w-7 text-[#C40D2E]" />
                        <span className="text-sm font-medium">Drop the main photo</span>
                        <span className="text-[11px]">or click to choose · square PNG/JPG/WebP</span>
                      </div>
                    )}
                  </DropZone>
                  {err("main_img") && <p className="mt-1 text-[11px] font-medium text-[#C40D2E]">{err("main_img")}</p>}
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">Gallery</p>
                    {isEditing && watchToEdit?.watch_images?.length > 0 && (
                      <div className="mb-3">
                        <div className="flex flex-wrap gap-2">
                          {watchToEdit.watch_images.map((src, i) => (
                            <img key={`${src}-${i}`} src={src} alt="" className={`h-16 w-16 rounded-lg bg-white object-contain p-1 ring-1 ring-gray-200 ${previewMoreImages.length ? "opacity-40" : ""}`} />
                          ))}
                        </div>
                        <p className="mt-1 text-[11px] text-amber-700">
                          {previewMoreImages.length ? "These current photos will be replaced by the new ones below." : "Current photos. Adding new photos replaces them."}
                        </p>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {previewMoreImages.map((src, i) => (
                        <div key={i} className="group relative h-20 w-20">
                          <img src={src} alt="" className="h-full w-full rounded-lg bg-white object-contain p-1 ring-1 ring-gray-200" />
                          <button
                            type="button"
                            onClick={() => removeMoreImage(i)}
                            className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-gray-500 shadow ring-1 ring-gray-200 hover:text-[#C40D2E]"
                            aria-label="Remove photo">
                            <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      <DropZone accept="image/*" multiple onFiles={handleMoreImages} className="flex h-20 w-20 flex-col items-center justify-center bg-white text-gray-400">
                        <FontAwesomeIcon icon={faCloudArrowUp} className="h-4 w-4" />
                        <span className="mt-1 text-[10px]">Add</span>
                      </DropZone>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">Video</p>
                    <DropZone accept="video/mp4,video/avi,video/mpeg" onFiles={([f]) => f && set("video", f)} className="flex items-center gap-3 bg-white px-4 py-3">
                      <FontAwesomeIcon icon={faFilm} className="h-5 w-5 text-[#C40D2E]" />
                      {formData.video ? (
                        <span className="min-w-0 flex-1 truncate text-sm text-gray-800">
                          {formData.video.name} <span className="text-gray-400">· {(formData.video.size / 1048576).toFixed(1)} MB</span>
                        </span>
                      ) : (
                        <span className="text-sm text-gray-500">
                          {isEditing && watchToEdit?.watch_videos?.length ? "Has a video · drop a new one to replace it" : "Optional · drop an MP4 or click to choose"}
                        </span>
                      )}
                      {formData.video && (
                        <button type="button" onClick={(e) => { e.stopPropagation(); set("video", null); }} className="text-gray-400 hover:text-[#C40D2E]" aria-label="Remove video">
                          <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </DropZone>
                    {err("video") && <p className="mt-1 text-[11px] font-medium text-[#C40D2E]">{err("video")}</p>}
                  </div>
                </div>
              </div>
            </Section>

            <Section id="look" title="Look">
              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Dial colour <span className="text-[#C40D2E]">*</span>
                  </p>
                  <div className="grid grid-cols-6 gap-3 sm:grid-cols-12">
                    {DIAL_COLORS.map((c) => {
                      const active = formData.dial_color?.toUpperCase() === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => set("dial_color", c.hex)}
                          aria-pressed={active}
                          title={c.name}
                          className="flex flex-col items-center gap-1">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-full border ${active ? "border-white ring-2 ring-[#C40D2E] ring-offset-1" : "border-gray-300"}`}
                            style={{ backgroundColor: c.hex }}>
                            {active && <FontAwesomeIcon icon={faCheck} className={`h-3 w-3 ${["#FFFFFF", "#FDF1E6", "#F2F2F2", "#EDD1A2", "#F9A5B1"].includes(c.hex) ? "text-gray-800" : "text-white"}`} />}
                          </span>
                          <span className={`text-[10px] leading-tight ${active ? "font-semibold text-[#C40D2E]" : "text-gray-500"}`}>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {err("dial_color") && <p className="mt-1 text-[11px] font-medium text-[#C40D2E]">{err("dial_color")}</p>}
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Case materials <span className="text-[#C40D2E]">*</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {caseMaterials.map((m) => (
                      <Chip key={m.id} active={formData.case_materials.includes(Number(m.id))} onClick={() => toggleInList("case_materials", Number(m.id))}>
                        {String(m.material).replace(/TM(?=\s|$)/g, "™")}
                      </Chip>
                    ))}
                  </div>
                  {err("case_materials") && <p className="mt-1 text-[11px] font-medium text-[#C40D2E]">{err("case_materials")}</p>}
                </div>

                <Field label="Main colour" hint="The overall colour tone of the watch (strap / case).">
                  <span className="flex items-center gap-3">
                    <input type="color" name="color" value={formData.color} onChange={onInput} className="h-9 w-14 cursor-pointer rounded border border-gray-300 bg-white p-0.5" />
                    <span className="font-mono text-xs text-gray-500">{formData.color}</span>
                  </span>
                </Field>
              </div>
            </Section>

            <Section id="straps" title="Straps" subtitle="Optional. The straps this watch can be worn with; customers pick one on the watch page.">
              {!strapsLoaded ? (
                <p className="text-sm text-gray-500">Loading this watch's straps…</p>
              ) : (
                <div className="space-y-5">
                  {/* Watch without strap */}
                  <div className="flex flex-wrap items-start gap-4">
                    <DropZone accept="image/*" onFiles={([f]) => setHeadFile(f)} className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden bg-[#f7f7f7]">
                      {headImg.preview || (headImg.existing && !headImg.remove) ? (
                        <img src={headImg.preview ?? headImg.existing} alt="Watch without strap" className="h-full w-full object-contain p-2" />
                      ) : (
                        <span className="flex flex-col items-center text-gray-400">
                          <FontAwesomeIcon icon={faCloudArrowUp} className="h-5 w-5" />
                          <span className="mt-1 text-[10px]">Drop PNG</span>
                        </span>
                      )}
                    </DropZone>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-800">Watch without strap</p>
                      <p className="text-xs text-gray-500">
                        A PNG with a transparent background (prepare it in Photoroom or Photoshop). Shown next to a strap when there is no "on this strap" photo yet.
                      </p>
                      {(headImg.preview || (headImg.existing && !headImg.remove)) && (
                        <button type="button" onClick={() => setHeadImg((h) => ({ ...h, file: null, preview: null, remove: Boolean(h.existing) }))} className="mt-2 text-xs font-medium text-[#C40D2E] hover:underline">
                          Remove image
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Strap picker */}
                  {allStraps.length === 0 ? (
                    <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                      Your strap library is empty. Add straps in <strong>Dashboard → Straps</strong>, then link them here.
                    </p>
                  ) : (
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">Compatible straps ({strapLinks.length})</p>
                        <input value={strapSearch} onChange={(e) => setStrapSearch(e.target.value)} placeholder="Search straps…" className={`${inputClass} max-w-[200px] py-1.5`} />
                      </div>
                      <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-6">
                        {strapResults.map((s) => {
                          const active = linkedIds.has(s.id);
                          return (
                            <button key={s.id} type="button" onClick={() => toggleStrap(s.id)} aria-pressed={active} title={s.description || s.name}
                              className={`relative overflow-hidden rounded-lg border-2 bg-[#f7f7f7] text-left transition-colors ${active ? "border-[#C40D2E]" : "border-transparent hover:border-gray-300"}`}>
                              <img src={s.image} alt="" className="aspect-[3/4] w-full object-contain p-2" loading="lazy" />
                              <span className="block truncate bg-white px-1.5 py-1 text-[10px] font-medium text-gray-700">{s.color_name || s.name}</span>
                              {active && (
                                <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#C40D2E] text-white">
                                  <FontAwesomeIcon icon={faCheck} className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Linked straps: default + "on this strap" photo */}
                  {strapLinks.length > 0 && (
                    <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                      {strapLinks.map((link) => {
                        const s = strapById[link.id];
                        const worn = link.wornPreview ?? (link.removeWorn ? null : link.existingWorn);
                        return (
                          <li key={link.id} className="flex flex-wrap items-center gap-3 p-3">
                            <img src={s?.image} alt="" className="h-14 w-10 shrink-0 object-contain" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-gray-900">{s?.name ?? `Strap #${link.id}`}</p>
                              <p className="truncate text-xs text-gray-500">{s?.description || s?.color_name}</p>
                              <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-xs text-gray-700">
                                <input type="radio" name="default_strap" checked={link.is_default} onChange={() => setDefaultStrap(link.id)} style={{ accentColor: "#C40D2E" }} />
                                Default strap
                              </label>
                            </div>
                            <div className="flex items-center gap-2">
                              <DropZone accept="image/*" onFiles={([f]) => setWornPhoto(link.id, f)} className="flex h-16 w-16 items-center justify-center overflow-hidden bg-[#f7f7f7]">
                                {worn ? (
                                  <img src={worn} alt="On this strap" className="h-full w-full object-contain p-1" />
                                ) : (
                                  <span className="px-1 text-center text-[9px] leading-tight text-gray-400">Photo on this strap</span>
                                )}
                              </DropZone>
                              {worn && (
                                <button type="button" onClick={() => removeWornPhoto(link.id)} className="text-gray-400 hover:text-[#C40D2E]" aria-label="Remove photo on this strap" title="Remove photo">
                                  <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button type="button" onClick={() => toggleStrap(link.id)} className="ml-1 rounded-md px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-[#C40D2E]">
                                Unlink
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </Section>

            <Section id="specs" title="Movement & specs" subtitle="Optional, but collectors look for these.">
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Movement type" error={err("movement_type")}>
                  <select name="movement_type" value={formData.movement_type} onChange={onInput} className={inputClass}>
                    <option value="">Not specified</option>
                    {MOVEMENT_TYPES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </Field>
                <Field label="Calibre" error={err("calibre")}>
                  <input name="calibre" value={formData.calibre} onChange={onInput} maxLength={100} placeholder="e.g. Calibre 8900" className={inputClass} />
                </Field>
                {TECH_FIELDS.map((f) => (
                  <Field key={f.key} label={f.label} error={err(`technicalData.${f.key}`)}>
                    <input value={formData.technicalData[f.key] ?? ""} onChange={(e) => setTech(f.key, e.target.value)} placeholder={f.placeholder} className={inputClass} />
                  </Field>
                ))}
              </div>
            </Section>

            <Section id="features" title="Features">
              <div className="flex flex-wrap gap-2">
                {FEATURES.map((f) => (
                  <Chip key={f.value} active={formData.features.includes(f.value)} onClick={() => toggleInList("features", f.value)}>
                    {f.label}
                  </Chip>
                ))}
              </div>
            </Section>

            <Section id="description" title="Description">
              <Field label="Description" required error={err("description")}>
                <textarea name="description" value={formData.description} onChange={onInput} rows={6} placeholder="Tell the story of this watch…" className={`${inputClass} resize-y`} />
                <span className="mt-1 block text-right text-[11px] text-gray-400">{formData.description.length} characters</span>
              </Field>
            </Section>

            <Section id="homepage" title="Homepage" subtitle="Each section shows at most 10 watches.">
              <div className="space-y-4">
                <Toggle checked={showcase.is_exclusive} onChange={(v) => setShowcase((s) => ({ ...s, is_exclusive: v }))} label="Exclusive Timepieces" hint="Show in the homepage Exclusive section." />
                <Toggle checked={showcase.is_new_arrival} onChange={(v) => setShowcase((s) => ({ ...s, is_new_arrival: v }))} label="New Arrivals" hint="Show in the homepage New Arrivals section." />
              </div>
            </Section>
          </div>

          {/* Sticky preview */}
          <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-gray-200 bg-white p-5 lg:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-400">Catalogue preview</p>
            <div className="mt-3 overflow-hidden rounded-xl ring-1 ring-gray-200">
              <div className="relative aspect-square bg-[#f5f5f5]">
                {previewImage ? (
                  <img src={previewImage} alt="" className="h-full w-full object-contain p-4" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-gray-400">No photo yet</div>
                )}
                {formData.condition && (
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-700 ring-1 ring-gray-200">
                    {conditionLabel(formData.condition)}
                  </span>
                )}
              </div>
              <div className="p-4 text-center">
                {brandName && <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C40D2E]">{brandName}</p>}
                <p className="mt-0.5 text-sm font-semibold uppercase text-gray-700">{formData.title || "Watch title"}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{formData.subTitle || "Subtitle"}</p>
                <p className="mt-2 text-sm text-gray-700">
                  {formData.price !== "" ? formatCurrency(Number(formData.price)) : "$ —"}
                  {Number(formData.retail_price) > Number(formData.price) && (
                    <span className="ml-2 text-xs text-gray-400 line-through">{formatCurrency(Number(formData.retail_price))}</span>
                  )}
                </p>
                {formData.limited_edition && <p className="mt-1 text-[11px] text-gray-500">Limited edition · {formData.limited_edition}</p>}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-400">
                {missing.length ? `Missing (${missing.length})` : "Ready to publish"}
              </p>
              {missing.length ? (
                <ul className="mt-2 space-y-1">
                  {missing.map((m) => (
                    <li key={m} className="flex items-center gap-2 text-xs text-gray-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C40D2E]" />
                      {m}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 flex items-center gap-2 text-xs text-green-700">
                  <FontAwesomeIcon icon={faCheck} className="h-3 w-3" /> All required details are filled in.
                </p>
              )}
            </div>

            <nav className="mt-5 border-t border-gray-100 pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-400">Sections</p>
              <ul className="mt-2 space-y-1">
                {sections.map(([id, label]) => (
                  <li key={id}>
                    <button type="button" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })} className="text-xs text-gray-600 hover:text-[#C40D2E]">
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-6 py-3">
          <p className="text-xs text-gray-500">
            {isEditing
              ? isDraft ? "This watch is a draft (hidden from the site)." : "This watch is published."
              : "Drafts are saved but hidden from the site."}
          </p>
          <div className="flex gap-2">
            {onClose && (
              <button type="button" onClick={onClose} disabled={isSaving} className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50">
                Cancel
              </button>
            )}
            <button
              type="submit"
              onClick={() => { submitStatus.current = "draft"; }}
              disabled={isSaving}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:border-gray-400 disabled:opacity-50">
              {isEditing && !isDraft ? "Move to draft" : "Save as draft"}
            </button>
            <button
              type="submit"
              onClick={() => { submitStatus.current = "published"; }}
              disabled={isSaving}
              className="flex items-center gap-2 rounded-lg bg-[#C40D2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a30e0e] disabled:opacity-60">
              {isSaving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              {isSaving ? "Saving…" : isEditing ? (isDraft ? "Publish" : "Save changes") : "Publish watch"}
            </button>
          </div>
        </div>
      </motion.form>
    </motion.div>
  );
}

export default AddWatch;
