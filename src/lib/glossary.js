const GLOSSARY = {
  "type 2 diabetes mellitus": "Your body does not use insulin well, so sugar stays high in the blood. It is managed with food, activity and tablets.",
  diabetes: "A condition where blood sugar stays higher than normal.",
  hypertension: "High blood pressure. It usually has no symptoms but strains the heart, kidneys and eyes.",
  "diabetic kidney disease": "Long-standing high sugar slowly damages the filters in the kidneys.",
  "peripheral neuropathy": "Nerve damage from long-standing high sugar, often felt as tingling or numbness in the feet.",
  osteoarthritis: "Wear of the smooth cushion inside a joint, which makes movement painful.",
  hypothyroidism: "The thyroid gland makes less hormone than the body needs, which can cause tiredness.",
  asthma: "The breathing tubes become narrow and sensitive, causing cough and wheeze.",
  hba1c: "Your average blood sugar over the last three months. Most people with diabetes aim below 7%.",
  creatinine: "A waste product the kidneys clear. A rising value can mean the kidneys are working less well.",
  egfr: "An estimate of how well the kidneys filter. Higher is better.",
  "ldl cholesterol": "The 'bad' cholesterol. Lower is better, especially after a heart or kidney problem.",
  "hdl cholesterol": "The 'good' cholesterol. Higher is usually better.",
  triglycerides: "A type of fat in the blood that rises with sugar and refined carbohydrates.",
  haemoglobin: "The part of blood that carries oxygen. Low values mean anaemia.",
  wbc: "White cells, which fight infection.",
  platelets: "Cell fragments that help blood clot.",
  potassium: "A salt in the blood that matters for the heart rhythm.",
  urea: "A waste product of protein breakdown, cleared by the kidneys.",
  "fasting glucose": "Blood sugar measured before eating. 70–100 mg/dL is usual.",
  ecg: "A tracing of the heart's electrical activity.",
  "chest x-ray": "A picture of the lungs and heart used to look for infection or fluid.",
  "blood pressure": "The pressure of blood in your arteries. Around 120/80 is usual.",
  systolic: "The higher blood pressure number, when the heart pumps.",
  diastolic: "The lower blood pressure number, when the heart relaxes.",
  allergy: "Your body reacts to a substance it should normally tolerate.",
  penicillin: "A common antibiotic family. A recorded allergy means it should be avoided.",
  prescription: "A doctor's written instruction for medicines.",
  immunisation: "Vaccination that protects against a disease.",
  "measles-rubella": "A combined vaccine against measles and rubella, given in two doses.",
  "dpt booster": "A booster protecting against diphtheria, tetanus and pertussis.",
  "tetanus-diphtheria booster": "A booster needed every ten years for adults.",
  influenza: "The yearly flu vaccine, recommended for older adults and people with chronic illness.",
  pneumococcal: "A vaccine that protects against a common cause of pneumonia.",
  consent: "Your permission for a doctor or hospital to see your records.",
  "break-glass": "Emergency access to a minimal health profile without waiting for consent.",
  fhir: "A standard format for exchanging health records between systems.",
  abha: "India's health account identifier, used to link records across hospitals.",
  "creatinine up": "A rising creatinine value suggests the kidneys need attention.",
  critical: "A value far outside the usual range that needs prompt medical review.",
};

export function explainTerm(name) {
  if (!name) return null;
  const key = name.toLowerCase().trim();
  if (GLOSSARY[key]) return GLOSSARY[key];
  const found = Object.keys(GLOSSARY).find((k) => key.includes(k));
  return found ? GLOSSARY[found] : null;
}

export function explainLab(test) {
  if (!test) return null;
  const base = explainTerm(test.name);
  if (!base) return null;
  if (test.flag === "normal") return `${base} This value is within the usual range.`;
  if (test.flag === "high")
    return `${base} This value is above the usual range. Please discuss it with your doctor.`;
  if (test.flag === "low")
    return `${base} This value is below the usual range. Please discuss it with your doctor.`;
  if (test.flag === "critical")
    return `${base} This value is far outside the usual range and needs prompt medical review.`;
  return base;
}