// Single source of truth for the Meditrail brand.
export const BRAND = {
  name: "MEDITRAIL",
  displayName: "Meditrail",
  tagline: "Your Health Journey, Connected.",
  description:
    "Meditrail is a unified digital healthcare ecosystem that connects patients, doctors and hospitals through secure, accessible and organised medical records.",
  disclaimer: "Prototype with fictional data. Not for clinical use.",
  // Official Meditrail logo (uploaded artwork, used exactly as supplied).
  logoUrl:
    "https://media.base44.com/images/public/6b23f83711779faf822bdbe9/1468962f8f75d328ecd84a46cc1b7b82_Gemini_Generated_Image_7ede9a17cd65c8e0.png",
  palette: {
    teal: "#10534F",
    orange: "#F9A51A",
    aqua: "#43C5C2",
    ink: "#080808",
    white: "#FFFFFF",
    critical: "#C2362B",
  },
};

export const HOSPITAL_COLORS = ["teal", "orange", "aqua"];

const HOSPITAL_CLASSES = {
  teal: {
    chip: "bg-teal-100 text-teal-900 border-teal-100",
    dot: "bg-teal",
    bar: "#10534F",
    ring: "ring-teal/20",
  },
  orange: {
    chip: "bg-orange-100 text-ink border-orange-100",
    dot: "bg-orange",
    bar: "#F9A51A",
    ring: "ring-orange/20",
  },
  aqua: {
    chip: "bg-aqua-100 text-teal-900 border-aqua-100",
    dot: "bg-aqua",
    bar: "#43C5C2",
    ring: "ring-aqua/20",
  },
};

/** Colour family for a hospital, stable by index. */
export function hospitalColor(hospitals, hospitalId) {
  const idx = (hospitals || []).findIndex((h) => h.id === hospitalId);
  const key = HOSPITAL_COLORS[(idx < 0 ? 0 : idx) % HOSPITAL_COLORS.length];
  return { key, ...HOSPITAL_CLASSES[key] };
}