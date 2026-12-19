const DIAGNOSES = [
  "Type 2 diabetes mellitus",
  "Hypertension",
  "Acute viral illness",
  "Ischaemic heart disease",
  "Asthma",
  "Osteoarthritis",
  "Hypothyroidism",
  "Acute gastroenteritis",
  "Urinary tract infection",
  "Iron deficiency anaemia",
];

const DEPARTMENTS = ["General Medicine", "Cardiology", "Endocrinology", "Paediatrics", "Emergency"];
const AGE_GROUPS = ["0-17", "18-34", "35-49", "50-64", "65+"];

let state = 20260117;
const rnd = () => {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

/** Deterministic anonymised dataset: ~400 encounters per hospital over 18 months. */
export function buildAnalyticsDataset() {
  const records = [];
  for (let h = 0; h < 3; h += 1) {
    for (let i = 0; i < 400; i += 1) {
      const monthsAgo = Math.floor(rnd() * 18);
      const department = pick(DEPARTMENTS);
      const ageGroup = pick(AGE_GROUPS);
      const diagnosis = pick(DIAGNOSES);
      records.push({
        id: `an-${h}-${i}`,
        hospitalIndex: h,
        monthsAgo,
        department,
        ageGroup,
        sex: rnd() > 0.5 ? "female" : "male",
        diagnosis,
        chronic: ["Type 2 diabetes mellitus", "Hypertension", "Ischaemic heart disease", "Hypothyroidism"].includes(diagnosis),
        hba1cAbnormal: rnd() > 0.55,
        bpAbnormal: rnd() > 0.5,
        labFlagAbnormal: rnd() > 0.45,
        repeatTest: rnd() > 0.7,
        sharedAcrossHospitals: rnd() > 0.62,
      });
    }
  }
  return records;
}

export function suppress(value) {
  return value < 5 ? "<5" : value;
}

export function countBy(records, key) {
  return records.reduce((acc, r) => {
    const k = typeof key === "function" ? key(r) : r[key];
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
}

export { DIAGNOSES, DEPARTMENTS, AGE_GROUPS };