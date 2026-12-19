export const DRUGS = [
  { name: "Paracetamol", strength: "500 mg", form: "tablet", className: "analgesic" },
  { name: "Paracetamol", strength: "650 mg", form: "tablet", className: "analgesic" },
  { name: "Ibuprofen", strength: "400 mg", form: "tablet", className: "nsaid" },
  { name: "Diclofenac", strength: "50 mg", form: "tablet", className: "nsaid" },
  { name: "Aspirin", strength: "75 mg", form: "tablet", className: "antiplatelet" },
  { name: "Amoxicillin", strength: "500 mg", form: "capsule", className: "penicillin" },
  { name: "Amoxicillin-clavulanate", strength: "625 mg", form: "tablet", className: "penicillin" },
  { name: "Ampicillin", strength: "500 mg", form: "capsule", className: "penicillin" },
  { name: "Penicillin V", strength: "500 mg", form: "tablet", className: "penicillin" },
  { name: "Azithromycin", strength: "500 mg", form: "tablet", className: "macrolide" },
  { name: "Cefixime", strength: "200 mg", form: "tablet", className: "cephalosporin" },
  { name: "Ceftriaxone", strength: "1 g", form: "injection", className: "cephalosporin" },
  { name: "Doxycycline", strength: "100 mg", form: "capsule", className: "tetracycline" },
  { name: "Metronidazole", strength: "400 mg", form: "tablet", className: "nitroimidazole" },
  { name: "Levofloxacin", strength: "500 mg", form: "tablet", className: "fluoroquinolone" },
  { name: "Metformin", strength: "500 mg", form: "tablet", className: "biguanide" },
  { name: "Metformin SR", strength: "1000 mg", form: "tablet", className: "biguanide" },
  { name: "Glimepiride", strength: "1 mg", form: "tablet", className: "sulfonylurea" },
  { name: "Glimepiride", strength: "2 mg", form: "tablet", className: "sulfonylurea" },
  { name: "Sitagliptin", strength: "100 mg", form: "tablet", className: "dpp4" },
  { name: "Empagliflozin", strength: "10 mg", form: "tablet", className: "sglt2" },
  { name: "Insulin glargine", strength: "100 IU/mL", form: "injection", className: "insulin" },
  { name: "Amlodipine", strength: "5 mg", form: "tablet", className: "ccb" },
  { name: "Amlodipine", strength: "10 mg", form: "tablet", className: "ccb" },
  { name: "Telmisartan", strength: "40 mg", form: "tablet", className: "arb" },
  { name: "Losartan", strength: "50 mg", form: "tablet", className: "arb" },
  { name: "Ramipril", strength: "5 mg", form: "tablet", className: "acei" },
  { name: "Enalapril", strength: "5 mg", form: "tablet", className: "acei" },
  { name: "Metoprolol", strength: "25 mg", form: "tablet", className: "beta blocker" },
  { name: "Bisoprolol", strength: "5 mg", form: "tablet", className: "beta blocker" },
  { name: "Atorvastatin", strength: "10 mg", form: "tablet", className: "statin" },
  { name: "Atorvastatin", strength: "20 mg", form: "tablet", className: "statin" },
  { name: "Rosuvastatin", strength: "10 mg", form: "tablet", className: "statin" },
  { name: "Spironolactone", strength: "25 mg", form: "tablet", className: "potassium sparing diuretic" },
  { name: "Furosemide", strength: "40 mg", form: "tablet", className: "loop diuretic" },
  { name: "Hydrochlorothiazide", strength: "12.5 mg", form: "tablet", className: "thiazide" },
  { name: "Pantoprazole", strength: "40 mg", form: "tablet", className: "ppi" },
  { name: "Omeprazole", strength: "20 mg", form: "capsule", className: "ppi" },
  { name: "Ondansetron", strength: "4 mg", form: "tablet", className: "antiemetic" },
  { name: "Domperidone", strength: "10 mg", form: "tablet", className: "prokinetic" },
  { name: "Levothyroxine", strength: "50 mcg", form: "tablet", className: "thyroid hormone" },
  { name: "Levothyroxine", strength: "75 mcg", form: "tablet", className: "thyroid hormone" },
  { name: "Warfarin", strength: "5 mg", form: "tablet", className: "anticoagulant" },
  { name: "Clopidogrel", strength: "75 mg", form: "tablet", className: "antiplatelet" },
  { name: "Apixaban", strength: "5 mg", form: "tablet", className: "anticoagulant" },
  { name: "Salbutamol inhaler", strength: "100 mcg", form: "inhaler", className: "saba" },
  { name: "Budesonide-formoterol", strength: "160/4.5 mcg", form: "inhaler", className: "ics-laba" },
  { name: "Montelukast", strength: "10 mg", form: "tablet", className: "leukotriene antagonist" },
  { name: "Cetirizine", strength: "10 mg", form: "tablet", className: "antihistamine" },
  { name: "Prednisolone", strength: "10 mg", form: "tablet", className: "corticosteroid" },
  { name: "Calcium + Vitamin D3", strength: "500 mg", form: "tablet", className: "supplement" },
  { name: "Vitamin B12", strength: "1500 mcg", form: "tablet", className: "supplement" },
  { name: "Ferrous ascorbate", strength: "100 mg", form: "tablet", className: "iron" },
  { name: "Amitriptyline", strength: "10 mg", form: "tablet", className: "tca" },
  { name: "Pregabalin", strength: "75 mg", form: "capsule", className: "gabapentinoid" },
  { name: "Tramadol", strength: "50 mg", form: "tablet", className: "opioid" },
  { name: "Sumatriptan", strength: "50 mg", form: "tablet", className: "triptan" },
  { name: "Nitrofurantoin", strength: "100 mg", form: "capsule", className: "urinary antibiotic" },
  { name: "Fluconazole", strength: "150 mg", form: "tablet", className: "antifungal" },
  { name: "Oseltamivir", strength: "75 mg", form: "capsule", className: "antiviral" },
  { name: "Hydroxychloroquine", strength: "200 mg", form: "tablet", className: "dmard" },
];

const ALLERGY_FAMILIES = {
  penicillin: ["penicillin", "amoxicillin", "ampicillin", "cloxacillin", "piperacillin", "amoxyclav"],
  aspirin: ["aspirin", "acetylsalicylic"],
  sulfa: ["sulfamethoxazole", "cotrimoxazole", "sulfasalazine"],
  nsaid: ["ibuprofen", "diclofenac", "naproxen", "aceclofenac"],
  cephalosporin: ["cefixime", "ceftriaxone", "cephalexin"],
};

export function allergyConflicts(drug, allergies = []) {
  const name = drug.toLowerCase();
  return allergies
    .filter((a) => {
      const root = (a.substance || "").toLowerCase();
      const family = ALLERGY_FAMILIES[root] || [root];
      return family.some((f) => name.includes(f));
    })
    .map((a) => a.substance);
}

const INTERACTIONS = [
  { a: "warfarin", b: "aspirin", risk: "Major bleeding risk" },
  { a: "warfarin", b: "ibuprofen", risk: "Bleeding risk with NSAIDs" },
  { a: "warfarin", b: "diclofenac", risk: "Bleeding risk with NSAIDs" },
  { a: "ramipril", b: "spironolactone", risk: "Hyperkalaemia with ACE inhibitor plus potassium-sparing diuretic" },
  { a: "enalapril", b: "spironolactone", risk: "Hyperkalaemia" },
  { a: "losartan", b: "spironolactone", risk: "Hyperkalaemia" },
  { a: "metformin", b: "furosemide", risk: "Reduced glycaemic control" },
  { a: "aspirin", b: "ibuprofen", risk: "GI bleeding and reduced cardioprotection" },
  { a: "clopidogrel", b: "omeprazole", risk: "Reduced clopidogrel activation" },
  { a: "simvastatin", b: "azithromycin", risk: "Myopathy risk" },
  { a: "atorvastatin", b: "azithromycin", risk: "Myopathy risk" },
  { a: "tramadol", b: "amitriptyline", risk: "Seizure and serotonin risk" },
  { a: "prednisolone", b: "ibuprofen", risk: "GI ulceration risk" },
  { a: "levothyroxine", b: "ferrous", risk: "Reduced absorption, separate by 4 hours" },
];

export function interactionWarnings(drugNames = []) {
  const out = [];
  const names = drugNames.map((d) => d.toLowerCase());
  INTERACTIONS.forEach((pair) => {
    const hasA = names.some((n) => n.includes(pair.a));
    const hasB = names.some((n) => n.includes(pair.b));
    if (hasA && hasB) out.push(`${pair.a} + ${pair.b}: ${pair.risk}`);
  });
  return Array.from(new Set(out));
}

export function duplicateTherapy(drugs = [], currentMeds = []) {
  const classOf = (name) =>
    DRUGS.find((d) => name.toLowerCase().includes(d.name.toLowerCase()))?.className;
  const counts = {};
  [...drugs.map((d) => d.drug), ...currentMeds].forEach((name) => {
    const c = classOf(name);
    if (c) counts[c] = (counts[c] || 0) + 1;
  });
  return Object.entries(counts)
    .filter(([, n]) => n > 1)
    .map(([cls]) => `Two medicines from the same class (${cls})`);
}