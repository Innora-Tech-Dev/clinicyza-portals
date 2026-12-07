/**
 * Clinical documents (M8) — labels and options shared by the builders, list pages and previews.
 * Mirrors clinicyza-server/lib/domain/documents.js (the server re-validates everything on save and send).
 */
export const DOC_TYPES = {
  prescription: { label: "Prescription", plural: "Prescriptions", path: "/doctor/prescriptions", icon: "pill", newLabel: "New prescription", blurb: "Every prescription you have issued, with delivery status to patient and pharmacy." },
  certificate: { label: "Medical certificate", plural: "Medical certificates", path: "/doctor/certificates", icon: "doc", newLabel: "New certificate", blurb: "Fitness, travel and sport certificates issued to your patients." },
  sick_note: { label: "Medical leave", plural: "Medical leave", path: "/doctor/medical-leave", icon: "bed", newLabel: "New sick note", blurb: "Sick notes with employer-safe wording. The diagnosis is hidden from employers by default." },
  referral: { label: "Referral letter", plural: "Referral letters", path: "/doctor/referrals", icon: "arrow", newLabel: "New referral", blurb: "Letters to specialists and hospitals, with current medications pulled in automatically." },
  lab_order: { label: "Lab order", plural: "Lab orders", path: "/doctor/lab-orders", icon: "flask", newLabel: "New lab order", blurb: "Blood and urine test orders. Add the results to the patient's medical records." },
  radiology_order: { label: "Radiology order", plural: "Radiology orders", path: "/doctor/radiology-orders", icon: "scan", newLabel: "New radiology order", blurb: "Imaging requests with contrast and pregnancy checks recorded on each order." },
  summary: { label: "Consultation summary", plural: "Consultation summaries", path: null, icon: "doc" },
};
export const BUILDER_ORDER = ["prescription", "certificate", "sick_note", "referral", "lab_order", "radiology_order"];
/** Pill labels in the workspace (Doctor p.11). */
export const PILL_LABEL = { prescription: "Prescription", certificate: "Medical certificate", sick_note: "Medical leave", referral: "Referral letter", lab_order: "Lab order", radiology_order: "Radiology order" };

export const DOC_STATUS = {
  draft: { label: "Draft", tone: "neutral", icon: "pencil" },
  sent: { label: "Sent", tone: "info", icon: "send" },
  viewed: { label: "Viewed by patient", tone: "violet", icon: "eye" },
  void: { label: "Void", tone: "danger", icon: "circleX" },
};

export const CERTIFICATE_PURPOSES = [
  { value: "fitness_travel", label: "Fitness to travel" },
  { value: "fitness_fly", label: "Fitness to fly" },
  { value: "travel_insurance", label: "Travel insurance" },
  { value: "fitness_work", label: "Fitness to work" },
  { value: "return_to_work", label: "Return to work" },
  { value: "driving", label: "Driving" },
  { value: "sport", label: "Sport participation" },
  { value: "gym", label: "Gym attendance" },
  { value: "school", label: "School or university" },
  { value: "other", label: "Other" },
];

export const REFERRAL_SPECIALTIES = [
  "Allergology", "Cardiology", "Dermatology", "Endocrinology", "ENT", "Gastroenterology", "Gynaecology", "Nephrology",
  "Neurology", "Obstetrics", "Ophthalmology", "Orthopaedics", "Paediatrics", "Physiotherapy", "Psychiatry", "Psychology",
  "Pulmonology", "Rheumatology", "Urology", "Other",
];
export const REFERRAL_KINDS = [
  { value: "specialist", label: "Specialist" },
  { value: "hospital", label: "Hospital" },
  { value: "allied", label: "Allied health" },
];
export const URGENCY = [
  { value: "routine", label: "Routine" },
  { value: "soon", label: "Soon" },
  { value: "urgent", label: "Urgent" },
];

export const LAB_PANELS = [
  { group: "Haematology", tests: [["fbc", "Full blood count"], ["esr", "ESR"], ["inr", "INR"], ["ferritin", "Ferritin"]] },
  { group: "Biochemistry", tests: [["ue", "U&E / eGFR"], ["lipids", "Lipid profile"], ["hba1c", "HbA1c"], ["lft", "Liver function"], ["crp", "CRP"], ["uric", "Uric acid"]] },
  { group: "Endocrine", tests: [["tsh", "TSH"], ["vitd", "Vitamin D"], ["b12", "Vitamin B12 & folate"]] },
  { group: "Urine", tests: [["urinalysis", "Urinalysis"], ["culture", "Urine culture"]] },
];
export const LAB_TEST_LABEL = Object.fromEntries(LAB_PANELS.flatMap((p) => p.tests));

export const MODALITIES = [
  { value: "xray", label: "X-ray" },
  { value: "us", label: "US" },
  { value: "ct", label: "CT" },
  { value: "mri", label: "MRI" },
];
export const MODALITY_LABEL = { xray: "X-ray", us: "Ultrasound", ct: "CT", mri: "MRI" };
export const BODY_REGIONS = [
  "Head / brain", "Sinuses", "Neck", "Chest", "Abdomen", "Abdomen — renal tract", "Pelvis", "Cervical spine", "Thoracic spine",
  "Lumbar spine", "Shoulder", "Elbow", "Wrist / hand", "Hip", "Knee", "Ankle / foot", "Breast", "Thyroid", "Obstetric", "Other",
];

export const ROUTES = ["Oral", "Topical", "Inhaled", "Nasal", "Eye drops", "Ear drops", "Sublingual", "Rectal", "Vaginal", "Subcutaneous", "Intramuscular"];
export const FREQUENCIES = ["1× daily", "2× daily", "3× daily", "4× daily", "Every 8 hours", "At night", "In the morning", "As needed", "Once"];

export function radiologyChecks({ modality, contrast }, gender) {
  const contrastNeeded = Boolean(contrast) && ["ct", "mri"].includes(modality);
  return [
    { key: "contrast", label: modality === "us" ? "Contrast: not required for ultrasound" : contrastNeeded ? "Contrast: allergy and kidney function checked" : "Contrast: not used" },
    { key: "pregnancy", label: gender === "female" ? (["xray", "ct"].includes(modality) ? "Pregnancy: excluded or test arranged" : "Pregnancy: asked, no radiation for this modality") : `Pregnancy: not applicable${gender === "male" ? " (male patient)" : ""}` },
    { key: "egfr", label: "eGFR within 3 months (needed for contrast CT/MRI)", required: contrastNeeded },
  ];
}

const dayLabel = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "…");

/** Same wording the PDF uses (employer-safe hides the diagnosis). */
export function sickNoteWording({ patientName, gender, assessedOn, from, to, adjustments = {}, employerSafe = true, diagnosis }) {
  const title = gender === "male" ? "Mr" : gender === "female" ? "Ms" : "";
  const who = [title, patientName].filter(Boolean).join(" ");
  const pronoun = gender === "male" ? "he" : gender === "female" ? "she" : "they";
  const verb = pronoun === "they" ? "are" : "is";
  const condition = employerSafe || !diagnosis ? "a medical condition" : diagnosis;
  const range = from && to && from !== to ? `from ${dayLabel(from)} to ${dayLabel(to)}` : `on ${dayLabel(from)}`;
  const adj = [adjustments.reducedHours && "reduced hours", adjustments.alteredDuties && (adjustments.alteredDutiesText ? `altered duties (${adjustments.alteredDutiesText})` : "altered duties"), adjustments.workplaceAdaptations && "workplace adaptations"].filter(Boolean);
  const may = adj.length ? `, and may be fit for work with ${adj.length > 1 ? `${adj.slice(0, -1).join(", ")} and ${adj.at(-1)}` : adj[0]}` : "";
  return `${who} was assessed on ${dayLabel(assessedOn)}. Due to ${condition} ${pronoun} ${verb} not fit for work ${range}${may}.`;
}

export const diagnosisLabel = (d) => (d?.code ? `${d.code} · ${d.title}` : (d?.title ?? ""));
export const isoDay = (date) => (date ? new Date(date).toISOString().slice(0, 10) : "");
export const todayIso = () => new Date().toISOString().slice(0, 10);

/** Empty data for a new document of a type. */
export function emptyData(type, ctx = {}) {
  switch (type) {
    case "prescription":
      return { items: [], instructions: "", pharmacistNote: "", pharmacy: ctx.pharmacy ?? null, patientWeightKg: null, patientIdNumber: "", patientAddress: "" };
    case "certificate":
      return { purpose: "fitness_travel", verdict: "fit", conditionSummary: "", activity: "", from: todayIso(), to: null, remarks: "" };
    case "sick_note":
      return { from: todayIso(), to: todayIso(), adjustments: { reducedHours: false, alteredDuties: false, alteredDutiesText: "", workplaceAdaptations: false }, employerSafe: true };
    case "referral":
      return { specialty: "", recipient: "", kind: "specialist", urgency: "routine", reason: "", history: "", medications: ctx.medications ?? [], body: "" };
    case "lab_order":
      return { tests: [], clinicalInfo: "", fasting: false, fastingHours: null, lab: "" };
    case "radiology_order":
      return { modality: "xray", region: "", clinicalQuestion: "", contrast: false, checks: [] };
    default:
      return {};
  }
}

export const newKey = () => Math.random().toString(36).slice(2, 10);
