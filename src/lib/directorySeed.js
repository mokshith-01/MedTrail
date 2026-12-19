// Expanded hospital and specialist directory (10 hospitals × 10 specialists each = 100 doctors).

export const EXPANDED_HOSPITALS = [
  {
    name: "Golconda General Hospital",
    city: "Hyderabad",
    address: "Road No. 12, Banjara Hills, Hyderabad",
    phone: "98490 20001",
    type: "Multispeciality",
    regNo: "TS/HYD/REG-2291",
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Paediatrics", "Gynaecology & Obstetrics", "Dermatology", "Pulmonology", "Radiology",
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
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Paediatrics", "Gynaecology & Obstetrics", "Dermatology", "Pulmonology", "Gastroenterology",
    ],
    status: "active",
  },
  {
    name: "Sunrise Children's Clinic",
    city: "Hyderabad",
    address: "Jubilee Hills Check Post, Hyderabad",
    phone: "98490 20003",
    type: "Specialty hospital",
    regNo: "TS/HYD/REG-4477",
    departments: [
      "Paediatrics", "General Medicine", "Gynaecology & Obstetrics", "Cardiology", "Endocrinology",
      "Neurology", "Orthopaedics", "Dermatology", "Pulmonology", "ENT",
    ],
    status: "active",
  },
  {
    name: "Deccan Heart & Vascular Institute",
    city: "Secunderabad",
    address: "SD Road, Paradise Circle, Secunderabad",
    phone: "98490 20004",
    type: "Specialty hospital",
    regNo: "TS/SEC/REG-5102",
    departments: [
      "Cardiology", "General Medicine", "Pulmonology", "Endocrinology", "Nephrology",
      "Neurology", "Radiology", "Orthopaedics", "Gastroenterology", "Emergency",
    ],
    status: "active",
  },
  {
    name: "Charminar Care Medical Centre",
    city: "Hyderabad",
    address: "Mehdipatnam Main Road, Hyderabad",
    phone: "98490 20005",
    type: "Multispeciality",
    regNo: "TS/HYD/REG-6218",
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Paediatrics", "Gynaecology & Obstetrics", "Dermatology", "ENT", "Ophthalmology",
    ],
    status: "active",
  },
  {
    name: "Kaveri Institute of Medical Sciences",
    city: "Warangal",
    address: "Hunter Road, Hanamkonda, Warangal",
    phone: "98490 20006",
    type: "Multispeciality",
    regNo: "TS/WGL/REG-7340",
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Paediatrics", "Gynaecology & Obstetrics", "Pulmonology", "Nephrology", "Gastroenterology",
    ],
    status: "active",
  },
  {
    name: "Krishna Valley Multispeciality Hospital",
    city: "Vijayawada",
    address: "MG Road, Benz Circle, Vijayawada",
    phone: "98490 20007",
    type: "Multispeciality",
    regNo: "AP/VJA/REG-8455",
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Paediatrics", "Gynaecology & Obstetrics", "Dermatology", "Ophthalmology", "Urology",
    ],
    status: "active",
  },
  {
    name: "Coastal Bay Health Centre",
    city: "Visakhapatnam",
    address: "Beach Road, Waltair Uplands, Visakhapatnam",
    phone: "98490 20008",
    type: "Multispeciality",
    regNo: "AP/VSP/REG-9112",
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Pulmonology", "Gastroenterology", "Nephrology", "Radiology", "Oncology",
    ],
    status: "active",
  },
  {
    name: "Narmada Heritage Clinic & Hospital",
    city: "Bengaluru",
    address: "100 Feet Road, Indiranagar, Bengaluru",
    phone: "98490 20009",
    type: "Multispeciality",
    regNo: "KA/BLR/REG-3429",
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Paediatrics", "Gynaecology & Obstetrics", "Dermatology", "Psychiatry", "ENT",
    ],
    status: "active",
  },
  {
    name: "Vindhya Diagnostics & Specialty Hospital",
    city: "Chennai",
    address: "Anna Salai, Teynampet, Chennai",
    phone: "98490 20010",
    type: "Multispeciality",
    regNo: "TN/CHN/REG-4890",
    departments: [
      "General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics",
      "Paediatrics", "Pulmonology", "Gastroenterology", "Nephrology", "Radiology",
    ],
    status: "active",
  },
];

const SPECIALIST_NAMES = [
  "Dr. Rajesh Kulkarni", "Dr. Ananya Sharma", "Dr. Karthik Reddy", "Dr. Kavita Nair", "Dr. Arvind Deshmukh",
  "Dr. Sneha Iyer", "Dr. Naveen Kumar", "Dr. Deepa Menon", "Dr. Siddharth Rao", "Dr. Pooja Joshi",
  "Dr. Harish Babu", "Dr. Nisha Verma", "Dr. Prashanth Gowda", "Dr. Swati Chatterjee", "Dr. Venkat Rao",
  "Dr. Divya Krishnan", "Dr. Manoj Tiwari", "Dr. Rekha Shetty", "Dr. Sanjay Patel", "Dr. Bhavana Das",
  "Dr. Girish Gupta", "Dr. Radhika Prasad", "Dr. Mahesh Naidu", "Dr. Shalini Kapoor", "Dr. Ramesh Pillai",
  "Dr. Pallavi Kulkarni", "Dr. Aditya Sinha", "Dr. Jyothi Reddy", "Dr. Ashok Mehta", "Dr. Tanvi Desai",
  "Dr. Raghavendra Rao", "Dr. Madhavi Latha", "Dr. Vikas Sharma", "Dr. Archana Nair", "Dr. Srinath Murthy",
  "Dr. Geetha Subramanian", "Dr. Pankaj Jain", "Dr. Haritha Menon", "Dr. Chetan Rao", "Dr. Vandana Iyer",
  "Dr. Vivek Bansal", "Dr. Keerthi Reddy", "Dr. Prakash Hegde", "Dr. Smita Pawar", "Dr. Gopal Krishna",
  "Dr. Revathi Narayanan", "Dr. Nikhil Kapoor", "Dr. Padma Rao", "Dr. Subhash Verma", "Dr. Lavanya Devi",
  "Dr. Sameer Khan", "Dr. Nandini Bhat", "Dr. Sudhir Joshi", "Dr. Shreya Kulkarni", "Dr. Kiran Kumar",
  "Dr. Anitha Raj", "Dr. Tarun Malhotra", "Dr. Vasudha Rao", "Dr. Balaji Sundaram", "Dr. Ritika Sen",
  "Dr. Murali Mohan", "Dr. Bhargavi Nair", "Dr. Hemant Deshpande", "Dr. Aishwarya Menon", "Dr. Rakesh Yadav",
  "Dr. Sunita Reddy", "Dr. Vishal Aggarwal", "Dr. Soumya Krishnan", "Dr. Rameshwar Prasad", "Dr. Meenakshi Iyer",
  "Dr. Sandeep Gill", "Dr. Pravallika Rao", "Dr. Gaurav Verma", "Dr. Kalpana Shetty", "Dr. Arunachalam S.",
  "Dr. Aparna Joshi", "Dr. Yogesh Tiwari", "Dr. Shobha Nair", "Dr. Deepak Mishra", "Dr. Vidya Venkat",
  "Dr. Kishore Kumar", "Dr. Chitra Balasubramanian", "Dr. Manish Gupta", "Dr. Gayathri Rao", "Dr. Raghu Ram",
  "Dr. Preeti Sharma", "Dr. Jagdish Patel", "Dr. Malini Das", "Dr. Surya Prakash", "Dr. Rohini Kulkarni",
  "Dr. Ajay Khanna", "Dr. Lakshmi Narayanan", "Dr. Amitabh Roy", "Dr. Sowjanya Reddy", "Dr. Vinod Menon",
  "Dr. Neha Choudhary", "Dr. Prasad Babu", "Dr. Indu Nair", "Dr. Satish Hegde", "Dr. Meghna Kapoor",
];

const COUNCIL_BY_STATE = {
  TS: "Telangana State Medical Council",
  AP: "Andhra Pradesh Medical Council",
  KA: "Karnataka Medical Council",
  TN: "Tamil Nadu Medical Council",
};

const LANG_BY_CITY = {
  Hyderabad: ["English", "Telugu", "Hindi"],
  Secunderabad: ["English", "Telugu", "Hindi"],
  Warangal: ["English", "Telugu", "Hindi"],
  Vijayawada: ["English", "Telugu"],
  Visakhapatnam: ["English", "Telugu", "Hindi"],
  Bengaluru: ["English", "Kannada", "Hindi"],
  Chennai: ["English", "Tamil", "Hindi"],
};

const QUAL_BY_DEPT = {
  "General Medicine": ["MBBS", "MD (General Medicine)"],
  Cardiology: ["MBBS", "MD", "DM (Cardiology)"],
  Endocrinology: ["MBBS", "MD", "DM (Endocrinology)"],
  Neurology: ["MBBS", "MD", "DM (Neurology)"],
  Orthopaedics: ["MBBS", "MS (Orthopaedics)"],
  Paediatrics: ["MBBS", "MD (Paediatrics)"],
  "Gynaecology & Obstetrics": ["MBBS", "MS (OBG)"],
  Dermatology: ["MBBS", "MD (Dermatology)"],
  Pulmonology: ["MBBS", "MD (Pulmonary Medicine)"],
  Radiology: ["MBBS", "MD (Radiodiagnosis)"],
  Gastroenterology: ["MBBS", "MD", "DM (Gastroenterology)"],
  Nephrology: ["MBBS", "MD", "DM (Nephrology)"],
  ENT: ["MBBS", "MS (ENT)"],
  Ophthalmology: ["MBBS", "MS (Ophthalmology)"],
  Urology: ["MBBS", "MS", "MCh (Urology)"],
  Oncology: ["MBBS", "MD", "DM (Oncology)"],
  Psychiatry: ["MBBS", "MD (Psychiatry)"],
  Emergency: ["MBBS", "MD (Emergency Medicine)"],
};

const SLOTS = [
  "Mon–Fri, 09:00–13:00",
  "Mon–Sat, 10:00–14:00",
  "Tue, Thu, Sat, 09:30–13:30",
  "Mon, Wed, Fri, 14:00–18:00",
  "Mon–Fri, 11:00–16:00",
  "Mon–Sat, 08:30–12:30",
];

export function buildSpecialistsForHospital(hospital, hospitalIndex, existingCount = 0) {
  const needed = Math.max(0, 10 - existingCount);
  if (needed === 0) return [];
  const stateCode = (hospital.regNo || "TS").split("/")[0] || "TS";
  const council = COUNCIL_BY_STATE[stateCode] || "National Medical Commission";
  const languages = LANG_BY_CITY[hospital.city] || ["English", "Hindi"];
  const depts = Array.isArray(hospital.departments) && hospital.departments.length
    ? hospital.departments
    : ["General Medicine", "Cardiology", "Endocrinology", "Neurology", "Orthopaedics", "Paediatrics", "Dermatology", "Pulmonology", "Radiology", "Gastroenterology"];

  const out = [];
  for (let i = 0; i < needed; i += 1) {
    const slotIdx = existingCount + i;
    const globalIdx = (hospitalIndex * 10 + slotIdx) % SPECIALIST_NAMES.length;
    const name = SPECIALIST_NAMES[globalIdx];
    const department = depts[slotIdx % depts.length];
    const regNum = 42000 + hospitalIndex * 120 + slotIdx * 7;
    const phoneSuffix = String(31000 + hospitalIndex * 100 + slotIdx).padStart(5, "0");
    out.push({
      name,
      phone: `98490 ${phoneSuffix}`,
      hospitalId: hospital.id,
      hospitalIds: [hospital.id],
      department,
      qualifications: QUAL_BY_DEPT[department] || ["MBBS", "MD"],
      medicalRegNo: `${stateCode}MC/${regNum}`,
      council,
      languages,
      experienceYears: 6 + ((hospitalIndex * 3 + slotIdx * 2) % 18),
      bio: `Senior specialist in ${department.toLowerCase()} at ${hospital.name}, ${hospital.city}.`,
      availability: SLOTS[(hospitalIndex + slotIdx) % SLOTS.length],
      status: "verified",
    });
  }
  return out;
}
