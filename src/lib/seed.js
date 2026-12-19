import { base44 } from "@/api/base44Client";
import { appendAudit } from "@/lib/audit";

const iso = (d) => d.toISOString();

function monthsBack(months, day = 12, hour = 10) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  d.setHours(hour, 0, 0, 0);
  return iso(d);
}

function daysAgo(days, hour = 9, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return iso(d);
}

function daysAhead(days, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return iso(d);
}

function fromDob(dob, months, days = 0) {
  const d = new Date(dob);
  d.setMonth(d.getMonth() + months);
  d.setDate(d.getDate() + days);
  return iso(d);
}

let seedState = 987654321;
const rnd = () => {
  seedState = (seedState * 1103515245 + 12345) % 2147483648;
  return seedState / 2147483648;
};

const T = (name, value, unit, refLow, refHigh, flag, loincCode) => ({
  name,
  value: String(value),
  unit,
  refLow,
  refHigh,
  flag,
  loincCode,
});

export async function seedDemoData() {
  const [gol, lak, sun] = await base44.entities.Hospital.bulkCreate([
    {
      name: "Golconda General Hospital",
      city: "Hyderabad",
      address: "Road No. 12, Banjara Hills, Hyderabad",
      phone: "98490 20001",
      type: "Multispeciality",
      regNo: "TS/HYD/REG-2291",
      departments: [
        "General Medicine",
        "Cardiology",
        "Endocrinology",
        "Radiology",
        "Pathology",
        "Emergency",
      ],
      status: "active",
    },
    {
      name: "Lakeside Multispeciality Hospital",
      city: "Hyderabad",
      address: "Necklace Road, Tank Bund, Hyderabad",
      phone: "98490 20002",
      type: "Multispeciality",
      regNo: "TS/HYD/REG-3104",
      departments: ["Cardiology", "General Medicine", "Emergency", "Radiology", "Pathology"],
      status: "active",
    },
    {
      name: "Sunrise Children's Clinic",
      city: "Hyderabad",
      address: "Jubilee Hills Check Post, Hyderabad",
      phone: "98490 20003",
      type: "Clinic",
      regNo: "TS/HYD/REG-4477",
      departments: ["Paediatrics", "General Medicine", "Pathology"],
      status: "active",
    },
  ]);

  const doctors = await base44.entities.Doctor.bulkCreate([
    {
      name: "Dr. Anil Verma",
      phone: "98490 30001",
      hospitalId: gol.id,
      hospitalIds: [gol.id],
      department: "General Medicine",
      qualifications: ["MBBS", "MD (General Medicine)"],
      medicalRegNo: "TSMC/41235",
      council: "Telangana State Medical Council",
      languages: ["English", "Hindi", "Telugu"],
      experienceYears: 16,
      bio: "Internal medicine, with a focus on diabetes and hypertension in older adults.",
      availability: "Mon–Fri, 09:00–13:00",
      status: "verified",
    },
    {
      name: "Dr. Meera Rao",
      phone: "98490 30002",
      hospitalId: gol.id,
      hospitalIds: [gol.id],
      department: "Endocrinology",
      qualifications: ["MBBS", "MD", "DM (Endocrinology)"],
      medicalRegNo: "TSMC/39887",
      council: "Telangana State Medical Council",
      languages: ["English", "Telugu"],
      experienceYears: 11,
      bio: "Diabetes and thyroid disorders.",
      availability: "Tue, Thu, Sat, 10:00–16:00",
      status: "verified",
    },
    {
      name: "Dr. K. Srinivas",
      phone: "98490 30003",
      hospitalId: gol.id,
      hospitalIds: [gol.id],
      department: "Radiology",
      qualifications: ["MBBS", "MD (Radiodiagnosis)"],
      medicalRegNo: "TSMC/30112",
      council: "Telangana State Medical Council",
      languages: ["English", "Telugu"],
      experienceYears: 19,
      bio: "Chest and abdominal imaging.",
      availability: "Mon–Sat, 08:00–12:00",
      status: "verified",
    },
    {
      name: "Dr. Vikram Menon",
      phone: "98490 30004",
      hospitalId: lak.id,
      hospitalIds: [lak.id, gol.id],
      department: "Cardiology",
      qualifications: ["MBBS", "MD", "DM (Cardiology)"],
      medicalRegNo: "TSMC/52114",
      council: "Telangana State Medical Council",
      languages: ["English", "Hindi", "Malayalam"],
      experienceYears: 14,
      bio: "Interventional cardiology and chest pain assessment.",
      availability: "Mon, Wed, Fri, 09:00–17:00",
      status: "verified",
    },
    {
      name: "Dr. Farah Siddiqui",
      phone: "98490 30005",
      hospitalId: lak.id,
      hospitalIds: [lak.id],
      department: "General Medicine",
      qualifications: ["MBBS", "MD (General Medicine)"],
      medicalRegNo: "TSMC/48902",
      council: "Telangana State Medical Council",
      languages: ["English", "Hindi", "Urdu"],
      experienceYears: 9,
      bio: "Chronic disease follow-up and teleconsultation.",
      availability: "Mon–Fri, 11:00–18:00",
      status: "verified",
    },
    {
      name: "Dr. Rohan Iyer",
      phone: "98490 30006",
      hospitalId: lak.id,
      hospitalIds: [lak.id],
      department: "Cardiology",
      qualifications: ["MBBS", "MD (General Medicine)"],
      medicalRegNo: "TSMC/60431",
      council: "Telangana State Medical Council",
      languages: ["English", "Tamil"],
      experienceYears: 4,
      bio: "Cardiology specialist focusing on preventive heart care.",
      availability: "Tue, Thu, 10:00–14:00",
      status: "pending",
      statusReason: "Awaiting council registration verification.",
    },
    {
      name: "Dr. Priya Nair",
      phone: "98490 30007",
      hospitalId: sun.id,
      hospitalIds: [sun.id],
      department: "Paediatrics",
      qualifications: ["MBBS", "MD (Paediatrics)"],
      medicalRegNo: "TSMC/35670",
      council: "Telangana State Medical Council",
      languages: ["English", "Telugu", "Malayalam"],
      experienceYears: 12,
      bio: "Childhood immunisation and growth monitoring.",
      availability: "Mon–Sat, 09:00–13:00",
      status: "verified",
    },
    {
      name: "Dr. Suresh Babu",
      phone: "98490 30008",
      hospitalId: sun.id,
      hospitalIds: [sun.id],
      department: "Paediatrics",
      qualifications: ["MBBS", "DCH"],
      medicalRegNo: "TSMC/28456",
      council: "Telangana State Medical Council",
      languages: ["English", "Telugu"],
      experienceYears: 21,
      bio: "Newborn care and paediatric respiratory illness.",
      availability: "Mon, Wed, Fri, 15:00–19:00",
      status: "verified",
    },
  ]);

  const doc = Object.fromEntries(doctors.map((d) => [d.name, d]));

  const [ravi, lakshmi, sita, aarav] = await base44.entities.Patient.bulkCreate([
    {
      tesseraId: "MTR-4829-1175",
      name: "Ravi Kumar",
      dob: "1968-03-14",
      sex: "male",
      bloodGroup: "B+",
      phone: "98490 11234",
      city: "Hyderabad",
      abhaLinked: false,
      allergies: [
        { substance: "Penicillin", reaction: "Widespread rash", severity: "moderate" },
        { substance: "Aspirin", reaction: "Stomach upset", severity: "mild" },
      ],
      conditions: [
        { name: "Type 2 diabetes mellitus", since: "2018", status: "active" },
        { name: "Hypertension", since: "2016", status: "active" },
        { name: "Diabetic kidney disease (stage 1)", since: "2025", status: "monitoring" },
      ],
      emergencyContacts: [
        { name: "Lakshmi Kumar", relation: "Wife", phone: "98490 55221" },
        { name: "Aarav Kumar", relation: "Son", phone: "98490 77812" },
      ],
      implants: "None recorded",
      guardianIds: [],
      dependentIds: [],
      relationLabel: "Self",
      language: "en",
      simpleMode: false,
    },
    {
      tesseraId: "MTR-5512-8830",
      name: "Lakshmi Kumar",
      dob: "1972-09-21",
      sex: "female",
      bloodGroup: "O+",
      phone: "98490 55221",
      city: "Hyderabad",
      abhaLinked: false,
      allergies: [],
      conditions: [{ name: "Hypothyroidism", since: "2019", status: "active" }],
      emergencyContacts: [{ name: "Ravi Kumar", relation: "Husband", phone: "98490 11234" }],
      implants: "None recorded",
      guardianIds: [],
      dependentIds: [],
      relationLabel: "Wife",
      language: "en",
      simpleMode: false,
    },
    {
      tesseraId: "MTR-3307-4412",
      name: "Sita Devi",
      dob: "1944-01-08",
      sex: "female",
      bloodGroup: "A+",
      phone: "98490 66190",
      city: "Hyderabad",
      abhaLinked: false,
      allergies: [{ substance: "Sulfa drugs", reaction: "Itching", severity: "mild" }],
      conditions: [
        { name: "Osteoarthritis (both knees)", since: "2014", status: "active" },
        { name: "Hypertension", since: "2010", status: "active" },
      ],
      emergencyContacts: [{ name: "Ravi Kumar", relation: "Son", phone: "98490 11234" }],
      implants: "Right knee replacement (2019)",
      guardianIds: [],
      dependentIds: [],
      relationLabel: "Mother",
      language: "te",
      simpleMode: true,
    },
    {
      tesseraId: "MTR-7719-2205",
      name: "Aarav Kumar",
      dob: "2020-06-02",
      sex: "male",
      bloodGroup: "B+",
      phone: "98490 77812",
      city: "Hyderabad",
      abhaLinked: false,
      allergies: [{ substance: "Dust mites", reaction: "Wheeze", severity: "mild" }],
      conditions: [{ name: "Mild intermittent asthma", since: "2024", status: "active" }],
      emergencyContacts: [{ name: "Ravi Kumar", relation: "Father", phone: "98490 11234" }],
      implants: "None recorded",
      guardianIds: [],
      dependentIds: [],
      relationLabel: "Son",
      language: "en",
      simpleMode: false,
    },
  ]);

  await base44.entities.Patient.bulkUpdate([
    { id: ravi.id, dependentIds: [sita.id, aarav.id] },
    { id: sita.id, guardianIds: [ravi.id] },
    { id: aarav.id, guardianIds: [ravi.id, lakshmi.id] },
  ]);

  // ---------------- Ravi's encounters across three hospitals ----------------
  const encounters = await base44.entities.Encounter.bulkCreate([
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      doctorId: doc["Dr. Anil Verma"].id,
      date: monthsBack(30, 14),
      type: "OPD",
      chiefComplaint: "Routine diabetes review, feels well",
      notes: {
        symptoms: "No polyuria, no weight loss, occasional fatigue in the evenings.",
        findings: "BP 148/92. Weight 81 kg. Feet: no ulcers, sensation intact. No pedal oedema.",
        diagnosis: ["Type 2 diabetes mellitus", "Hypertension"],
        plan: "Continue metformin. Add amlodipine 5 mg once daily. Repeat HbA1c in 3 months.",
        followUpDate: monthsBack(27, 14),
        followUpInstructions: "Bring home BP log and fasting glucose readings.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      doctorId: doc["Dr. Vikram Menon"].id,
      date: monthsBack(26, 22),
      type: "ER",
      chiefComplaint: "Sudden central chest discomfort after dinner",
      notes: {
        symptoms: "Burning retrosternal discomfort for 40 minutes, no radiation, no breathlessness.",
        findings:
          "BP 152/96, pulse 88 regular. ECG: sinus rhythm, no ST-T change. Troponin negative. Chest X-ray clear. Epigastric tenderness present.",
        diagnosis: ["Non-cardiac chest pain", "Gastro-oesophageal reflux"],
        plan: "Reassured. Pantoprazole 40 mg for 2 weeks. Avoid late meals. Return if pain radiates or worsens.",
        followUpDate: monthsBack(25, 11),
        followUpInstructions: "Cardiology review if symptoms recur.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      doctorId: doc["Dr. Meera Rao"].id,
      date: monthsBack(22, 11),
      type: "OPD",
      chiefComplaint: "Diabetes follow-up with rising sugars",
      notes: {
        symptoms: "Home fasting glucose 140–160 mg/dL. Increased thirst over 2 weeks.",
        findings: "BP 144/90. HbA1c 7.8%. No retinopathy on bedside screening.",
        diagnosis: ["Type 2 diabetes mellitus — suboptimal control"],
        plan: "Metformin increased to 500 mg twice daily. Dietitian referral. Repeat HbA1c in 4 months.",
        followUpDate: monthsBack(18, 11),
        followUpInstructions: "Log fasting glucose three times a week.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      doctorId: doc["Dr. Farah Siddiqui"].id,
      date: monthsBack(18, 12),
      type: "OPD",
      chiefComplaint: "Blood pressure not controlled at home",
      notes: {
        symptoms: "Home readings 150–160/95. Occasional morning headache.",
        findings: "BP 158/98 in clinic. No papilloedema. Heart sounds normal.",
        diagnosis: ["Hypertension — uncontrolled"],
        plan: "Amlodipine continued, add atorvastatin 10 mg at bedtime for lipids. Salt restriction explained.",
        followUpDate: monthsBack(14, 12),
        followUpInstructions: "Home BP twice daily for two weeks.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      doctorId: doc["Dr. Anil Verma"].id,
      date: monthsBack(14, 10),
      type: "OPD",
      chiefComplaint: "Annual diabetes review, wants eye and foot check",
      notes: {
        symptoms: "Blurred vision reading at night. No foot pain.",
        findings: "BP 146/92. Foot: dry skin, pulses palpable. Referral for retinal screening.",
        diagnosis: ["Type 2 diabetes mellitus", "Hypertension"],
        plan: "Ophthalmology referral for diabetic retinopathy screening. Foot care advice.",
        followUpDate: monthsBack(8, 10),
        followUpInstructions: "Bring retinal screening report.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      doctorId: doc["Dr. Farah Siddiqui"].id,
      date: monthsBack(11, 18),
      type: "Tele",
      chiefComplaint: "Fever and body ache for two days",
      notes: {
        symptoms: "Fever up to 101°F, myalgia, no cough or urinary symptoms.",
        findings: "Video consult: appears well hydrated, no breathlessness.",
        diagnosis: ["Acute viral febrile illness"],
        plan: "Paracetamol 650 mg as needed. Oral fluids. Review in 3 days if fever persists.",
        followUpDate: monthsBack(11, 18),
        followUpInstructions: "Return if fever above 103°F or breathlessness.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      doctorId: doc["Dr. Meera Rao"].id,
      date: monthsBack(8, 11),
      type: "OPD",
      chiefComplaint: "Diabetes review, sugars still high",
      notes: {
        symptoms: "Post-meal sugars 210–230. Tingling in both feet at night.",
        findings: "BP 142/88. HbA1c 8.4%. Monofilament sensation reduced at both great toes.",
        diagnosis: ["Type 2 diabetes mellitus — uncontrolled", "Early peripheral neuropathy"],
        plan: "Metformin continued. Discussed adding a second agent; patient prefers lifestyle trial for 3 months. B12 checked.",
        followUpDate: monthsBack(4, 11),
        followUpInstructions: "Strict carbohydrate control, daily walking 30 minutes.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      doctorId: doc["Dr. Vikram Menon"].id,
      date: monthsBack(4, 15),
      type: "OPD",
      chiefComplaint: "Episode of palpitations last week",
      notes: {
        symptoms: "Two short episodes of awareness of heartbeat, no syncope.",
        findings: "BP 138/86, pulse 76. ECG normal sinus rhythm. No murmur.",
        diagnosis: ["Palpitations — benign, no arrhythmia on ECG"],
        plan: "Reassurance. Reduce evening tea. Ambulatory ECG only if episodes recur.",
        followUpDate: monthsBack(1, 15),
        followUpInstructions: "Note down time and duration of any episode.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      doctorId: doc["Dr. Anil Verma"].id,
      date: monthsBack(1, 10),
      type: "OPD",
      chiefComplaint: "Tiredness and reduced appetite for three weeks",
      notes: {
        symptoms: "Fatigue, mild nausea in the morning, no vomiting.",
        findings: "BP 150/94. Creatinine 1.3 mg/dL. No oedema. Weight 84 kg.",
        diagnosis: ["Type 2 diabetes mellitus — uncontrolled", "Early diabetic kidney disease"],
        plan: "Repeat renal profile in 4 weeks. Review antihypertensives. Nephrology referral if creatinine rises further.",
        followUpDate: daysAhead(3, 10),
        followUpInstructions: "Bring fresh creatinine and urine albumin report.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      doctorId: doc["Dr. Farah Siddiqui"].id,
      date: daysAgo(10, 17),
      type: "Tele",
      chiefComplaint: "Medication review after new lab report",
      notes: {
        symptoms: "No new symptoms. Reports uploaded by patient.",
        findings: "HbA1c 8.9%, creatinine 1.3. Advised physician review for therapy intensification.",
        diagnosis: ["Type 2 diabetes mellitus — uncontrolled"],
        plan: "Continue current medicines. Book in-person review with endocrinology.",
        followUpDate: daysAhead(3, 10),
        followUpInstructions: "Carry all recent reports.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: lakshmi.id,
      hospitalId: gol.id,
      doctorId: doc["Dr. Anil Verma"].id,
      date: monthsBack(9, 11),
      type: "OPD",
      chiefComplaint: "Thyroid follow-up",
      notes: {
        symptoms: "Mild fatigue, no palpitations.",
        findings: "BP 126/78. Thyroid not enlarged. TSH 5.8 mIU/L.",
        diagnosis: ["Hypothyroidism — under-replaced"],
        plan: "Increase levothyroxine to 75 mcg. Repeat TSH in 8 weeks.",
        followUpDate: monthsBack(7, 11),
        followUpInstructions: "Take tablet on empty stomach.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: sita.id,
      hospitalId: gol.id,
      doctorId: doc["Dr. Anil Verma"].id,
      date: monthsBack(5, 10),
      type: "OPD",
      chiefComplaint: "Knee pain while walking",
      notes: {
        symptoms: "Bilateral knee pain, worse on stairs.",
        findings: "BP 138/80. Crepitus both knees, no effusion.",
        diagnosis: ["Osteoarthritis"],
        plan: "Paracetamol as needed, quadriceps exercises, weight reduction advice.",
        followUpDate: monthsBack(1, 10),
        followUpInstructions: "Avoid squatting.",
      },
      createdVia: "typed",
      status: "final",
    },
    {
      patientId: aarav.id,
      hospitalId: sun.id,
      doctorId: doc["Dr. Priya Nair"].id,
      date: monthsBack(7, 16),
      type: "OPD",
      chiefComplaint: "Cough and wheeze at night",
      notes: {
        symptoms: "Dry cough for 10 days, worse at night and after play.",
        findings: "Chest clear, mild expiratory wheeze. SpO2 98%.",
        diagnosis: ["Mild intermittent asthma"],
        plan: "Salbutamol inhaler with spacer as needed. Avoid dust. Review in 4 weeks.",
        followUpDate: monthsBack(6, 16),
        followUpInstructions: "Keep a symptom diary.",
      },
      createdVia: "typed",
      status: "final",
    },
  ]);

  // ---------------- Labs: a story the summary can use ----------------
  const labs = await base44.entities.LabReport.bulkCreate([
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      date: monthsBack(24, 9),
      category: "blood",
      title: "HbA1c & Fasting Glucose",
      tests: [
        T("HbA1c", 7.2, "%", 4, 5.6, "high", "4548-4"),
        T("Fasting glucose", 132, "mg/dL", 70, 100, "high", "1558-6"),
      ],
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      date: monthsBack(18, 9),
      category: "blood",
      title: "Lipid Profile",
      tests: [
        T("Total cholesterol", 232, "mg/dL", 125, 200, "high", "2093-3"),
        T("LDL cholesterol", 168, "mg/dL", 50, 100, "high", "2089-1"),
        T("HDL cholesterol", 38, "mg/dL", 40, 60, "low", "2085-9"),
        T("Triglycerides", 214, "mg/dL", 50, 150, "high", "2571-8"),
      ],
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      date: monthsBack(18, 9),
      category: "blood",
      title: "HbA1c",
      tests: [T("HbA1c", 7.8, "%", 4, 5.6, "high", "4548-4")],
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      date: monthsBack(12, 9),
      category: "blood",
      title: "Renal Function Test",
      tests: [
        T("Creatinine", 1.1, "mg/dL", 0.7, 1.2, "normal", "2160-0"),
        T("eGFR", 78, "mL/min/1.73m²", 90, 120, "low", "33914-3"),
        T("Urea", 32, "mg/dL", 15, 40, "normal", "3094-0"),
      ],
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      date: monthsBack(8, 9),
      category: "blood",
      title: "HbA1c",
      tests: [T("HbA1c", 8.4, "%", 4, 5.6, "high", "4548-4")],
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      date: monthsBack(8, 9),
      category: "blood",
      title: "Lipid Profile (on statin)",
      tests: [
        T("Total cholesterol", 168, "mg/dL", 125, 200, "normal", "2093-3"),
        T("LDL cholesterol", 96, "mg/dL", 50, 100, "normal", "2089-1"),
        T("HDL cholesterol", 42, "mg/dL", 40, 60, "normal", "2085-9"),
        T("Triglycerides", 148, "mg/dL", 50, 150, "normal", "2571-8"),
      ],
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      date: monthsBack(26, 23),
      category: "imaging",
      title: "Chest X-ray (PA view)",
      tests: [],
      findingsText:
        "Lung fields clear. No focal consolidation, pleural effusion or pneumothorax. Cardiothoracic ratio within normal limits. Bony cage intact.",
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: lak.id,
      date: monthsBack(4, 15),
      category: "cardiac",
      title: "ECG (12 lead)",
      tests: [],
      findingsText:
        "Normal sinus rhythm at 76/min. Normal axis. No ST elevation or depression. No T-wave inversion. No evidence of acute ischaemia.",
      source: "hospital",
      verified: true,
    },
    {
      patientId: ravi.id,
      hospitalId: null,
      date: daysAgo(22, 20),
      category: "blood",
      title: "Complete Blood Count (uploaded)",
      tests: [
        T("Haemoglobin", 12.9, "g/dL", 13, 17, "low", "718-7"),
        T("WBC", 7800, "/µL", 4000, 11000, "normal", "6690-2"),
        T("Platelets", 210000, "/µL", 150000, 410000, "normal", "777-3"),
      ],
      source: "patient-uploaded",
      verified: false,
    },
    {
      patientId: ravi.id,
      hospitalId: gol.id,
      date: daysAgo(9, 9),
      category: "blood",
      title: "HbA1c & Renal Profile",
      tests: [
        T("HbA1c", 8.9, "%", 4, 5.6, "critical", "4548-4"),
        T("Creatinine", 1.3, "mg/dL", 0.7, 1.2, "high", "2160-0"),
        T("Potassium", 4.4, "mmol/L", 3.5, 5.1, "normal", "2823-3"),
      ],
      source: "hospital",
      verified: true,
    },
    {
      patientId: aarav.id,
      hospitalId: sun.id,
      date: monthsBack(7, 16),
      category: "other",
      title: "Paediatric consultation note",
      tests: [],
      findingsText: "Mild expiratory wheeze, SpO2 98%, no distress. Inhaler technique demonstrated.",
      source: "hospital",
      verified: true,
    },
    {
      patientId: sita.id,
      hospitalId: gol.id,
      date: monthsBack(5, 10),
      category: "imaging",
      title: "X-ray both knees (standing)",
      tests: [],
      findingsText:
        "Medial joint space narrowing bilaterally with marginal osteophytes. No fracture or effusion.",
      source: "hospital",
      verified: true,
    },
  ]);

  // ---------------- Vitals: 45 days of home readings ----------------
  const vitals = [];
  for (let i = 44; i >= 0; i -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    day.setHours(7, 30, 0, 0);
    const drift = i < 12 ? 10 : 0;
    vitals.push({
      patientId: ravi.id,
      ts: iso(day),
      type: "bp",
      systolic: Math.round(128 + rnd() * 30 + drift),
      diastolic: Math.round(78 + rnd() * 14 + drift * 0.6),
      unit: "mmHg",
    });
  }
  for (let w = 0; w < 7; w += 1) {
    const day = new Date();
    day.setDate(day.getDate() - w * 7);
    day.setHours(7, 0, 0, 0);
    vitals.push({
      patientId: ravi.id,
      ts: iso(day),
      type: "weight",
      value: Number((81.4 + (6 - w) * 0.42).toFixed(1)),
      unit: "kg",
    });
  }
  for (let g = 0; g < 10; g += 1) {
    const day = new Date();
    day.setDate(day.getDate() - g * 4 - 1);
    day.setHours(g % 2 === 0 ? 7 : 21, 15, 0, 0);
    vitals.push({
      patientId: ravi.id,
      ts: iso(day),
      type: "glucose",
      value: g % 2 === 0 ? Math.round(138 + rnd() * 30) : Math.round(186 + rnd() * 50),
      unit: "mg/dL",
      context: g % 2 === 0 ? "fasting" : "post-meal",
    });
  }
  for (let h = 0; h < 5; h += 1) {
    const day = new Date();
    day.setDate(day.getDate() - h * 6);
    day.setHours(19, 0, 0, 0);
    vitals.push({
      patientId: ravi.id,
      ts: iso(day),
      type: "hr",
      value: Math.round(70 + rnd() * 16),
      unit: "bpm",
    });
  }
  vitals.push(
    {
      patientId: sita.id,
      ts: daysAgo(2, 8),
      type: "bp",
      systolic: 138,
      diastolic: 80,
      unit: "mmHg",
    },
    {
      patientId: lakshmi.id,
      ts: daysAgo(3, 8),
      type: "weight",
      value: 64.2,
      unit: "kg",
    },
  );
  await base44.entities.Vital.bulkCreate(vitals);

  // ---------------- Medications ----------------
  await base44.entities.Medication.bulkCreate([
    {
      patientId: ravi.id,
      name: "Metformin",
      dose: "500 mg",
      timesPerDay: 2,
      times: ["08:00", "20:00"],
      startDate: monthsBack(30, 14),
      instructions: "After food",
      prescribedBy: "Dr. Anil Verma",
      hospitalName: "Golconda General Hospital",
      status: "active",
      log: [],
    },
    {
      patientId: ravi.id,
      name: "Amlodipine",
      dose: "5 mg",
      timesPerDay: 1,
      times: ["09:00"],
      startDate: monthsBack(30, 14),
      instructions: "Morning, with water",
      prescribedBy: "Dr. Anil Verma",
      hospitalName: "Golconda General Hospital",
      status: "active",
      log: [],
    },
    {
      patientId: ravi.id,
      name: "Atorvastatin",
      dose: "10 mg",
      timesPerDay: 1,
      times: ["22:00"],
      startDate: monthsBack(18, 12),
      instructions: "At bedtime",
      prescribedBy: "Dr. Farah Siddiqui",
      hospitalName: "Lakeside Multispeciality Hospital",
      status: "active",
      log: [],
    },
    {
      patientId: ravi.id,
      name: "Pantoprazole",
      dose: "40 mg",
      timesPerDay: 1,
      times: ["08:00"],
      startDate: monthsBack(26, 22),
      endDate: monthsBack(25, 22),
      instructions: "Before breakfast, short course",
      prescribedBy: "Dr. Vikram Menon",
      hospitalName: "Lakeside Multispeciality Hospital",
      status: "completed",
      log: [],
    },
    {
      patientId: sita.id,
      name: "Telmisartan",
      dose: "40 mg",
      timesPerDay: 1,
      times: ["08:00"],
      startDate: monthsBack(24, 9),
      instructions: "Morning",
      prescribedBy: "Dr. Anil Verma",
      hospitalName: "Golconda General Hospital",
      status: "active",
      log: [],
    },
    {
      patientId: sita.id,
      name: "Calcium + Vitamin D3",
      dose: "500 mg",
      timesPerDay: 1,
      times: ["21:00"],
      startDate: monthsBack(5, 10),
      instructions: "After dinner",
      prescribedBy: "Dr. Anil Verma",
      hospitalName: "Golconda General Hospital",
      status: "active",
      log: [],
    },
    {
      patientId: lakshmi.id,
      name: "Levothyroxine",
      dose: "75 mcg",
      timesPerDay: 1,
      times: ["07:00"],
      startDate: monthsBack(9, 11),
      instructions: "Empty stomach, 30 minutes before food",
      prescribedBy: "Dr. Anil Verma",
      hospitalName: "Golconda General Hospital",
      status: "active",
      log: [],
    },
    {
      patientId: aarav.id,
      name: "Salbutamol inhaler",
      dose: "100 mcg",
      timesPerDay: 0,
      times: [],
      startDate: monthsBack(7, 16),
      instructions: "Two puffs with spacer when wheeze",
      prescribedBy: "Dr. Priya Nair",
      hospitalName: "Sunrise Children's Clinic",
      status: "active",
      log: [],
    },
  ]);

  // ---------------- Vaccinations ----------------
  const childDob = "2020-06-02";
  await base44.entities.Vaccination.bulkCreate([
    { patientId: ravi.id, vaccine: "Tetanus-diphtheria booster", doseNo: 1, dueDate: monthsBack(30, 14), givenDate: monthsBack(30, 14), hospitalId: gol.id, batchNo: "TD-8841", schedule: "adult" },
    { patientId: ravi.id, vaccine: "COVID-19 (Covishield)", doseNo: 1, dueDate: monthsBack(40, 11), givenDate: monthsBack(40, 11), hospitalId: gol.id, batchNo: "CS-2210", schedule: "adult" },
    { patientId: ravi.id, vaccine: "COVID-19 (Covishield)", doseNo: 2, dueDate: monthsBack(38, 11), givenDate: monthsBack(38, 11), hospitalId: gol.id, batchNo: "CS-3390", schedule: "adult" },
    { patientId: ravi.id, vaccine: "Influenza (annual)", doseNo: 1, dueDate: daysAhead(12, 9), schedule: "adult" },
    { patientId: ravi.id, vaccine: "Pneumococcal (PCV-13)", doseNo: 1, dueDate: monthsBack(3, 9), schedule: "adult" },
    { patientId: aarav.id, vaccine: "BCG", doseNo: 1, dueDate: fromDob(childDob, 0), givenDate: fromDob(childDob, 0, 1), hospitalId: sun.id, batchNo: "BCG-1102", schedule: "child" },
    { patientId: aarav.id, vaccine: "Hepatitis B", doseNo: 1, dueDate: fromDob(childDob, 0), givenDate: fromDob(childDob, 0, 1), hospitalId: sun.id, batchNo: "HB-4471", schedule: "child" },
    { patientId: aarav.id, vaccine: "OPV", doseNo: 0, dueDate: fromDob(childDob, 0), givenDate: fromDob(childDob, 0, 1), hospitalId: sun.id, batchNo: "OPV-0091", schedule: "child" },
    { patientId: aarav.id, vaccine: "Pentavalent (DPT-HepB-Hib)", doseNo: 1, dueDate: fromDob(childDob, 1, 14), givenDate: fromDob(childDob, 1, 16), hospitalId: sun.id, batchNo: "PV-3320", schedule: "child" },
    { patientId: aarav.id, vaccine: "Pentavalent (DPT-HepB-Hib)", doseNo: 2, dueDate: fromDob(childDob, 2, 14), givenDate: fromDob(childDob, 2, 15), hospitalId: sun.id, batchNo: "PV-3411", schedule: "child" },
    { patientId: aarav.id, vaccine: "Pentavalent (DPT-HepB-Hib)", doseNo: 3, dueDate: fromDob(childDob, 3, 14), givenDate: fromDob(childDob, 3, 17), hospitalId: sun.id, batchNo: "PV-3555", schedule: "child" },
    { patientId: aarav.id, vaccine: "OPV", doseNo: 3, dueDate: fromDob(childDob, 3, 14), givenDate: fromDob(childDob, 3, 17), hospitalId: sun.id, batchNo: "OPV-1120", schedule: "child" },
    { patientId: aarav.id, vaccine: "Measles-Rubella", doseNo: 1, dueDate: fromDob(childDob, 9), givenDate: fromDob(childDob, 9, 4), hospitalId: sun.id, batchNo: "MR-7742", schedule: "child" },
    { patientId: aarav.id, vaccine: "DPT booster", doseNo: 1, dueDate: fromDob(childDob, 18), givenDate: fromDob(childDob, 18, 6), hospitalId: sun.id, batchNo: "DPT-2201", schedule: "child" },
    { patientId: aarav.id, vaccine: "Typhoid conjugate", doseNo: 1, dueDate: fromDob(childDob, 24), givenDate: fromDob(childDob, 24, 3), hospitalId: sun.id, batchNo: "TCV-8812", schedule: "child" },
    { patientId: aarav.id, vaccine: "Measles-Rubella", doseNo: 2, dueDate: fromDob(childDob, 60), schedule: "child" },
    { patientId: aarav.id, vaccine: "Td (adolescent)", doseNo: 1, dueDate: fromDob(childDob, 120), schedule: "child" },
    { patientId: sita.id, vaccine: "Influenza (annual)", doseNo: 1, dueDate: monthsBack(11, 9), givenDate: monthsBack(11, 9), hospitalId: gol.id, batchNo: "FLU-1190", schedule: "adult" },
    { patientId: sita.id, vaccine: "Pneumococcal (PCV-13)", doseNo: 1, dueDate: monthsBack(1, 9), schedule: "adult" },
    { patientId: lakshmi.id, vaccine: "Tetanus-diphtheria booster", doseNo: 1, dueDate: monthsBack(20, 9), givenDate: monthsBack(20, 9), hospitalId: gol.id, batchNo: "TD-9911", schedule: "adult" },
  ]);

  // ---------------- Prescriptions ----------------
  await base44.entities.Prescription.bulkCreate([
    {
      number: "RX-2025-00142",
      patientId: ravi.id,
      doctorId: doc["Dr. Farah Siddiqui"].id,
      hospitalId: lak.id,
      issuedAt: monthsBack(18, 12),
      items: [
        { drug: "Amlodipine 5 mg", dose: "5 mg", frequency: "OD", durationDays: 90, instructions: "Morning" },
        { drug: "Atorvastatin 10 mg", dose: "10 mg", frequency: "HS", durationDays: 90, instructions: "At bedtime" },
      ],
      notes: "Continue for three months and review with lipid profile.",
    },
    {
      number: "RX-2025-00287",
      patientId: ravi.id,
      doctorId: doc["Dr. Anil Verma"].id,
      hospitalId: gol.id,
      issuedAt: monthsBack(1, 10),
      items: [
        { drug: "Metformin 500 mg", dose: "500 mg", frequency: "BD", durationDays: 60, instructions: "After food" },
      ],
      notes: "Continue existing medicines. Repeat renal profile before next visit.",
    },
    {
      number: "RX-2025-00103",
      patientId: lakshmi.id,
      doctorId: doc["Dr. Anil Verma"].id,
      hospitalId: gol.id,
      issuedAt: monthsBack(9, 11),
      items: [
        { drug: "Levothyroxine 75 mcg", dose: "75 mcg", frequency: "OD", durationDays: 90, instructions: "Empty stomach" },
      ],
    },
  ]);

  // ---------------- Appointments ----------------
  const appointments = await base44.entities.Appointment.bulkCreate([
    {
      patientId: ravi.id,
      doctorId: doc["Dr. Meera Rao"].id,
      hospitalId: gol.id,
      start: daysAhead(3, 10),
      end: daysAhead(3, 10, 30),
      status: "booked",
      reason: "Diabetes review with new lab reports",
    },
    {
      patientId: ravi.id,
      doctorId: doc["Dr. Anil Verma"].id,
      hospitalId: gol.id,
      start: monthsBack(1, 10),
      end: monthsBack(1, 10, 30),
      status: "completed",
      reason: "Fatigue and appetite loss",
      encounterId: encounters[8].id,
    },
    {
      patientId: sita.id,
      doctorId: doc["Dr. Anil Verma"].id,
      hospitalId: gol.id,
      start: daysAhead(2, 11),
      end: daysAhead(2, 11, 30),
      status: "booked",
      reason: "Knee pain review",
    },
    {
      patientId: aarav.id,
      doctorId: doc["Dr. Priya Nair"].id,
      hospitalId: sun.id,
      start: daysAhead(6, 16),
      end: daysAhead(6, 16, 30),
      status: "booked",
      reason: "Asthma follow-up and immunisation catch-up",
    },
    {
      patientId: lakshmi.id,
      doctorId: doc["Dr. Anil Verma"].id,
      hospitalId: gol.id,
      start: monthsBack(7, 11),
      end: monthsBack(7, 11, 30),
      status: "completed",
      reason: "Thyroid review",
      encounterId: encounters[10].id,
    },
  ]);

  // ---------------- Consents ----------------
  await base44.entities.Consent.bulkCreate([
    {
      patientId: ravi.id,
      doctorId: doc["Dr. Vikram Menon"].id,
      hospitalId: lak.id,
      scope: ["encounters", "prescriptions", "labs", "imaging", "vaccinations", "vitals", "allergies-conditions", "medications"],
      status: "active",
      createdAt: daysAgo(1, 9),
      expiresAt: daysAhead(6, 9),
      method: "request",
      reason: "Cardiology review following palpitations",
      requestedBy: "Dr. Vikram Menon",
    },
    {
      patientId: ravi.id,
      doctorId: doc["Dr. Farah Siddiqui"].id,
      hospitalId: lak.id,
      scope: ["encounters", "labs", "medications"],
      status: "expired",
      createdAt: monthsBack(1, 9),
      expiresAt: daysAgo(20, 9),
      method: "otp",
      reason: "Medication review",
      requestedBy: "Dr. Farah Siddiqui",
    },
    {
      patientId: ravi.id,
      doctorId: doc["Dr. Meera Rao"].id,
      hospitalId: gol.id,
      scope: ["labs", "encounters", "medications"],
      status: "requested",
      createdAt: daysAgo(0, 8),
      method: "request",
      reason: "Endocrinology review for rising HbA1c",
      requestedBy: "Dr. Meera Rao",
    },
  ]);

  // ---------------- Notifications ----------------
  await base44.entities.Notification.bulkCreate([
    {
      userId: ravi.id,
      role: "patient",
      type: "consent",
      title: "Dr. Meera Rao requested access",
      body: "Golconda General Hospital · labs, encounters, medications. Approve or deny in Share my records.",
      createdAt: daysAgo(0, 8),
      link: "/p/share",
    },
    {
      userId: ravi.id,
      role: "patient",
      type: "report",
      title: "New report added to your timeline",
      body: "HbA1c & Renal Profile from Golconda General Hospital has been added.",
      createdAt: daysAgo(9, 10),
      link: "/p/timeline",
    },
    {
      userId: ravi.id,
      role: "patient",
      type: "appointment",
      title: "Appointment in 3 days",
      body: "Dr. Meera Rao · Endocrinology · Golconda General Hospital, 10:00 AM.",
      createdAt: daysAgo(1, 9),
      link: "/p/appointments",
    },
    {
      userId: ravi.id,
      role: "patient",
      type: "medication",
      title: "Evening dose due at 8:00 PM",
      body: "Metformin 500 mg after food.",
      createdAt: daysAgo(0, 18),
      readAt: daysAgo(0, 19),
      link: "/p/medications",
    },
    {
      userId: doc["Dr. Vikram Menon"].id,
      role: "doctor",
      type: "consent",
      title: "Consent granted by Ravi Kumar",
      body: "Full record access for 7 days.",
      createdAt: daysAgo(1, 9),
      link: "/d/patients",
    },
  ]);

  // ---------------- Tickets ----------------
  await base44.entities.Ticket.bulkCreate([
    {
      userId: ravi.id,
      userName: "Ravi Kumar",
      kind: "support",
      subject: "Cannot see my 2024 chest X-ray",
      body: "I had a chest X-ray at Lakeside in the emergency visit. It shows in my summary but I cannot open the image.",
      status: "open",
      createdAt: daysAgo(4, 12),
      replies: [],
    },
    {
      userId: ravi.id,
      userName: "Ravi Kumar",
      kind: "data-correction",
      subject: "Weight recorded incorrectly at last visit",
      body: "The last visit note says 84 kg, but the scale read 82 kg.",
      field: "Encounter note · weight",
      status: "open",
      createdAt: daysAgo(2, 15),
      replies: [],
    },
    {
      userId: aarav.id,
      userName: "Aarav Kumar (guardian: Ravi Kumar)",
      kind: "feedback",
      subject: "Very clear immunisation view",
      body: "The childhood schedule made it obvious which vaccine is overdue.",
      status: "resolved",
      createdAt: daysAgo(15, 10),
      replies: [{ by: "Golconda admin", body: "Thank you, glad it helped.", at: daysAgo(14, 9) }],
    },
  ]);

  // ---------------- Audit seeds ----------------
  await appendAudit({
    actorRole: "doctor",
    actorId: doc["Dr. Vikram Menon"].id,
    actorLabel: "Dr. Vikram Menon · Lakeside Multispeciality Hospital",
    action: "consent-granted",
    patientId: ravi.id,
    resource: "full record",
    details: "Patient approved consent via in-app request for 7 days",
    outcome: "info",
  });
  await appendAudit({
    actorRole: "doctor",
    actorId: doc["Dr. Vikram Menon"].id,
    actorLabel: "Dr. Vikram Menon · Lakeside Multispeciality Hospital",
    action: "view-record",
    patientId: ravi.id,
    resource: "encounters",
    details: "Access via consent",
    outcome: "allowed",
  });
  await appendAudit({
    actorRole: "doctor",
    actorId: doc["Dr. Farah Siddiqui"].id,
    actorLabel: "Dr. Farah Siddiqui · Lakeside Multispeciality Hospital",
    action: "access-denied",
    patientId: ravi.id,
    resource: "labs",
    details: "Denied: No active consent from this patient.",
    outcome: "denied",
  });

  return { hospitals: 3, doctors: doctors.length, patients: 4, appointments: appointments.length, labs: labs.length };
}