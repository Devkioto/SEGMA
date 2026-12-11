import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import ProfileLayout from "./ProfileLayout";
import Loading from "../Loading";
import { createListing, getMyListings, updateListingPrice, withdrawListing } from "../../services/listingApi";
import { getCategories } from "../../services/CategorieApi";
import { getCaseMaterials } from "../../services/CaseMaterialsApi";
import { BOX_PAPERS, CONDITIONS, GENDERS, MOVEMENT_TYPES, conditionLabel } from "../../utils/watchLabels";
import { formatCurrency } from "../../utils/cartUtils";
import { showToast } from "../../utils/toast";
import { pauseSmoothScroll } from "../../utils/smoothScroll";

/* My watches: members with a verified identity sell their own watches
   through SEGMA. Each listing is reviewed by our team before it goes on sale. */

const EASE = [0.22, 1, 0.36, 1];
const MAX_PHOTOS = 8;

const STATUS = {
  pending: { label: "In review", tone: "bg-amber-50 text-amber-700 ring-amber-200" },
  approved: { label: "On sale", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  rejected: { label: "Needs changes", tone: "bg-[#C40D2E]/5 text-[#C40D2E] ring-[#C40D2E]/20" },
  sold: { label: "Sold", tone: "bg-neutral-900 text-white ring-neutral-900" },
  withdrawn: { label: "Withdrawn", tone: "bg-neutral-100 text-neutral-500 ring-neutral-200" },
};

const inputClass =
  "w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5";

const firstErrors = (error) =>
  Object.fromEntries(Object.entries(error?.response?.data?.errors || {}).map(([k, v]) => [k.split(".")[0], v?.[0]]));

const percentOff = (price, percent) => Math.round(Number(price || 0) * (1 - percent / 100) * 100) / 100;

/* ---------------- Small pieces ---------------- */

function Field({ label, required, hint, error, children, className = "" }) {
  return (
    <div className={className}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
        {label} {required && <span className="text-[#C40D2E]">*</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs text-[#C40D2E]">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-xs text-neutral-400">{hint}</span>
      )}
    </div>
  );
}

function Chips({ options, value, onChange, multiple = false }) {
  const isOn = (v) => (multiple ? value.includes(v) : value === v);
  const toggle = (v) => {
    if (!multiple) return onChange(value === v ? "" : v);
    onChange(isOn(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => toggle(o.value)}
          className={`cursor-pointer rounded-full px-4 py-2 text-sm transition ${
            isOn(o.value) ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Overlay({ onClose, children, labelledBy }) {
  // Latest close handler, so the page lock below runs once per opening
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const release = pauseSmoothScroll();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      release?.();
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[300] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && closeRef.current()}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
    >
      {children}
    </motion.div>,
    document.body
  );
}

function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel, busy }) {
  return (
    <Overlay onClose={onCancel} labelledBy="confirm-title">
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="w-full max-w-md rounded-t-3xl bg-white p-7 sm:rounded-3xl"
      >
        <h3 id="confirm-title" className="text-xl font-light text-neutral-900">{title}</h3>
        <p className="mt-2 text-sm text-neutral-500">{message}</p>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="cursor-pointer rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500 hover:text-neutral-900">
            Keep it
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="cursor-pointer rounded-full bg-[#C40D2E] px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#a50b27] disabled:opacity-50"
          >
            {busy ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </motion.div>
    </Overlay>
  );
}

/* ---------------- Locked: identity not verified ---------------- */

function SellSteps({ commission }) {
  const steps = [
    ["01", "Verify your identity", "A one-time check that keeps buyers and sellers safe."],
    ["02", "List your watch", "Photos, condition, box and papers, and your price."],
    ["03", "We review it", "Our team checks every listing before it goes on sale."],
    ["04", "Get paid", `When it sells, you receive the price minus SEGMA's ${commission}% commission.`],
  ];
  return (
    <ol className="grid gap-px overflow-hidden rounded-3xl bg-neutral-200 ring-1 ring-black/5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map(([n, title, text]) => (
        <li key={n} className="bg-white p-6">
          <span className="text-xs tabular-nums text-[#C40D2E]">{n}</span>
          <p className="mt-3 text-base font-medium text-neutral-900">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-neutral-500">{text}</p>
        </li>
      ))}
    </ol>
  );
}

function LockedState({ identityStatus, commission }) {
  const pending = identityStatus === "pending";
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-neutral-950 p-8 text-white md:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#C40D2E]/25 blur-[90px]" />
        <p className="relative text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">Sell with SEGMA</p>
        <h2 className="relative mt-3 max-w-xl text-3xl font-light leading-tight tracking-tight md:text-4xl">
          Your watch deserves the right next owner.
        </h2>
        <p className="relative mt-4 max-w-xl text-sm leading-relaxed text-white/65 md:text-base">
          {pending
            ? "We are checking your identity documents. As soon as they are approved, you can list your watches here."
            : "Only members with a verified identity can sell on SEGMA. It takes a few minutes and protects everyone."}
        </p>
        {!pending && (
          <Link
            to="/verification"
            className="relative mt-8 inline-block rounded-full bg-white px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-900 transition hover:bg-neutral-200"
          >
            Verify my identity
          </Link>
        )}
        {pending && (
          <span className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" /> Check in progress
          </span>
        )}
      </div>
      <SellSteps commission={commission} />
    </motion.div>
  );
}

/* ---------------- One listing ---------------- */

function ListingCard({ listing, index, commission, onChanged }) {
  const status = STATUS[listing.listing_status] || STATUS.pending;
  const editable = ["pending", "approved", "rejected"].includes(listing.listing_status);
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState(String(listing.price));
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const savePrice = async () => {
    setBusy(true);
    try {
      const res = await updateListingPrice(listing.id, price);
      onChanged(res.data.listing);
      setEditing(false);
      showToast({ icon: "✓", title: "Price updated", message: listing.title });
    } catch (error) {
      showToast({ icon: "⚠️", title: "Could not change the price", message: error.response?.data?.errors?.price?.[0] || error.response?.data?.message });
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    setBusy(true);
    try {
      const res = await withdrawListing(listing.id);
      onChanged(res.data.listing);
      setConfirm(false);
      showToast({ icon: "⌚", title: "Listing withdrawn", message: listing.title });
    } catch (error) {
      showToast({ icon: "⚠️", title: "Could not withdraw it", message: error.response?.data?.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 8) * 0.05, ease: EASE }}
      className="flex flex-col gap-5 rounded-3xl bg-white p-5 ring-1 ring-black/5 sm:flex-row sm:items-center md:p-6"
    >
      <Link to={`/details/${listing.id}`} className="h-28 w-28 shrink-0 self-start rounded-2xl bg-[#f5f5f5] p-3">
        {listing.main_img && <img src={listing.main_img} alt="" className="h-full w-full object-contain" />}
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] ring-1 ${status.tone}`}>{status.label}</span>
          {listing.condition && <span className="text-xs text-neutral-400">{conditionLabel(listing.condition)}</span>}
        </div>
        {listing.brand && <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#C40D2E]">{listing.brand}</p>}
        <p className="mt-1 truncate text-lg font-light text-neutral-900">{listing.title}</p>

        {editing ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-neutral-400">$</span>
              <input type="number" min="100" step="1" value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputClass} w-40 pl-8`} autoFocus />
            </div>
            <button type="button" onClick={savePrice} disabled={busy} className="cursor-pointer rounded-full bg-neutral-900 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white disabled:opacity-50">Save</button>
            <button type="button" onClick={() => { setEditing(false); setPrice(String(listing.price)); }} className="cursor-pointer px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500 hover:text-neutral-900">Cancel</button>
            <span className="w-full text-xs text-neutral-400">You receive {formatCurrency(percentOff(price, commission))}</span>
          </div>
        ) : (
          <p className="mt-2 text-sm text-neutral-500">
            <span className="text-base text-neutral-900">{formatCurrency(listing.price)}</span>
            {listing.listing_status === "sold" ? (
              <>
                {" · "}
                {listing.payout_status === "paid"
                  ? <span className="text-emerald-700">You were paid {formatCurrency(listing.payout_amount)}</span>
                  : <span>We owe you {formatCurrency(listing.payout_amount)}. Our team will contact you about shipping.</span>}
              </>
            ) : (
              <> · you receive {formatCurrency(listing.payout_amount)}</>
            )}
          </p>
        )}

        {listing.listing_status === "rejected" && listing.listing_note && (
          <p className="mt-3 rounded-xl bg-[#C40D2E]/5 px-4 py-3 text-sm text-[#8f0a22]">
            <span className="font-semibold">What to change: </span>{listing.listing_note}
          </p>
        )}
      </div>

      {editable && !editing && (
        <div className="flex shrink-0 gap-2 sm:flex-col">
          <button type="button" onClick={() => setEditing(true)} className="cursor-pointer rounded-full border border-neutral-200 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-900">
            Change price
          </button>
          <button type="button" onClick={() => setConfirm(true)} className="cursor-pointer rounded-full px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400 transition hover:text-[#C40D2E]">
            Withdraw
          </button>
        </div>
      )}

      <AnimatePresence>
        {confirm && (
          <ConfirmDialog
            title="Withdraw this watch?"
            message={`"${listing.title}" will be taken off sale. To sell it again later, list it as a new watch.`}
            confirmLabel="Withdraw"
            busy={busy}
            onConfirm={withdraw}
            onCancel={() => setConfirm(false)}
          />
        )}
      </AnimatePresence>
    </motion.article>
  );
}

/* ---------------- New listing form ---------------- */

const EMPTY = {
  title: "",
  collection_id: "",
  reference: "",
  serial_number: "",
  production_year: "",
  case_diameter: "",
  dial_color: "",
  color: "#1a1a1a",
  gender: "1",
  case_materials: [],
  condition: "",
  box_papers: "",
  movement_type: "",
  price: "",
  retail_price: "",
  description: "",
};

function PhotoPicker({ photos, setPhotos, error }) {
  const inputRef = useRef(null);
  const add = (files) => {
    const list = [...files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 8 * 1024 * 1024);
    if (list.length < files.length) showToast({ icon: "⚠️", title: "Some photos were skipped", message: "Use JPG, PNG or WebP under 8 MB." });
    setPhotos((p) => [...p, ...list.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, MAX_PHOTOS));
  };
  const remove = (i) =>
    setPhotos((p) => {
      URL.revokeObjectURL(p[i].url);
      return p.filter((_, j) => j !== i);
    });
  const makeMain = (i) => setPhotos((p) => [p[i], ...p.filter((_, j) => j !== i)]);

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {photos.map((p, i) => (
          <div key={p.url} className={`group relative aspect-square overflow-hidden rounded-2xl bg-[#f5f5f5] ${i === 0 ? "ring-2 ring-neutral-900" : ""}`}>
            <img src={p.url} alt="" className="h-full w-full object-cover" />
            {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-neutral-900 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-white">Main</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              {i !== 0 ? (
                <button type="button" onClick={() => makeMain(i)} className="cursor-pointer rounded-full bg-white/90 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-neutral-900">Main</button>
              ) : <span />}
              <button type="button" onClick={() => remove(i)} className="cursor-pointer rounded-full bg-white/90 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-[#C40D2E]">Remove</button>
            </div>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-neutral-200 text-neutral-400 transition hover:border-neutral-900 hover:text-neutral-900"
          >
            <span className="text-2xl font-light">+</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em]">Add photos</span>
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { add(e.target.files || []); e.target.value = ""; }} />
      <p className={`mt-2 text-xs ${error ? "text-[#C40D2E]" : "text-neutral-400"}`}>
        {error || `Up to ${MAX_PHOTOS} photos. The first one is the main photo: the watch alone, on a plain background, looks best.`}
      </p>
    </div>
  );
}

function ListingForm({ commission, onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [photos, setPhotos] = useState([]);
  const [collections, setCollections] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  useEffect(() => {
    getCategories().then((r) => setCollections(Array.isArray(r.data) ? r.data : r.data?.data || [])).catch(() => {});
    getCaseMaterials().then((r) => setMaterials(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    return () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
  }, []);

  // Collections grouped by brand
  const grouped = useMemo(() => {
    const map = new Map();
    collections.forEach((c) => {
      const brand = c.brand || "Other";
      if (!map.has(brand)) map.set(brand, []);
      map.get(brand).push(c);
    });
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [collections]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e?.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    if (!photos.length) {
      setErrors({ main_img: "Add at least one photo of your watch." });
      return;
    }
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (k === "case_materials") v.forEach((id) => data.append("case_materials[]", id));
      else if (v !== "" && v != null) data.append(k, v);
    });
    data.append("main_img", photos[0].file);
    photos.slice(1).forEach((p) => data.append("photos[]", p.file));

    setSaving(true);
    try {
      const res = await createListing(data);
      onCreated(res.data.listing);
      showToast({ icon: "⌚", title: "Watch sent for review", message: res.data.message });
    } catch (error) {
      const found = firstErrors(error);
      setErrors(found);
      showToast({
        icon: "⚠️",
        title: "Please check your listing",
        message: Object.values(found)[0] || error.response?.data?.message || "Something went wrong.",
      });
    } finally {
      setSaving(false);
    }
  };

  const receive = percentOff(form.price, commission);
  const maxYear = new Date().getFullYear();

  return (
    <Overlay onClose={onClose} labelledBy="listing-title">
      <motion.form
        onSubmit={submit}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-[#f5f5f5] sm:max-h-[90vh] sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-4 bg-white px-6 py-5 md:px-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C40D2E]">Sell with SEGMA</p>
            <h2 id="listing-title" className="mt-1 text-2xl font-light tracking-tight text-neutral-900">List a watch</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-neutral-100 text-xl text-neutral-500 transition hover:bg-neutral-200 hover:text-neutral-900">×</button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 md:p-6" data-lenis-prevent>
          <section className="rounded-2xl bg-white p-5 md:p-6">
            <h3 className="mb-4 text-sm font-medium text-neutral-900">Photos</h3>
            <PhotoPicker photos={photos} setPhotos={setPhotos} error={errors.main_img || errors.photos} />
          </section>

          <section className="grid gap-5 rounded-2xl bg-white p-5 md:grid-cols-2 md:p-6">
            <h3 className="text-sm font-medium text-neutral-900 md:col-span-2">The watch</h3>
            <Field label="Brand and collection" required error={errors.collection_id}>
              <select className={`${inputClass} cursor-pointer`} value={form.collection_id} onChange={set("collection_id")} required>
                <option value="">Choose…</option>
                {grouped.map(([brand, list]) => (
                  <optgroup key={brand} label={brand}>
                    {list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </Field>
            <Field label="Model name" required error={errors.title}>
              <input className={inputClass} value={form.title} onChange={set("title")} placeholder="e.g. Speedmaster Moonwatch" required maxLength={120} />
            </Field>
            <Field label="Reference" error={errors.reference} hint="Printed on the papers or the caseback">
              <input className={inputClass} value={form.reference} onChange={set("reference")} placeholder="e.g. 310.30.42.50.01.001" maxLength={100} />
            </Field>
            <Field label="Serial number" required error={errors.serial_number} hint="Only our team sees it, to check the watch">
              <input className={inputClass} value={form.serial_number} onChange={set("serial_number")} required maxLength={100} />
            </Field>
            <Field label="Year" error={errors.production_year}>
              <input type="number" className={inputClass} value={form.production_year} onChange={set("production_year")} min="1800" max={maxYear} placeholder={String(maxYear - 3)} />
            </Field>
            <Field label="Case size (mm)" error={errors.case_diameter}>
              <input className={inputClass} value={form.case_diameter} onChange={set("case_diameter")} placeholder="42" maxLength={20} />
            </Field>
            <Field label="Dial colour" required error={errors.dial_color}>
              <input className={inputClass} value={form.dial_color} onChange={set("dial_color")} placeholder="e.g. Black" required maxLength={50} />
            </Field>
            <Field label="Main colour of the watch" error={errors.color} hint="Used for the colour accents on its page">
              <div className="flex items-center gap-3">
                <input type="color" value={form.color} onChange={set("color")} className="h-12 w-16 cursor-pointer rounded-xl border border-neutral-200 bg-white p-1" />
                <span className="text-sm uppercase text-neutral-500">{form.color}</span>
              </div>
            </Field>
            <Field label="For" required error={errors.gender} className="md:col-span-2">
              <Chips options={GENDERS} value={form.gender} onChange={set("gender")} />
            </Field>
            {materials.length > 0 && (
              <Field label="Materials" error={errors.case_materials} className="md:col-span-2">
                <Chips multiple options={materials.map((m) => ({ value: m.id, label: m.material.replace(/TM(?=\s|$)/g, "™") }))} value={form.case_materials} onChange={set("case_materials")} />
              </Field>
            )}
          </section>

          <section className="grid gap-5 rounded-2xl bg-white p-5 md:p-6">
            <h3 className="text-sm font-medium text-neutral-900">Condition</h3>
            <Field label="Condition" required error={errors.condition}>
              <Chips options={CONDITIONS} value={form.condition} onChange={set("condition")} />
            </Field>
            <Field label="Box and papers" required error={errors.box_papers}>
              <Chips options={BOX_PAPERS} value={form.box_papers} onChange={set("box_papers")} />
            </Field>
            <Field label="Movement" error={errors.movement_type}>
              <Chips options={MOVEMENT_TYPES} value={form.movement_type} onChange={set("movement_type")} />
            </Field>
            <Field label="Description" required error={errors.description} hint="History, service, wear, what comes with it. At least 40 characters.">
              <textarea className={`${inputClass} min-h-32 resize-y`} value={form.description} onChange={set("description")} required minLength={40} maxLength={5000} />
            </Field>
          </section>

          <section className="grid gap-5 rounded-2xl bg-white p-5 md:grid-cols-2 md:p-6">
            <h3 className="text-sm font-medium text-neutral-900 md:col-span-2">Price</h3>
            <Field label="Your price (USD)" required error={errors.price}>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-neutral-400">$</span>
                <input type="number" className={`${inputClass} pl-8`} value={form.price} onChange={set("price")} min="100" step="1" required />
              </div>
            </Field>
            <Field label="Original retail price" error={errors.retail_price} hint="Optional">
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-neutral-400">$</span>
                <input type="number" className={`${inputClass} pl-8`} value={form.retail_price} onChange={set("retail_price")} min="0" step="1" />
              </div>
            </Field>
            <div className="rounded-2xl bg-neutral-950 p-5 text-white md:col-span-2">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm text-white/60">You receive when it sells</span>
                <span className="text-2xl font-light tabular-nums">{formatCurrency(receive)}</span>
              </div>
              <p className="mt-2 text-xs text-white/45">
                Buyers pay SEGMA. After the sale we keep a {commission}% commission and send you the rest.
              </p>
            </div>
          </section>
        </div>

        <footer className="flex flex-col-reverse gap-3 border-t border-neutral-200 bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <p className="text-xs text-neutral-400">Our team reviews every watch before it goes on sale.</p>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-full bg-[#C40D2E] px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#a50b27] disabled:opacity-50"
          >
            {saving ? "Sending…" : "Send for review"}
          </button>
        </footer>
      </motion.form>
    </Overlay>
  );
}

/* ---------------- Page ---------------- */

function Profilewatches() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(() => {
    getMyListings()
      .then((r) => setData(r.data))
      .catch(() => setError(true));
  }, []);

  useEffect(load, [load]);

  const commission = data?.commission_percent ?? 10;
  const listings = data?.listings ?? [];

  const replace = (updated) =>
    setData((d) => ({ ...d, listings: d.listings.map((l) => (l.id === updated.id ? updated : l)) }));

  return (
    <ProfileLayout>
      <div className="min-h-full bg-[#f5f5f5] px-4 py-6 md:px-10 md:py-10">
        <div className="mx-auto max-w-5xl">
          <motion.header
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mb-8 flex flex-wrap items-end justify-between gap-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C40D2E]">Sell with SEGMA</p>
              <h1 className="mt-2 text-3xl font-light tracking-tight text-neutral-900 md:text-4xl">My watches</h1>
            </div>
            {data?.can_sell && (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="cursor-pointer rounded-full bg-[#C40D2E] px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#a50b27]"
              >
                + List a watch
              </button>
            )}
          </motion.header>

          {error ? (
            <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-black/5">
              <p className="font-medium text-neutral-700">Could not load your watches.</p>
              <button type="button" onClick={() => { setError(false); load(); }} className="mt-3 cursor-pointer text-sm text-[#C40D2E] underline">Try again</button>
            </div>
          ) : !data ? (
            <Loading />
          ) : !data.can_sell && listings.length === 0 ? (
            <LockedState identityStatus={data.identity_status} commission={commission} />
          ) : listings.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="space-y-6">
              <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-black/5">
                <span className="text-4xl">⌚</span>
                <h2 className="mt-5 text-2xl font-light tracking-tight text-neutral-900">You are ready to sell</h2>
                <p className="mt-2 max-w-sm text-sm text-neutral-500">List your first watch. Our team reviews it, then it appears in the catalogue for every SEGMA member.</p>
                <button type="button" onClick={() => setFormOpen(true)} className="mt-8 cursor-pointer rounded-full bg-[#C40D2E] px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#a50b27]">
                  List a watch
                </button>
              </div>
              <SellSteps commission={commission} />
            </motion.div>
          ) : (
            <div className="space-y-4">
              {listings.map((l, i) => (
                <ListingCard key={l.id} listing={l} index={i} commission={commission} onChanged={replace} />
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {formOpen && (
          <ListingForm
            commission={commission}
            onClose={() => setFormOpen(false)}
            onCreated={(listing) => {
              setFormOpen(false);
              setData((d) => ({ ...d, listings: [listing, ...(d?.listings ?? [])] }));
            }}
          />
        )}
      </AnimatePresence>
    </ProfileLayout>
  );
}

export default Profilewatches;
