// Human-readable labels for watch fields, shared by the admin form and the watch page.

export const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "unworn", label: "Unworn" },
  { value: "pre_owned", label: "Pre-owned" },
  { value: "vintage", label: "Vintage" },
];

export const BOX_PAPERS = [
  { value: "full_set", label: "Full set (box & papers)" },
  { value: "watch_only", label: "Watch only" },
  { value: "box_only", label: "Box only" },
  { value: "papers_only", label: "Papers only" },
];

export const MOVEMENT_TYPES = [
  { value: "automatic", label: "Automatic" },
  { value: "manual", label: "Manual winding" },
  { value: "quartz", label: "Quartz" },
  { value: "spring_drive", label: "Spring Drive" },
];

export const GENDERS = [
  { value: "1", label: "Men" },
  { value: "2", label: "Women" },
  { value: "0", label: "Unisex" },
];

export const SIZES = ["Bold", "Discreet"];

// Stored values are kept as-is (existing watches use them); only the labels are friendly.
export const FEATURES = [
  { value: "Chronometer", label: "Chronometer" },
  { value: "MasterChronometerCertified", label: "Master Chronometer certified" },
  { value: "antiMagnetique", label: "Anti-magnetic" },
  { value: "WaterResistant", label: "Water resistant" },
  { value: "Date", label: "Date" },
  { value: "SmallSeconds", label: "Small seconds" },
  { value: "Chronograph", label: "Chronograph" },
  { value: "Tachymeter", label: "Tachymeter" },
  { value: "Time zone function", label: "Time zone (GMT)" },
  { value: "Power Reserve Indicator", label: "Power reserve indicator" },
  { value: "Tourbillon", label: "Tourbillon" },
  { value: "Screw-inCrown", label: "Screw-in crown" },
  { value: "TransparentCaseback", label: "Transparent caseback" },
  { value: "diamand", label: "Diamonds" },
  { value: "Numbered Edition", label: "Numbered edition" },
  { value: "Very Rare", label: "Very rare" },
];

// Technical data fields (key = database column) in display order
export const TECH_FIELDS = [
  { key: "reference", label: "Reference", placeholder: "e.g. 220.12.41.21.03.001" },
  { key: "case_diameter", label: "Case diameter", placeholder: "e.g. 41 mm" },
  { key: "case_thickness", label: "Case thickness", placeholder: "e.g. 13.2 mm" },
  { key: "water_resistance", label: "Water resistance", placeholder: "e.g. 15 bar (150 m)" },
  { key: "movement", label: "Movement details", placeholder: "e.g. Co-Axial Master Chronometer" },
  { key: "battery_life", label: "Power reserve", placeholder: "e.g. 60 hours" },
  { key: "crystal", label: "Crystal", placeholder: "e.g. Sapphire, anti-reflective" },
  { key: "weight", label: "Weight", placeholder: "e.g. 124 g" },
];

export const DIAL_COLORS = [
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

export const STRAP_MATERIALS = [
  { value: "leather", label: "Leather" },
  { value: "alligator", label: "Alligator leather" },
  { value: "rubber", label: "Rubber" },
  { value: "fabric", label: "Fabric (NATO)" },
  { value: "steel", label: "Steel bracelet" },
  { value: "gold", label: "Gold bracelet" },
  { value: "titanium", label: "Titanium bracelet" },
  { value: "ceramic", label: "Ceramic bracelet" },
  { value: "other", label: "Other" },
];

export const STRAP_CLASPS = [
  { value: "pin_buckle", label: "Pin buckle" },
  { value: "folding_clasp", label: "Folding clasp" },
  { value: "deployant", label: "Deployant buckle" },
  { value: "other", label: "Other" },
];

const lookup = (list, value) => list.find((o) => o.value === value)?.label;
export const strapMaterialLabel = (v) => lookup(STRAP_MATERIALS, v) ?? v;
export const strapClaspLabel = (v) => lookup(STRAP_CLASPS, v) ?? v;

export const conditionLabel = (v) => lookup(CONDITIONS, v) ?? null;
export const boxPapersLabel = (v) => lookup(BOX_PAPERS, v) ?? null;
export const movementLabel = (v) => lookup(MOVEMENT_TYPES, v) ?? null;
export const featureLabel = (v) => lookup(FEATURES, v) ?? v;
export const techLabel = (key) => TECH_FIELDS.find((f) => f.key === key)?.label ?? key.replace(/_/g, " ");
export const dialColorName = (hex) =>
  DIAL_COLORS.find((c) => c.hex.toLowerCase() === String(hex ?? "").toLowerCase())?.name ?? hex;
