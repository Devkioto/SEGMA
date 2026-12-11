import { useEffect, useMemo, useState } from "react";
import Watch from "../components/Watch";
import { motion, AnimatePresence } from "framer-motion";
import { useWatch } from "../hooks/useWatch";
import { formatCurrency } from "../utils/cartUtils";
import { getCaseMaterials } from "../services/CaseMaterialsApi";
import { getCategories } from "../services/CategorieApi";
import { getBrands } from "../services/BrandApi";
import ChatBox from "../components/ChatBox";
import Header from "../components/Header";
import PageMeta from "../components/PageMeta";
import { useSearchParams } from "react-router-dom";
import "./Catalogue.css";
import { CONDITIONS } from "../utils/watchLabels";

const GENDERS = [
  { value: "1", label: "Men" },
  { value: "2", label: "Women" },
  { value: "0", label: "Unisex" },
];

const SIZES = ["Bold", "Discreet"];

const DIAL_COLORS = {
  "#FFFFFF": "White",
  "#FDF1E6": "Cream",
  "#F2F2F2": "Light Grey",
  "#666666": "Dark Grey",
  "#000000": "Black",
  "#2C5FA0": "Blue",
  "#5D4037": "Brown",
  "#EDD1A2": "Beige",
  "#6A4570": "Purple",
  "#F9A5B1": "Pink",
  "#C60034": "Red",
  "#16730F": "Green",
};

const SORTS = [
  { value: "", label: "Featured" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name A–Z" },
];

const EMPTY_FILTERS = {
  seller: "", // "segma" | "members"
  brand: "",
  catalogue: "",
  minPrice: null,
  maxPrice: null,
  condition: "",
  gender: "",
  size: "",
  material: "",
  dial: "",
};

/** Who sells the watch: SEGMA, or a verified member */
const SELLERS = [
  { value: "segma", label: "SEGMA" },
  { value: "members", label: "Private sellers" },
];
const sellerOf = (watch) => (watch.seller?.type === "member" ? "members" : "segma");

/** "SednaTM Gold" → "Sedna™ Gold" */
const prettyMaterial = (name = "") => name.replace(/TM(?=\s|$)/g, "™");

/** Round up to a "nice" slider ceiling: 42,500 → 50,000; 3,000,000 → 3,000,000 */
const niceCeil = (value) => {
  if (!value || value <= 0) return 10000;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
};

/** Does a watch pass every active filter, optionally ignoring one of them (for option counts)? */
function passes(watch, filters, searchTerm, skip) {
  const price = parseFloat(watch.price) || 0;
  if (searchTerm && ![watch.title, watch.brand].some((v) => typeof v === "string" && v.toLowerCase().includes(searchTerm))) return false;
  if (skip !== "seller" && filters.seller && sellerOf(watch) !== filters.seller) return false;
  if (skip !== "brand" && filters.brand && watch.brand?.toLowerCase() !== filters.brand.toLowerCase()) return false;
  if (skip !== "catalogue" && filters.catalogue && !watch.categories?.some((c) => String(c.id) === String(filters.catalogue))) return false;
  if (skip !== "price" && filters.minPrice !== null && price < filters.minPrice) return false;
  if (skip !== "price" && filters.maxPrice !== null && price > filters.maxPrice) return false;
  if (skip !== "condition" && filters.condition && watch.condition !== filters.condition) return false;
  if (skip !== "gender" && filters.gender !== "" && String(watch.gender) !== filters.gender) return false;
  if (skip !== "size" && filters.size && watch.size?.toLowerCase() !== filters.size.toLowerCase()) return false;
  if (skip !== "material" && filters.material && !watch.case_materials?.some((m) => String(m.id) === String(filters.material))) return false;
  if (skip !== "dial" && filters.dial && watch.dial_color?.toLowerCase() !== filters.dial.toLowerCase()) return false;
  return true;
}

/** Collapsible filter section */
function Section({ title, activeCount = 0, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen || activeCount > 0);
  return (
    <div className="border-b border-gray-200 py-4 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left">
        <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-800">
          {title}
          {activeCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C40D2E] px-1 text-[10px] tracking-normal text-white">
              {activeCount}
            </span>
          )}
        </span>
        <svg className={`h-4 w-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden">
            <div className="pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Selectable option row with a count; greyed out when it would give no results */
function OptionRow({ label, count, active, onClick }) {
  const disabled = !active && count === 0;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors ${
        active
          ? "bg-[#C40D2E]/10 font-semibold text-[#C40D2E]"
          : disabled
            ? "cursor-not-allowed text-gray-300"
            : "text-gray-700 hover:bg-white hover:text-[#C40D2E]"
      }`}>
      <span className="flex items-center gap-2 truncate">
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
            active ? "border-[#C40D2E] bg-[#C40D2E]" : disabled ? "border-gray-200" : "border-gray-300 bg-white"
          }`}>
          {active && (
            <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </span>
        <span className="truncate">{label}</span>
      </span>
      <span className={`ml-2 text-xs ${active ? "text-[#C40D2E]" : "text-gray-400"}`}>{count}</span>
    </button>
  );
}

function Catalogue() {
  const { watches, allWatchesFetched, hasFetched } = useWatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = (searchParams.get("search") ?? "").trim().toLowerCase();
  const brandParam = searchParams.get("brand") ?? "";
  const sellerParam = ["segma", "members"].includes(searchParams.get("seller")) ? searchParams.get("seller") : "";

  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, brand: brandParam, seller: sellerParam });
  const [sortBy, setSortBy] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false); // mobile only
  const [materials, setMaterials] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);

  useEffect(() => {
    allWatchesFetched();
    Promise.all([
      getCaseMaterials().catch(() => ({ data: [] })),
      getCategories().catch(() => ({ data: [] })),
      getBrands().catch(() => ({ data: [] })),
    ]).then(([resMaterials, resCategories, resBrands]) => {
      setMaterials(Array.isArray(resMaterials.data) ? resMaterials.data : []);
      setCategories(Array.isArray(resCategories.data) ? resCategories.data : []);
      setBrands(Array.isArray(resBrands.data) ? resBrands.data : []);
      setIsLoadingFilters(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the Brand filter in sync with ?brand= (side menu / search links)
  useEffect(() => {
    setFilters((prev) => (prev.brand === brandParam ? prev : { ...prev, brand: brandParam, catalogue: "" }));
  }, [brandParam]);

  // ...and the "Sold by" filter with ?seller= (menu link to members' watches)
  useEffect(() => {
    setFilters((prev) => (prev.seller === sellerParam ? prev : { ...prev, seller: sellerParam }));
  }, [sellerParam]);

  const all = watches.all;
  const priceCeiling = useMemo(() => niceCeil(Math.max(0, ...all.map((w) => parseFloat(w.price) || 0))), [all]);

  // Results
  const results = useMemo(() => {
    const list = all.filter((w) => passes(w, filters, searchTerm));
    const price = (w) => parseFloat(w.price) || 0;
    const sorters = {
      price_asc: (a, b) => price(a) - price(b),
      price_desc: (a, b) => price(b) - price(a),
      newest: (a, b) => new Date(b.release_date || 0) - new Date(a.release_date || 0),
      name: (a, b) => (a.title ?? "").localeCompare(b.title ?? ""),
    };
    return sorters[sortBy] ? [...list].sort(sorters[sortBy]) : list;
  }, [all, filters, searchTerm, sortBy]);

  // Option counts: how many watches each option would give, with the other filters applied
  const countWhere = (skip, predicate) => all.filter((w) => passes(w, filters, searchTerm, skip) && predicate(w)).length;

  const brandOptions = brands.map((b) => ({
    ...b,
    count: countWhere("brand", (w) => w.brand?.toLowerCase() === b.name.toLowerCase()),
  }));
  const selectedBrand = brands.find((b) => b.name === filters.brand);
  const collectionOptions = (selectedBrand ? categories.filter((c) => c.brand_id === selectedBrand.id) : categories).map((c) => ({
    ...c,
    count: countWhere("catalogue", (w) => w.categories?.some((wc) => wc.id === c.id)),
  }));
  const sellerOptions = SELLERS.map((s) => ({ ...s, count: countWhere("seller", (w) => sellerOf(w) === s.value) }));
  const hasMemberWatches = all.some((w) => sellerOf(w) === "members");
  const conditionOptions = CONDITIONS.map((c) => ({ ...c, count: countWhere("condition", (w) => w.condition === c.value) }));
  const hasConditions = all.some((w) => w.condition);
  const genderOptions = GENDERS.map((g) => ({ ...g, count: countWhere("gender", (w) => String(w.gender) === g.value) }));
  const sizeOptions = SIZES.map((s) => ({ value: s, count: countWhere("size", (w) => w.size?.toLowerCase() === s.toLowerCase()) }));
  const materialOptions = materials
    .map((m) => ({ ...m, count: countWhere("material", (w) => w.case_materials?.some((wm) => wm.id === m.id)) }))
    .filter((m) => m.count > 0 || String(m.id) === String(filters.material));
  const dialOptions = [...new Set(all.map((w) => w.dial_color?.toUpperCase()).filter(Boolean))]
    .map((hex) => ({ hex, name: DIAL_COLORS[hex] ?? hex, count: countWhere("dial", (w) => w.dial_color?.toUpperCase() === hex) }));

  const toggle = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: prev[key] === value ? "" : value }));

  const handleBrand = (name) =>
    setFilters((prev) => {
      const brand = prev.brand === name ? "" : name;
      const brandObj = brands.find((b) => b.name === brand);
      const keepCollection =
        !brand || categories.some((c) => String(c.id) === String(prev.catalogue) && c.brand_id === brandObj?.id);
      return { ...prev, brand, catalogue: keepCollection ? prev.catalogue : "" };
    });

  const setPrice = (min, max) => setFilters((prev) => ({ ...prev, minPrice: min, maxPrice: max }));

  // Active filter chips
  const chips = [];
  if (searchTerm) chips.push({ key: "search", label: `“${searchParams.get("search")}”` });
  if (filters.seller) chips.push({ key: "seller", label: filters.seller === "members" ? "Private sellers" : "Sold by SEGMA" });
  if (filters.brand) chips.push({ key: "brand", label: filters.brand });
  if (filters.catalogue) chips.push({ key: "catalogue", label: categories.find((c) => String(c.id) === String(filters.catalogue))?.name ?? "Collection" });
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    chips.push({
      key: "price",
      label:
        filters.minPrice !== null && filters.maxPrice !== null
          ? `${formatCurrency(filters.minPrice)} – ${formatCurrency(filters.maxPrice)}`
          : filters.minPrice !== null
            ? `From ${formatCurrency(filters.minPrice)}`
            : `Up to ${formatCurrency(filters.maxPrice)}`,
    });
  }
  if (filters.condition) chips.push({ key: "condition", label: CONDITIONS.find((c) => c.value === filters.condition)?.label });
  if (filters.gender !== "") chips.push({ key: "gender", label: GENDERS.find((g) => g.value === filters.gender)?.label });
  if (filters.size) chips.push({ key: "size", label: filters.size });
  if (filters.material) chips.push({ key: "material", label: prettyMaterial(materials.find((m) => String(m.id) === String(filters.material))?.material) });
  if (filters.dial) chips.push({ key: "dial", label: `${DIAL_COLORS[filters.dial.toUpperCase()] ?? "Dial"} dial` });

  const removeChip = (key) => {
    if (key === "search" || key === "brand" || key === "seller") {
      const next = new URLSearchParams(searchParams);
      next.delete(key);
      setSearchParams(next, { replace: true });
    }
    if (key === "search") return;
    if (key === "price") return setPrice(null, null);
    setFilters((prev) => ({ ...prev, [key]: "", ...(key === "brand" ? { catalogue: "" } : {}) }));
  };

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    if (searchParams.get("search") || searchParams.get("brand") || searchParams.get("seller")) setSearchParams({}, { replace: true });
  };

  const activeCount = chips.length;
  const PRICE_PRESETS = [
    { label: "Under $10k", min: null, max: 10000 },
    { label: "$10k – $25k", min: 10000, max: 25000 },
    { label: "$25k +", min: 25000, max: null },
  ];

  return (
    <>
      <PageMeta
        title="Watch Catalogue"
        description="Browse our full catalogue of luxury watches. Filter by brand, price, material, and more."
      />
      <Header />
      <div className="flex flex-col bg-[#f5f5f5] pt-12 lg:flex-row lg:items-start">
        {/* Filters sidebar */}
        <aside
          // Lenis smooths the page; this lets the filter column scroll on its own
          data-lenis-prevent
          className="luxury-scroll z-10 w-full px-4 pt-4 lg:sticky lg:top-14 lg:max-h-[calc(100vh-3.5rem)] lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-gray-200 lg:px-8 lg:pt-8">
          <div className="flex items-center justify-between">
            {/* Mobile: show/hide the filters */}
            <button
              type="button"
              className="flex items-center gap-2 py-2 text-lg font-bold lg:hidden"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="catalogue__filters">
              Filters
              {activeCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C40D2E] px-1.5 text-[11px] text-white">
                  {activeCount}
                </span>
              )}
              <svg className={`h-4 w-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <h2 className="hidden text-[13px] font-semibold uppercase tracking-[0.25em] text-gray-900 lg:block">Filters</h2>
            <div className="flex items-center gap-3">
              {isLoadingFilters && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#C40D2E] border-t-transparent" />
              )}
              {activeCount > 0 && (
                <button type="button" onClick={clearAll} className="text-xs font-medium text-[#C40D2E] hover:underline">
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div id="catalogue__filters" className={`${filtersOpen ? "block" : "hidden"} lg:block pb-6`}>
            {/* Sold by: SEGMA or verified members */}
            {(hasMemberWatches || filters.seller) && (
              <Section title="Sold by" activeCount={filters.seller ? 1 : 0} defaultOpen>
                <div className="space-y-0.5">
                  {sellerOptions.map((s) => (
                    <OptionRow
                      key={s.value}
                      label={s.label}
                      count={s.count}
                      active={filters.seller === s.value}
                      onClick={() => toggle("seller", s.value)}
                    />
                  ))}
                </div>
              </Section>
            )}

            {/* Brand */}
            {brandOptions.length > 0 && (
              <Section title="Brand" activeCount={filters.brand ? 1 : 0}>
                <div className="space-y-0.5">
                  {brandOptions.map((b) => (
                    <OptionRow key={b.id} label={b.name} count={b.count} active={filters.brand === b.name} onClick={() => handleBrand(b.name)} />
                  ))}
                </div>
              </Section>
            )}

            {/* Collection */}
            <Section title={filters.brand ? `${filters.brand} collections` : "Collection"} activeCount={filters.catalogue ? 1 : 0}>
              {collectionOptions.length === 0 ? (
                <p className="px-2 text-xs text-gray-500">No collections for this brand yet.</p>
              ) : (
                <div className="space-y-0.5">
                  {collectionOptions.map((c) => (
                    <OptionRow
                      key={c.id}
                      label={c.name}
                      count={c.count}
                      active={String(filters.catalogue) === String(c.id)}
                      onClick={() => toggle("catalogue", String(c.id))}
                    />
                  ))}
                </div>
              )}
            </Section>

            {/* Price */}
            <Section title="Price" activeCount={filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0}>
              <div className="flex flex-wrap gap-2">
                {PRICE_PRESETS.map((p) => {
                  const active = filters.minPrice === p.min && filters.maxPrice === p.max;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => (active ? setPrice(null, null) : setPrice(p.min, p.max))}
                      aria-pressed={active}
                      className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                        active ? "border-[#C40D2E] bg-[#C40D2E] text-white" : "border-gray-300 bg-white text-gray-700 hover:border-[#C40D2E]"
                      }`}>
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { key: "minPrice", label: "Min", placeholder: "0" },
                  { key: "maxPrice", label: "Max", placeholder: "Any" },
                ].map((field) => (
                  <label key={field.key} className="block">
                    <span className="mb-1 block text-[11px] uppercase tracking-wider text-gray-400">{field.label}</span>
                    <span className="flex items-center rounded-md border border-gray-300 bg-white px-2 focus-within:border-[#C40D2E]">
                      <span className="text-sm text-gray-400">$</span>
                      <input
                        type="number"
                        min="0"
                        step="500"
                        inputMode="numeric"
                        placeholder={field.placeholder}
                        value={filters[field.key] ?? ""}
                        onChange={(e) => {
                          const v = e.target.value === "" ? null : Math.max(0, Number(e.target.value));
                          setFilters((prev) => ({ ...prev, [field.key]: v }));
                        }}
                        className="w-full bg-transparent px-1 py-1.5 text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                    </span>
                  </label>
                ))}
              </div>
              <input
                type="range"
                min="0"
                max={priceCeiling}
                step={Math.max(100, Math.round(priceCeiling / 100))}
                value={filters.maxPrice ?? priceCeiling}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setFilters((prev) => ({ ...prev, maxPrice: v >= priceCeiling ? null : v }));
                }}
                aria-label="Maximum price"
                className="mt-3 w-full"
                style={{ accentColor: "#C40D2E" }}
              />
              <div className="flex justify-between text-[11px] text-gray-400">
                <span>{formatCurrency(0)}</span>
                <span>{formatCurrency(priceCeiling)}</span>
              </div>
            </Section>

            {/* Condition (only once some watches have one) */}
            {hasConditions && (
              <Section title="Condition" activeCount={filters.condition ? 1 : 0}>
                <div className="space-y-0.5">
                  {conditionOptions.map((c) => (
                    <OptionRow
                      key={c.value}
                      label={c.label}
                      count={c.count}
                      active={filters.condition === c.value}
                      onClick={() => toggle("condition", c.value)}
                    />
                  ))}
                </div>
              </Section>
            )}

            {/* Gender */}
            <Section title="Gender" activeCount={filters.gender !== "" ? 1 : 0}>
              <div className="grid grid-cols-3 gap-2">
                {genderOptions.map((g) => {
                  const active = filters.gender === g.value;
                  const disabled = !active && g.count === 0;
                  return (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => toggle("gender", g.value)}
                      disabled={disabled}
                      aria-pressed={active}
                      className={`rounded-md border px-2 py-2 text-sm transition-colors ${
                        active
                          ? "border-[#C40D2E] bg-[#C40D2E] text-white"
                          : disabled
                            ? "cursor-not-allowed border-gray-200 text-gray-300"
                            : "border-gray-300 bg-white text-gray-700 hover:border-[#C40D2E]"
                      }`}>
                      {g.label}
                      <span className={`ml-1 text-[11px] ${active ? "text-white/80" : "text-gray-400"}`}>{g.count}</span>
                    </button>
                  );
                })}
              </div>
            </Section>

            {/* Size */}
            <Section title="Size" activeCount={filters.size ? 1 : 0} defaultOpen={false}>
              <div className="grid grid-cols-2 gap-2">
                {sizeOptions.map((s) => {
                  const active = filters.size === s.value;
                  const disabled = !active && s.count === 0;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => toggle("size", s.value)}
                      disabled={disabled}
                      aria-pressed={active}
                      className={`rounded-md border px-2 py-2 text-sm transition-colors ${
                        active
                          ? "border-[#C40D2E] bg-[#C40D2E] text-white"
                          : disabled
                            ? "cursor-not-allowed border-gray-200 text-gray-300"
                            : "border-gray-300 bg-white text-gray-700 hover:border-[#C40D2E]"
                      }`}>
                      {s.value}
                      <span className={`ml-1 text-[11px] ${active ? "text-white/80" : "text-gray-400"}`}>{s.count}</span>
                    </button>
                  );
                })}
              </div>
            </Section>

            {/* Case material */}
            {materialOptions.length > 0 && (
              <Section title="Case material" activeCount={filters.material ? 1 : 0} defaultOpen={false}>
                <div className="space-y-0.5">
                  {materialOptions.map((m) => (
                    <OptionRow
                      key={m.id}
                      label={prettyMaterial(m.material)}
                      count={m.count}
                      active={String(filters.material) === String(m.id)}
                      onClick={() => toggle("material", String(m.id))}
                    />
                  ))}
                </div>
              </Section>
            )}

            {/* Dial colour */}
            {dialOptions.length > 0 && (
              <Section title="Dial colour" activeCount={filters.dial ? 1 : 0} defaultOpen={false}>
                <div className="grid grid-cols-4 gap-3">
                  {dialOptions.map((d) => {
                    const active = filters.dial?.toUpperCase() === d.hex;
                    const disabled = !active && d.count === 0;
                    return (
                      <button
                        key={d.hex}
                        type="button"
                        onClick={() => toggle("dial", d.hex)}
                        disabled={disabled}
                        aria-pressed={active}
                        title={`${d.name} (${d.count})`}
                        className={`flex flex-col items-center gap-1 ${disabled ? "cursor-not-allowed opacity-30" : ""}`}>
                        <span
                          className={`relative flex h-8 w-8 items-center justify-center rounded-full border transition-shadow ${
                            active ? "border-white ring-2 ring-[#C40D2E] ring-offset-1" : "border-gray-300 hover:ring-2 hover:ring-gray-300"
                          }`}
                          style={{ backgroundColor: d.hex }}>
                          {active && (
                            <svg
                              className={`h-4 w-4 ${["#FFFFFF", "#FDF1E6", "#F2F2F2", "#EDD1A2", "#F9A5B1"].includes(d.hex) ? "text-gray-800" : "text-white"}`}
                              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </span>
                        <span className={`text-[10px] leading-tight text-center ${active ? "font-semibold text-[#C40D2E]" : "text-gray-500"}`}>
                          {d.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Section>
            )}
          </div>
        </aside>

        {/* Results */}
        <div id="catalogue__list" className="w-full min-w-0 bg-[#f5f5f5]">
          {/* Toolbar: count, active filters, sort */}
          <div className="flex flex-col gap-3 px-4 pt-4 lg:px-10 lg:pt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600">
                {hasFetched ? (
                  <>
                    <span className="font-semibold text-gray-900">{results.length}</span>{" "}
                    {results.length === 1 ? "watch" : "watches"}
                    {results.length !== all.length && <span className="text-gray-400"> of {all.length}</span>}
                  </>
                ) : (
                  "Loading watches…"
                )}
              </p>
              <label className="flex items-center gap-2 text-sm text-gray-500">
                Sort
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 focus:border-[#C40D2E] focus:outline-none">
                  {SORTS.map((s) => (
                    <option key={s.value || "featured"} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {chips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => removeChip(chip.key)}
                    className="group flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3 py-1 text-xs text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E]"
                    aria-label={`Remove filter ${chip.label}`}>
                    {chip.label}
                    <span className="text-gray-400 group-hover:text-[#C40D2E]">✕</span>
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="text-xs font-medium text-gray-500 underline hover:text-[#C40D2E]">
                  Clear all
                </button>
              </div>
            )}
          </div>

          <AnimatePresence className="w-full">
            {!hasFetched ? (
              <Watch WatchList={[]} />
            ) : results.length === 0 ? (
              <motion.div
                className="flex flex-col items-center justify-center px-4 py-24 text-center"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}>
                <svg className="mb-4 h-16 w-16 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="mb-1 text-lg font-semibold text-gray-600">No watches match your filters</p>
                <p className="text-sm text-gray-400">Try removing a filter or clearing them all.</p>
                {activeCount > 0 && (
                  <button type="button" onClick={clearAll} className="mt-4 rounded-md bg-[#C40D2E] px-4 py-2 text-sm font-semibold text-white">
                    Clear all filters
                  </button>
                )}
              </motion.div>
            ) : (
              <Watch WatchList={results} revealImagesSequentially />
            )}
          </AnimatePresence>
        </div>
      </div>
      <ChatBox />
    </>
  );
}

export default Catalogue;
