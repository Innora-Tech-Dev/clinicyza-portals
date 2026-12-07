/** Catalogue vocabularies — a copy of clinicyza-server/constants/catalogue.js (the API validates). */
export const SERVICE_CATEGORIES = [
  { value: "general", label: "General" },
  { value: "womens", label: "Women's health" },
  { value: "mens", label: "Men's health" },
  { value: "skin", label: "Skin" },
  { value: "mental", label: "Mental health" },
  { value: "children", label: "Children" },
  { value: "travel", label: "Travel" },
  { value: "specialist", label: "Specialist" },
];
export const categoryLabel = (v) => SERVICE_CATEGORIES.find((c) => c.value === v)?.label ?? v;

export const SERVICE_ICONS = ["stetho", "pill", "doc", "venus", "mars", "sun", "smile", "plane", "heart", "baby", "brain", "shield"];
export const SERVICE_MODES = [
  { value: "video", label: "Video" },
  { value: "chat", label: "Chat" },
  { value: "in_person", label: "In person" },
];
export const DURATIONS = [10, 15, 20, 25, 30, 45, 60].map((m) => ({ value: m, label: `${m} minutes` }));
export const BUFFERS = [0, 5, 10, 15].map((m) => ({ value: m, label: m ? `${m} minutes` : "No buffer" }));
export const SPECIALTIES = [
  "General Practitioner", "Dermatology", "Gynaecology", "Paediatrics", "Psychiatry", "Psychology", "Cardiology",
  "Endocrinology", "Urology", "Travel Medicine", "Internal Medicine", "Sexual Health",
].map((s) => ({ value: s, label: s }));

export const PHARMACY_STATUSES = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "onboarding", label: "Onboarding" },
];

export const MEDICATION_FORMS = ["tablet", "capsule", "oral solution", "suspension", "cream", "ointment", "gel", "inhaler", "nasal spray", "eye drops", "injection", "patch", "suppository"].map((v) => ({ value: v, label: v }));
export const ALLERGY_CLASSES = ["penicillins", "cephalosporins", "sulfonamides", "macrolides", "fluoroquinolones", "tetracyclines", "nsaids", "opioids", "ace inhibitors", "statins", "local anaesthetics", "contrast media"].map((v) => ({ value: v, label: v === "nsaids" ? "NSAIDs" : v === "ace inhibitors" ? "ACE inhibitors" : v }));
export const SEVERITIES = [
  { value: "minor", label: "Minor", tone: "neutral" },
  { value: "moderate", label: "Moderate", tone: "warning" },
  { value: "major", label: "Major", tone: "danger" },
  { value: "contraindicated", label: "Contraindicated", tone: "danger" },
];

/** Common EU time zones for country and doctor pickers (any IANA zone is accepted by the API). */
export const TIME_ZONES = [
  "Europe/Rome", "Europe/Madrid", "Europe/Paris", "Europe/Berlin", "Europe/Lisbon", "Europe/Dublin", "Europe/Brussels",
  "Europe/Vienna", "Europe/Amsterdam", "Europe/Luxembourg", "Europe/Zurich", "Europe/Warsaw", "Europe/Prague",
  "Europe/Athens", "Europe/Helsinki", "Europe/Stockholm", "Europe/Copenhagen", "Europe/London", "Atlantic/Canary", "Atlantic/Azores",
].map((z) => ({ value: z, label: z.replace("_", " ") }));

/** Short zone name now ("CET", "WET"…). */
export const zoneAbbr = (timeZone, at = new Date()) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "short" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "";

/** 3500 → "€35.00" */
export const euro = (cents) => (cents == null ? "—" : `€${(cents / 100).toFixed(2)}`);
/** 3500 → "€35" (no decimals when whole) */
export const euroShort = (cents) => (cents == null ? "—" : `€${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`);

/** "🇮🇹"-free flag: two coloured bars are drawn in CSS; this gives the country name. */
export const COUNTRY_NAMES = {
  IT: "Italy", ES: "Spain", FR: "France", DE: "Germany", PT: "Portugal", IE: "Ireland", BE: "Belgium", AT: "Austria", NL: "Netherlands",
  LU: "Luxembourg", CH: "Switzerland", PL: "Poland", CZ: "Czechia", GR: "Greece", FI: "Finland", SE: "Sweden", DK: "Denmark", GB: "United Kingdom", MT: "Malta", HR: "Croatia", SI: "Slovenia", RO: "Romania",
};
export const countryName = (code) => COUNTRY_NAMES[code] ?? code;
export const LANGUAGES = [["IT", "Italian"], ["EN", "English"], ["ES", "Spanish"], ["FR", "French"], ["DE", "German"], ["PT", "Portuguese"], ["NL", "Dutch"], ["PL", "Polish"], ["RO", "Romanian"], ["EL", "Greek"], ["GA", "Irish"]].map(([value, label]) => ({ value, label: `${value} · ${label}` }));
