import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCloudArrowUp, faEdit, faPlus, faSearch, faTrash, faX } from "@fortawesome/free-solid-svg-icons";
import { createStrap, deleteStrap, getStraps, updateStrap } from "../../services/strapApi";
import { STRAP_CLASPS, STRAP_MATERIALS, strapClaspLabel, strapMaterialLabel } from "../../utils/watchLabels";
import { StrapThumb } from "../StrapVisual";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder-gray-400 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/15";

const EMPTY = { name: "", description: "", reference: "", material: "leather", color_name: "", color_hex: "#1F2A44", clasp: "pin_buckle" };

const PHOTO_FIELDS = [
  { key: "image_upper", label: "Upper piece", hint: "12 o'clock side" },
  { key: "image_lower", label: "Lower piece", hint: "6 o'clock side, with the holes" },
  { key: "image", label: "Strap photo", hint: "Optional when both pieces are given" },
];

const errorText = (error) =>
  Object.values(error.response?.data?.errors ?? {}).flat()[0] || error.response?.data?.message || error.message || "Something went wrong.";

/** Drag-and-drop photo slot */
function PhotoSlot({ label, hint, src, onFile, onRemove }) {
  const ref = useRef(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">{label}</p>
      <p className="mb-1.5 text-[10px] text-gray-400">{hint}</p>
      <div
        role="button"
        tabIndex={0}
        onClick={() => ref.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files?.[0]); }}
        className={`relative flex aspect-[2/3] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-[#f7f7f7] ${dragging ? "border-[#C40D2E]" : "border-gray-300 hover:border-[#C40D2E]/60"}`}>
        <input ref={ref} type="file" accept="image/png,image/webp,image/jpeg" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
        {src ? (
          <img src={src} alt="" className="h-full w-full object-contain p-2" />
        ) : (
          <span className="flex flex-col items-center p-2 text-center text-gray-400">
            <FontAwesomeIcon icon={faCloudArrowUp} className="h-5 w-5 text-[#C40D2E]" />
            <span className="mt-1 text-[10px]">Drop PNG</span>
          </span>
        )}
      </div>
      {src && (
        <button type="button" onClick={onRemove} className="mt-1 text-[11px] font-medium text-[#C40D2E] hover:underline">
          Remove
        </button>
      )}
    </div>
  );
}

/** Add / edit a strap */
function StrapForm({ strap, onClose, onSaved }) {
  const editing = Boolean(strap);
  const [form, setForm] = useState(() =>
    editing
      ? { ...EMPTY, ...strap, description: strap.description ?? "", reference: strap.reference ?? "", color_name: strap.color_name ?? "", color_hex: strap.color_hex ?? "#1F2A44", clasp: strap.clasp ?? "" }
      : EMPTY
  );
  // Photos: { key: { existing, file, preview, remove } }
  const [photos, setPhotos] = useState(() =>
    Object.fromEntries(PHOTO_FIELDS.map(({ key }) => [key, { existing: strap?.[key] ?? null, file: null, preview: null, remove: false }]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const shown = (key) => photos[key].preview ?? (photos[key].remove ? null : photos[key].existing);

  const pickFile = (key, file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onloadend = () => setPhotos((p) => ({ ...p, [key]: { ...p[key], file, preview: reader.result, remove: false } }));
    reader.readAsDataURL(file);
  };
  const removePhoto = (key) => setPhotos((p) => ({ ...p, [key]: { ...p[key], file: null, preview: null, remove: Boolean(p[key].existing) } }));

  const hasUpper = Boolean(shown("image_upper"));
  const hasLower = Boolean(shown("image_lower"));
  const hasImage = Boolean(shown("image"));

  const submit = async (e) => {
    e.preventDefault();
    if (hasUpper !== hasLower) return setError("Add both pieces (upper and lower), or neither.");
    if (!hasImage && !(hasUpper && hasLower)) return setError("Add a strap photo, or both pieces.");
    setSaving(true);
    setError("");
    const fd = new FormData();
    ["name", "description", "reference", "material", "color_name", "color_hex", "clasp"].forEach((k) => fd.append(k, form[k] ?? ""));
    PHOTO_FIELDS.forEach(({ key }) => photos[key].file && fd.append(key, photos[key].file));
    if (photos.image.remove && !photos.image.file) fd.append("remove_image", "1");
    if ((photos.image_upper.remove || photos.image_lower.remove) && !photos.image_upper.file && !photos.image_lower.file) fd.append("remove_pieces", "1");
    try {
      const res = editing ? await updateStrap(strap.id, fd) : await createStrap(fd);
      onSaved(res.data, editing);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const previewStrap = { image: shown("image"), image_upper: shown("image_upper"), image_lower: shown("image_lower") };

  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <motion.form onSubmit={submit} noValidate className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.97, opacity: 0 }}>
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">{editing ? "Edit strap" : "New strap"}</h3>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100" aria-label="Close">
            <FontAwesomeIcon icon={faX} className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          {/* Photos */}
          <div>
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-[repeat(3,minmax(0,140px))_minmax(0,1fr)]">
              {PHOTO_FIELDS.map((f) => (
                <PhotoSlot key={f.key} label={f.label} hint={f.hint} src={shown(f.key)} onFile={(file) => pickFile(f.key, file)} onRemove={() => removePhoto(f.key)} />
              ))}
              <div className="col-span-3 rounded-xl bg-gray-50 p-3 text-xs leading-relaxed text-gray-600 sm:col-span-1">
                <p className="font-semibold text-gray-800">For automatic watch + strap</p>
                <p className="mt-1">
                  Upload the two pieces as <strong>transparent PNGs on the same canvas</strong> as the watches' "without strap" image
                  (e.g. 600×900, strap centred, same scale). The site then assembles any watch on this strap.
                </p>
                <p className="mt-2 font-semibold text-gray-800">Preview</p>
                <div className="mt-1 h-28 rounded-lg bg-white">
                  {(previewStrap.image_upper && previewStrap.image_lower) || previewStrap.image ? (
                    <StrapThumb strap={previewStrap} className="h-full w-full p-2" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-[11px] text-gray-400">No photo yet</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Name <span className="text-[#C40D2E]">*</span></span>
              <input value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={100} placeholder="e.g. Two-piece strap" className={inputClass} />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Description</span>
              <input value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={255} placeholder="e.g. White alligator leather strap with pin buckle" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Material <span className="text-[#C40D2E]">*</span></span>
              <select value={form.material} onChange={(e) => set("material", e.target.value)} className={inputClass}>
                {STRAP_MATERIALS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Clasp</span>
              <select value={form.clasp} onChange={(e) => set("clasp", e.target.value)} className={inputClass}>
                <option value="">Not specified</option>
                {STRAP_CLASPS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Colour</span>
              <span className="flex items-center gap-2">
                <input type="color" value={form.color_hex} onChange={(e) => set("color_hex", e.target.value)} className="h-9 w-12 shrink-0 cursor-pointer rounded border border-gray-300 p-0.5" aria-label="Colour swatch" />
                <input value={form.color_name} onChange={(e) => set("color_name", e.target.value)} maxLength={50} placeholder="e.g. White" className={inputClass} />
              </span>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Reference</span>
              <input value={form.reference} onChange={(e) => set("reference", e.target.value)} maxLength={100} placeholder="e.g. 032CUZ002757" className={inputClass} />
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 bg-gray-50 px-6 py-3">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
          <button type="submit" disabled={saving || !form.name.trim()} className="flex items-center gap-2 rounded-lg bg-[#C40D2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a30e0e] disabled:opacity-50">
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            {editing ? "Save strap" : "Add strap"}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

function StrapManagement() {
  const [straps, setStraps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // strap or "new"
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    getStraps()
      .then((res) => setStraps(Array.isArray(res.data) ? res.data : []))
      .catch((err) => setMessage({ type: "error", text: errorText(err) }))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return straps;
    return straps.filter((s) => [s.name, s.description, s.reference, s.color_name, strapMaterialLabel(s.material)].some((v) => v?.toLowerCase().includes(q)));
  }, [straps, search]);

  const handleSaved = (strap, wasEditing) => {
    setStraps((list) => (wasEditing ? list.map((s) => (s.id === strap.id ? strap : s)) : [...list, strap]).sort((a, b) => a.name.localeCompare(b.name)));
    setMessage({ type: "success", text: wasEditing ? `"${strap.name}" saved.` : `"${strap.name}" added. You can now link it to watches in the watch form.` });
    setEditing(null);
  };

  const handleDelete = async (strap) => {
    if (!window.confirm(`Delete the strap "${strap.name}"?`)) return;
    try {
      await deleteStrap(strap.id);
      setStraps((list) => list.filter((s) => s.id !== strap.id));
      setMessage({ type: "success", text: `"${strap.name}" deleted.` });
    } catch (err) {
      setMessage({ type: "error", text: errorText(err) });
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Straps</h2>
          <p className="mt-1 text-sm text-gray-500">Add each strap or bracelet once, then link it to the watches it fits from the watch form.</p>
        </div>
        <button type="button" onClick={() => setEditing("new")} className="flex items-center gap-2 rounded-lg bg-[#C40D2E] px-5 py-2 font-medium text-white hover:bg-[#a30e0e]">
          <FontAwesomeIcon icon={faPlus} /> Add strap
        </button>
      </div>

      {message.text && (
        <p role={message.type === "error" ? "alert" : "status"} className={`rounded-lg p-3 text-sm ${message.type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
          {message.text}
        </p>
      )}

      <div className="relative max-w-sm">
        <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search straps…" className={`${inputClass} pl-9`} />
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#C40D2E]" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm">
          <p className="font-medium text-gray-700">{straps.length ? "No straps match your search." : "No straps yet."}</p>
          {!straps.length && <p className="mt-1 text-sm text-gray-500">Add your first strap to offer strap choices on watch pages.</p>}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((s) => (
            <article key={s.id} className="group overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5">
              <div className="relative aspect-[3/4] bg-[#f7f7f7]">
                <StrapThumb strap={s} className="h-full w-full p-4" />
                {s.image_upper && s.image_lower && (
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-gray-600 ring-1 ring-gray-200" title="Can be assembled with watches automatically">
                    2 pieces
                  </span>
                )}
                <div className="absolute right-2 top-2 flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button type="button" onClick={() => setEditing(s)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-600 shadow hover:text-[#C40D2E]" aria-label={`Edit ${s.name}`}>
                    <FontAwesomeIcon icon={faEdit} className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => handleDelete(s)} disabled={s.watches_count > 0} title={s.watches_count > 0 ? "Linked to watches: unlink it first" : "Delete"} className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-600 shadow hover:text-[#C40D2E] disabled:opacity-40" aria-label={`Delete ${s.name}`}>
                    <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-1 p-3">
                <p className="truncate text-sm font-semibold text-gray-900" title={s.name}>{s.name}</p>
                <p className="flex items-center gap-1.5 truncate text-xs text-gray-500">
                  {s.color_hex && <span className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10" style={{ backgroundColor: s.color_hex }} />}
                  {[s.color_name, strapMaterialLabel(s.material)].filter(Boolean).join(" · ")}
                </p>
                <p className="truncate text-[11px] text-gray-400">{[s.clasp && strapClaspLabel(s.clasp), s.reference].filter(Boolean).join(" · ") || " "}</p>
                <p className="text-[11px] font-medium text-gray-500">{s.watches_count ? `On ${s.watches_count} watch${s.watches_count === 1 ? "" : "es"}` : "Not linked yet"}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      <AnimatePresence>
        {editing && <StrapForm strap={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={handleSaved} />}
      </AnimatePresence>
    </section>
  );
}

export default StrapManagement;
