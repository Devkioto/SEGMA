import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCloudArrowUp, faEdit, faPlus, faSearch, faTrash, faX } from "@fortawesome/free-solid-svg-icons";
import { createStrap, deleteStrap, getStraps, updateStrap } from "../../services/strapApi";
import { STRAP_CLASPS, STRAP_MATERIALS, strapClaspLabel, strapMaterialLabel } from "../../utils/watchLabels";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder-gray-400 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/15";

const EMPTY = { name: "", description: "", reference: "", material: "leather", color_name: "", color_hex: "#1F2A44", clasp: "pin_buckle", image: null };

const errorText = (error) =>
  Object.values(error.response?.data?.errors ?? {}).flat()[0] || error.response?.data?.message || error.message || "Something went wrong.";

/** Add / edit a strap */
function StrapForm({ strap, onClose, onSaved }) {
  const editing = Boolean(strap);
  const [form, setForm] = useState(() =>
    editing
      ? { ...EMPTY, ...strap, description: strap.description ?? "", reference: strap.reference ?? "", color_name: strap.color_name ?? "", color_hex: strap.color_hex ?? "#1F2A44", clasp: strap.clasp ?? "", image: null }
      : EMPTY
  );
  const [preview, setPreview] = useState(strap?.image ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const pickFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    set("image", file);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!editing && !form.image) return setError("Add a photo of the strap.");
    setSaving(true);
    setError("");
    const fd = new FormData();
    ["name", "description", "reference", "material", "color_name", "color_hex", "clasp"].forEach((k) => fd.append(k, form[k] ?? ""));
    if (form.image) fd.append("image", form.image);
    try {
      const res = editing ? await updateStrap(strap.id, fd) : await createStrap(fd);
      onSaved(res.data, editing);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <motion.form onSubmit={submit} noValidate className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.97, opacity: 0 }}>
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">{editing ? "Edit strap" : "New strap"}</h3>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100" aria-label="Close">
            <FontAwesomeIcon icon={faX} className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-[220px_minmax(0,1fr)]">
          {/* Photo */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">Photo {!editing && <span className="text-[#C40D2E]">*</span>}</p>
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
              className={`relative flex aspect-[2/3] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-[#f7f7f7] ${dragging ? "border-[#C40D2E]" : "border-gray-300 hover:border-[#C40D2E]/60"}`}>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
              {preview ? (
                <img src={preview} alt="" className="h-full w-full object-contain p-3" />
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <FontAwesomeIcon icon={faCloudArrowUp} className="h-7 w-7 text-[#C40D2E]" />
                  <p className="mt-2 text-sm font-medium">Drop the strap photo</p>
                  <p className="text-[11px]">PNG with transparent background works best</p>
                </div>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="space-y-4">
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Name <span className="text-[#C40D2E]">*</span></span>
              <input value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={100} placeholder="e.g. Two-piece strap" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Description</span>
              <input value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={255} placeholder="e.g. Dark blue alligator leather strap with pin buckle" className={inputClass} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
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
                  <input value={form.color_name} onChange={(e) => set("color_name", e.target.value)} maxLength={50} placeholder="e.g. Dark blue" className={inputClass} />
                </span>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-600">Reference</span>
                <input value={form.reference} onChange={(e) => set("reference", e.target.value)} maxLength={100} placeholder="e.g. 032CUZ002757" className={inputClass} />
              </label>
            </div>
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
                <img src={s.image} alt={s.name} className="h-full w-full object-contain p-4" loading="lazy" />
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
