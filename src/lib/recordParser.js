// Client-side medical document analysis engine.
// Runs entirely in the browser using pdfjs-dist (PDF text layer + canvas render fallback)
// and tesseract.js (OCR on preprocessed images). Never sends file bytes to external APIs.

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_EXT = /\.(jpe?g|png|webp|pdf)$/i;
export const MAX_FILE_BYTES = 15 * 1024 * 1024;

export function validateRecordFile(file) {
  if (!file) return { ok: false, reason: "type" };
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  const typeOk = ALLOWED_TYPES.has((file.type || "").toLowerCase()) || ALLOWED_EXT.test(file.name || "");
  if (!typeOk) return { ok: false, reason: "type" };
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: "size" };
  return { ok: true, isPdf };
}

// Built-in dictionary of 68 common clinical laboratory tests with aliases, default units and reference ranges.
export const LAB_DICTIONARY = [
  { name: "Haemoglobin", aliases: ["hemoglobin", "haemoglobin", "hgb", "hb"], unit: "g/dL", low: 12.0, high: 17.0, critLow: 7.0, critHigh: 20.0 },
  { name: "WBC", aliases: ["total wbc", "wbc count", "wbc", "total leukocyte count", "tlc", "white blood cell"], unit: "/µL", low: 4000, high: 11000, critLow: 2000, critHigh: 25000 },
  { name: "RBC", aliases: ["rbc count", "rbc", "red blood cell"], unit: "M/µL", low: 4.2, high: 5.9, critLow: 2.5, critHigh: 7.0 },
  { name: "Platelets", aliases: ["platelet count", "platelets", "plt"], unit: "/µL", low: 150000, high: 410000, critLow: 50000, critHigh: 1000000 },
  { name: "PCV / Haematocrit", aliases: ["pcv", "hematocrit", "haematocrit", "hct", "packed cell volume"], unit: "%", low: 36, high: 50, critLow: 20, critHigh: 60 },
  { name: "MCV", aliases: ["mcv", "mean corpuscular volume"], unit: "fL", low: 80, high: 100 },
  { name: "MCH", aliases: ["mch", "mean corpuscular hemoglobin"], unit: "pg", low: 27, high: 33 },
  { name: "MCHC", aliases: ["mchc"], unit: "g/dL", low: 32, high: 36 },
  { name: "RDW", aliases: ["rdw-cv", "rdw"], unit: "%", low: 11.5, high: 14.5 },
  { name: "Neutrophils", aliases: ["neutrophils", "polymorphs"], unit: "%", low: 40, high: 75 },
  { name: "Lymphocytes", aliases: ["lymphocytes"], unit: "%", low: 20, high: 45 },
  { name: "Eosinophils", aliases: ["eosinophils"], unit: "%", low: 1, high: 6 },
  { name: "Monocytes", aliases: ["monocytes"], unit: "%", low: 2, high: 10 },
  { name: "Basophils", aliases: ["basophils"], unit: "%", low: 0, high: 1 },
  { name: "ESR", aliases: ["esr", "erythrocyte sedimentation rate"], unit: "mm/hr", low: 0, high: 20 },
  { name: "HbA1c", aliases: ["hba1c", "hb a1c", "glycated hemoglobin", "glycosylated hemoglobin", "a1c"], unit: "%", low: 4.0, high: 5.6, critHigh: 9.0 },
  { name: "Fasting glucose", aliases: ["fasting blood sugar", "fasting glucose", "fbs", "fpg", "glucose fasting"], unit: "mg/dL", low: 70, high: 100, critLow: 50, critHigh: 300 },
  { name: "Post-prandial glucose", aliases: ["ppbs", "post prandial glucose", "post-prandial blood sugar", "glucose pp"], unit: "mg/dL", low: 70, high: 140, critHigh: 350 },
  { name: "Random glucose", aliases: ["rbs", "random blood sugar", "random glucose"], unit: "mg/dL", low: 70, high: 140, critLow: 50, critHigh: 400 },
  { name: "Fasting insulin", aliases: ["fasting insulin", "insulin fasting"], unit: "µIU/mL", low: 2.6, high: 24.9 },
  { name: "Total cholesterol", aliases: ["total cholesterol", "cholesterol total", "serum cholesterol", "cholesterol"], unit: "mg/dL", low: 125, high: 200, critHigh: 300 },
  { name: "LDL cholesterol", aliases: ["ldl cholesterol", "ldl-c", "ldl"], unit: "mg/dL", low: 0, high: 100, critHigh: 190 },
  { name: "HDL cholesterol", aliases: ["hdl cholesterol", "hdl-c", "hdl"], unit: "mg/dL", low: 40, high: 60 },
  { name: "VLDL cholesterol", aliases: ["vldl cholesterol", "vldl"], unit: "mg/dL", low: 5, high: 30 },
  { name: "Triglycerides", aliases: ["triglycerides", "tg", "trigs"], unit: "mg/dL", low: 0, high: 150, critHigh: 500 },
  { name: "Non-HDL cholesterol", aliases: ["non-hdl cholesterol", "non hdl"], unit: "mg/dL", low: 0, high: 130 },
  { name: "Creatinine", aliases: ["serum creatinine", "creatinine", "creat"], unit: "mg/dL", low: 0.7, high: 1.2, critHigh: 4.0 },
  { name: "Urea", aliases: ["blood urea", "serum urea", "urea"], unit: "mg/dL", low: 15, high: 40, critHigh: 100 },
  { name: "BUN", aliases: ["blood urea nitrogen", "bun"], unit: "mg/dL", low: 7, high: 20, critHigh: 60 },
  { name: "Uric acid", aliases: ["uric acid", "serum uric acid"], unit: "mg/dL", low: 3.5, high: 7.2 },
  { name: "eGFR", aliases: ["egfr", "estimated gfr"], unit: "mL/min/1.73m²", low: 90, high: 120, critLow: 30 },
  { name: "Urine albumin / creatinine ratio", aliases: ["uacr", "acr", "albumin creatinine ratio", "microalbumin"], unit: "mg/g", low: 0, high: 30, critHigh: 300 },
  { name: "Sodium", aliases: ["sodium", "na+", "na"], unit: "mmol/L", low: 136, high: 145, critLow: 125, critHigh: 155 },
  { name: "Potassium", aliases: ["potassium", "k+"], unit: "mmol/L", low: 3.5, high: 5.1, critLow: 2.8, critHigh: 6.0 },
  { name: "Chloride", aliases: ["chloride", "cl-"], unit: "mmol/L", low: 98, high: 107 },
  { name: "Bicarbonate", aliases: ["bicarbonate", "hco3"], unit: "mmol/L", low: 22, high: 29 },
  { name: "Calcium", aliases: ["serum calcium", "calcium total", "calcium"], unit: "mg/dL", low: 8.5, high: 10.5, critLow: 7.0, critHigh: 12.5 },
  { name: "Magnesium", aliases: ["magnesium", "mg"], unit: "mg/dL", low: 1.7, high: 2.4 },
  { name: "Phosphorus", aliases: ["phosphorus", "phosphate"], unit: "mg/dL", low: 2.5, high: 4.5 },
  { name: "Total bilirubin", aliases: ["total bilirubin", "bilirubin total", "bilirubin"], unit: "mg/dL", low: 0.2, high: 1.2, critHigh: 10.0 },
  { name: "Direct bilirubin", aliases: ["direct bilirubin", "conjugated bilirubin", "bilirubin direct"], unit: "mg/dL", low: 0.0, high: 0.3 },
  { name: "Indirect bilirubin", aliases: ["indirect bilirubin", "unconjugated bilirubin"], unit: "mg/dL", low: 0.2, high: 0.9 },
  { name: "AST (SGOT)", aliases: ["sgot", "ast", "aspartate aminotransferase"], unit: "U/L", low: 10, high: 40, critHigh: 400 },
  { name: "ALT (SGPT)", aliases: ["sgpt", "alt", "alanine aminotransferase"], unit: "U/L", low: 7, high: 45, critHigh: 400 },
  { name: "ALP", aliases: ["alkaline phosphatase", "alp"], unit: "U/L", low: 40, high: 129 },
  { name: "GGT", aliases: ["gamma gt", "ggt"], unit: "U/L", low: 8, high: 61 },
  { name: "Total protein", aliases: ["total protein", "serum protein"], unit: "g/dL", low: 6.4, high: 8.3 },
  { name: "Albumin", aliases: ["serum albumin", "albumin"], unit: "g/dL", low: 3.5, high: 5.0, critLow: 2.0 },
  { name: "Globulin", aliases: ["globulin"], unit: "g/dL", low: 2.0, high: 3.5 },
  { name: "A/G ratio", aliases: ["a/g ratio", "albumin globulin ratio"], unit: "", low: 1.0, high: 2.2 },
  { name: "TSH", aliases: ["tsh", "thyroid stimulating hormone"], unit: "mIU/L", low: 0.4, high: 4.5, critLow: 0.05, critHigh: 20.0 },
  { name: "Total T3", aliases: ["total t3", "triiodothyronine", "t3"], unit: "ng/dL", low: 80, high: 200 },
  { name: "Free T3", aliases: ["free t3", "ft3"], unit: "pg/mL", low: 2.0, high: 4.4 },
  { name: "Total T4", aliases: ["total t4", "thyroxine", "t4"], unit: "µg/dL", low: 4.5, high: 12.0 },
  { name: "Free T4", aliases: ["free t4", "ft4"], unit: "ng/dL", low: 0.8, high: 1.8 },
  { name: "Vitamin D (25-OH)", aliases: ["vitamin d", "25-oh vitamin d", "25 hydroxy vitamin d", "vit d"], unit: "ng/mL", low: 30, high: 100, critLow: 10 },
  { name: "Vitamin B12", aliases: ["vitamin b12", "vit b12", "b12", "cobalamin"], unit: "pg/mL", low: 200, high: 900 },
  { name: "Folate", aliases: ["folate", "folic acid"], unit: "ng/mL", low: 3.0, high: 17.0 },
  { name: "Iron", aliases: ["serum iron", "iron"], unit: "µg/dL", low: 60, high: 170 },
  { name: "Ferritin", aliases: ["ferritin", "serum ferritin"], unit: "ng/mL", low: 24, high: 336 },
  { name: "TIBC", aliases: ["tibc", "total iron binding capacity"], unit: "µg/dL", low: 240, high: 450 },
  { name: "CRP", aliases: ["crp", "c-reactive protein", "hs-crp"], unit: "mg/L", low: 0, high: 5.0, critHigh: 100 },
  { name: "Troponin I", aliases: ["troponin i", "troponin-i", "hs-troponin", "troponin"], unit: "ng/mL", low: 0, high: 0.04, critHigh: 0.4 },
  { name: "BNP / NT-proBNP", aliases: ["nt-probnp", "probnp", "bnp"], unit: "pg/mL", low: 0, high: 125, critHigh: 900 },
  { name: "D-dimer", aliases: ["d-dimer", "d dimer"], unit: "ng/mL", low: 0, high: 500, critHigh: 2000 },
  { name: "PSA", aliases: ["psa", "prostate specific antigen"], unit: "ng/mL", low: 0, high: 4.0, critHigh: 10.0 },
  { name: "Amylase", aliases: ["serum amylase", "amylase"], unit: "U/L", low: 28, high: 100 },
  { name: "Lipase", aliases: ["serum lipase", "lipase"], unit: "U/L", low: 13, high: 60 },
  { name: "LDH", aliases: ["ldh", "lactate dehydrogenase"], unit: "U/L", low: 140, high: 280 },
  { name: "INR", aliases: ["inr", "pt/inr"], unit: "", low: 0.8, high: 1.2, critHigh: 4.5 },
  { name: "Urine pH", aliases: ["urine ph", "ph"], unit: "", low: 5.0, high: 8.0 },
];

const KNOWN_DRUGS = [
  "metformin", "glimepiride", "gliclazide", "sitagliptin", "empagliflozin", "dapagliflozin", "insulin",
  "amlodipine", "telmisartan", "losartan", "ramipril", "enalapril", "atenolol", "metoprolol", "bisoprolol",
  "atorvastatin", "rosuvastatin", "aspirin", "clopidogrel", "pantoprazole", "omeprazole", "rabeprazole",
  "esomeprazole", "paracetamol", "acetaminophen", "ibuprofen", "diclofenac", "amoxicillin", "azithromycin",
  "cefixime", "ciprofloxacin", "levofloxacin", "doxycycline", "metronidazole", "levothyroxine", "salbutamol",
  "montelukast", "cetirizine", "levocetirizine", "fexofenadine", "vitamin d3", "cholecalciferol", "calcium",
  "iron", "folic acid", "prednisolone", "budesonide", "furosemide", "torsemide", "spironolactone",
];

export function computeFlag(value, low, high, dictEntry = null) {
  const num = Number(String(value).replace(/,/g, "").replace(/[^0-9.-]/g, ""));
  if (Number.isNaN(num) || String(value).trim() === "") return "normal";
  const lo = low !== "" && low !== null && low !== undefined ? Number(low) : null;
  const hi = high !== "" && high !== null && high !== undefined ? Number(high) : null;
  if (dictEntry?.critLow !== undefined && num <= dictEntry.critLow) return "critical";
  if (dictEntry?.critHigh !== undefined && num >= dictEntry.critHigh) return "critical";
  if (hi !== null && !Number.isNaN(hi)) {
    if (num > hi * 1.5) return "critical";
    if (num > hi) return "high";
  }
  if (lo !== null && !Number.isNaN(lo)) {
    if (num < lo * 0.6) return "critical";
    if (num < lo) return "low";
  }
  return "normal";
}

function preprocessImageToCanvas(imgSource, maxWidth = 2200) {
  const w0 = imgSource.naturalWidth || imgSource.width || 1200;
  const h0 = imgSource.naturalHeight || imgSource.height || 1600;
  const scale = w0 < 900 ? Math.min(2, 1400 / Math.max(w0, 1)) : Math.min(1, maxWidth / Math.max(w0, 1));
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(imgSource, 0, 0, w, h);

  // Convert to greyscale and boost contrast for sharper OCR output.
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const contrast = 1.35;
  const intercept = 128 * (1 - contrast);
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const adj = Math.max(0, Math.min(255, lum * contrast + intercept));
    d[i] = adj;
    d[i + 1] = adj;
    d[i + 2] = adj;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

let cachedWorkerPromise = null;
let workerReady = false;

async function getOcrWorker(onProgress) {
  if (cachedWorkerPromise) return cachedWorkerPromise;
  onProgress?.({ stage: "engine-setup", progress: 10 });
  cachedWorkerPromise = (async () => {
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker("eng", 1, {
      logger: (m) => {
        if (m.status === "loading tesseract core" || m.status === "loading language traineddata") {
          onProgress?.({ stage: "engine-setup", progress: Math.round(10 + (m.progress || 0) * 35) });
        } else if (m.status === "recognizing text") {
          onProgress?.({ stage: "ocr", progress: Math.round(45 + (m.progress || 0) * 50) });
        }
      },
    });
    workerReady = true;
    return worker;
  })().catch((err) => {
    cachedWorkerPromise = null;
    throw err;
  });
  return cachedWorkerPromise;
}

export function isOcrEngineLoaded() {
  return workerReady;
}

async function runOcrOnCanvas(canvas, onProgress, pageIdx = 1, totalPages = 1) {
  const worker = await getOcrWorker(onProgress);
  onProgress?.({ stage: "ocr", page: pageIdx, total: totalPages, progress: 45 });
  const result = await worker.recognize(canvas);
  return {
    text: result?.data?.text || "",
    confidence: typeof result?.data?.confidence === "number" ? result.data.confidence : 70,
  };
}

async function extractPdf(file, onProgress) {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const totalPages = Math.min(pdf.numPages, 6);
  let fullText = "";
  let confSum = 0;
  let confCount = 0;
  let previewDataUrl = "";

  for (let p = 1; p <= totalPages; p += 1) {
    onProgress?.({ stage: "pdf", page: p, total: totalPages, progress: Math.round((p / totalPages) * 40) });
    const page = await pdf.getPage(p);

    // Render first page preview for the side-by-side review screen.
    const viewportPreview = page.getViewport({ scale: p === 1 ? 1.5 : 2.0 });
    const textContent = await page.getTextContent();
    const textLayer = textContent.items.map((it) => it.str).join(" ").replace(/\s+/g, " ").trim();

    if (p === 1) {
      const pCanvas = document.createElement("canvas");
      pCanvas.width = viewportPreview.width;
      pCanvas.height = viewportPreview.height;
      await page.render({ canvasContext: pCanvas.getContext("2d"), viewport: viewportPreview }).promise;
      previewDataUrl = pCanvas.toDataURL("image/png");
    }

    if (textLayer.length >= 40) {
      // Preserve line breaks loosely using Y coordinates.
      const lines = [];
      let currentY = null;
      let buf = [];
      for (const item of textContent.items) {
        const y = Math.round(item.transform?.[5] ?? 0);
        if (currentY === null || Math.abs(y - currentY) > 6) {
          if (buf.length) lines.push(buf.join(" "));
          buf = [item.str];
          currentY = y;
        } else {
          buf.push(item.str);
        }
      }
      if (buf.length) lines.push(buf.join(" "));
      fullText += `${lines.join("\n")}\n`;
      confSum += 95;
      confCount += 1;
    } else {
      // Scanned PDF page: render to image and OCR it.
      const hiVp = page.getViewport({ scale: 2.0 });
      const rawCanvas = document.createElement("canvas");
      rawCanvas.width = hiVp.width;
      rawCanvas.height = hiVp.height;
      await page.render({ canvasContext: rawCanvas.getContext("2d"), viewport: hiVp }).promise;
      const pre = preprocessImageToCanvas(rawCanvas, 2200);
      const ocr = await runOcrOnCanvas(pre, onProgress, p, totalPages);
      fullText += `${ocr.text}\n`;
      confSum += ocr.confidence;
      confCount += 1;
    }
  }

  return {
    text: fullText.trim(),
    confidence: confCount ? Math.round(confSum / confCount) : 0,
    previewDataUrl,
  };
}

function parseDateFromText(text) {
  const patterns = [
    /(?:report\s*date|collected|date|dated|sample\s*date)[:\s-]*([0-3]?\d[\/\-.][0-1]?\d[\/\-.](?:19|20)\d{2})/i,
    /(?:report\s*date|collected|date|dated)[:\s-]*((?:19|20)\d{2}[\/\-.][0-1]?\d[\/\-.][0-3]?\d)/i,
    /(?:report\s*date|collected|date|dated)[:\s-]*([0-3]?\d\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s,]+(?:19|20)\d{2})/i,
    /\b([0-3]?\d[\/\-.][0-1]?\d[\/\-.](?:19|20)\d{2})\b/,
    /\b((?:19|20)\d{2}-[0-1]\d-[0-3]\d)\b/,
  ];

  const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };

  for (const re of patterns) {
    const m = text.match(re);
    if (!m?.[1]) continue;
    const raw = m[1].trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const dmy = raw.match(/^([0-3]?\d)[\/\-.]([0-1]?\d)[\/\-.]((?:19|20)\d{2})$/);
    if (dmy) {
      const dd = dmy[1].padStart(2, "0");
      const mm = dmy[2].padStart(2, "0");
      if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
        return `${dmy[3]}-${mm}-${dd}`;
      }
    }
    const ymd = raw.match(/^((?:19|20)\d{2})[\/\-.]([0-1]?\d)[\/\-.]([0-3]?\d)$/);
    if (ymd) return `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`;
    const word = raw.match(/^([0-3]?\d)\s+([a-z]+)[\s,]+((?:19|20)\d{2})$/i);
    if (word) {
      const mi = months[word[2].toLowerCase().slice(0, 4)] ?? months[word[2].toLowerCase().slice(0, 3)];
      if (mi !== undefined) {
        return `${word[3]}-${String(mi + 1).padStart(2, "0")}-${word[1].padStart(2, "0")}`;
      }
    }
  }
  return new Date().toISOString().slice(0, 10);
}

function parseFacilityName(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 15);
  for (const line of lines) {
    if (/(hospital|diagnostics?|laboratory|lab\b|clinic|pathology|medical\s*cent(re|er)|imaging|health\s*care)/i.test(line)) {
      if (line.length >= 4 && line.length <= 80) return line.replace(/[:|]+$/, "").trim();
    }
  }
  return "";
}

function parsePatientName(text) {
  const m = text.match(/(?:patient\s*name|pt\.?\s*name|name\s*of\s*patient|name)[:\s]+(?:mr\.?|mrs\.?|ms\.?|dr\.?|master)?\s*([A-Za-z][A-Za-z\s.]{2,40})/i);
  if (!m?.[1]) return "";
  return m[1].split(/\s{2,}|\b(?:age|sex|gender|id|uhid|date|dob|ref|mobile|phone)\b/i)[0].trim();
}

function parseLabTests(text, baseConfidence = 80) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const found = [];
  const seen = new Set();

  for (const line of lines) {
    const lower = line.toLowerCase();
    for (const entry of LAB_DICTIONARY) {
      if (seen.has(entry.name)) continue;
      const matchedAlias = entry.aliases.find((a) => {
        const esc = a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`(?:^|[^a-z])${esc}(?:[^a-z]|$)`, "i").test(lower);
      });
      if (!matchedAlias) continue;

      const idx = lower.indexOf(matchedAlias);
      const after = line.slice(idx + matchedAlias.length);
      const valMatch = after.match(/[:\s\-|]*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(g\/dL|mg\/dL|mmol\/L|mIU\/L|IU\/L|U\/L|ng\/mL|ng\/dL|pg\/mL|µg\/dL|ug\/dL|µIU\/mL|\/µL|\/uL|\/cumm|10\^3\/uL|M\/µL|%|fL|pg|mm\/hr|mg\/g|mL\/min\/1\.73m2|mL\/min)?/i);
      if (!valMatch) continue;

      const rawVal = valMatch[1].replace(/,/g, "");
      const numVal = Number(rawVal);
      if (Number.isNaN(numVal)) continue;

      // Extract printed reference range if present on the same line.
      const rangeMatch = after.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)/i);
      const refLow = rangeMatch ? Number(rangeMatch[1]) : entry.low;
      const refHigh = rangeMatch ? Number(rangeMatch[2]) : entry.high;
      const unit = valMatch[2] || entry.unit || "";

      const flag = computeFlag(rawVal, refLow, refHigh, entry);
      const lowConfidence = baseConfidence < 72 || !valMatch[2];
      seen.add(entry.name);
      found.push({
        name: entry.name,
        value: rawVal,
        unit,
        refLow: refLow !== undefined ? refLow : "",
        refHigh: refHigh !== undefined ? refHigh : "",
        flag,
        lowConfidence,
      });
    }
  }
  return found;
}

function parseMedications(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const meds = [];
  const seen = new Set();

  for (const line of lines) {
    const lower = line.toLowerCase();
    const rxPrefix = /^\s*(?:tab\.?|cap\.?|syr\.?|inj\.?|rx|tablet|capsule|syrup)\b/i.test(line);
    const known = KNOWN_DRUGS.find((d) => lower.includes(d));
    if (!known && !rxPrefix) continue;

    const doseMatch = line.match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|units?))/i);
    const freqMatch = line.match(/\b(OD|BD|BID|TDS|TID|QID|HS|SOS|PRN|1-0-1|1-1-1|1-0-0|0-0-1|0-1-0|once daily|twice daily|thrice daily)\b/i);
    const durMatch = line.match(/(?:for\s+)?(\d+)\s*(?:days?|d\b|weeks?|wks?)/i);

    const cleanName = known
      ? known.charAt(0).toUpperCase() + known.slice(1)
      : line.replace(/^\s*(?:tab\.?|cap\.?|syr\.?|inj\.?|rx)\s*/i, "").split(/\d/)[0].trim().slice(0, 40);
    if (!cleanName || seen.has(cleanName.toLowerCase())) continue;
    seen.add(cleanName.toLowerCase());

    const rawFreq = (freqMatch?.[1] || "OD").toUpperCase();
    const timesPerDay =
      rawFreq === "BD" || rawFreq === "BID" || rawFreq === "1-0-1" || rawFreq === "TWICE DAILY"
        ? 2
        : rawFreq === "TDS" || rawFreq === "TID" || rawFreq === "1-1-1" || rawFreq === "THRICE DAILY"
          ? 3
          : rawFreq === "QID"
            ? 4
            : rawFreq === "SOS" || rawFreq === "PRN"
              ? 0
              : 1;

    meds.push({
      name: cleanName,
      dose: doseMatch ? doseMatch[1] : "",
      frequency: rawFreq,
      timesPerDay,
      duration: durMatch ? durMatch[0] : "",
      instructions: line.slice(0, 90),
    });
  }
  return meds;
}

function parseFindingsImpression(text) {
  const findingsMatch = text.match(/findings?[:\s\-]*([\s\S]{10,600}?)(?=impression|conclusion|advice|comment|dr\.|reported|$)/i);
  const impressionMatch = text.match(/(?:impression|conclusion|opinion)[:\s\-]*([\s\S]{5,400}?)(?=advice|note|dr\.|reported|end of report|$)/i);
  const parts = [];
  if (findingsMatch?.[1]?.trim()) parts.push(`Findings: ${findingsMatch[1].replace(/\s+/g, " ").trim()}`);
  if (impressionMatch?.[1]?.trim()) parts.push(`Impression: ${impressionMatch[1].replace(/\s+/g, " ").trim()}`);
  return parts.join("\n\n");
}

function detectCategoryAndTitle(text, fileName, tests, meds) {
  const combined = `${fileName} ${text}`.toLowerCase();
  if (/\b(ecg|ekg|electrocardiogram|echocardiogram|echo\b|tmt)\b/.test(combined)) {
    return { category: "cardiac", title: /echo/.test(combined) ? "Echocardiogram" : "ECG Report" };
  }
  if (/\b(x-?ray|radiograph|ct\s*scan|mri\b|ultrasound|usg|sonography|mammogram|scan)\b/.test(combined)) {
    return {
      category: "imaging",
      title: /mri/.test(combined) ? "MRI Report" : /ct\s*scan|\bct\b/.test(combined) ? "CT Scan Report" : /x-?ray/.test(combined) ? "X-Ray Report" : "Imaging Report",
    };
  }
  if (/\b(urine|urinalysis|urine routine)\b/.test(combined)) {
    return { category: "urine", title: "Urine Analysis Report" };
  }
  if (meds.length > 0 && tests.length === 0) {
    return { category: "other", title: "Prescription" };
  }
  if (/hba1c/.test(combined) && tests.length <= 2) return { category: "blood", title: "HbA1c Report" };
  if (/lipid/.test(combined)) return { category: "blood", title: "Lipid Profile" };
  if (/thyroid|tsh/.test(combined)) return { category: "blood", title: "Thyroid Profile" };
  if (/renal|kidney|creatinine/.test(combined) && tests.some((t) => /creatinine/i.test(t.name))) {
    return { category: "blood", title: "Renal Function Test" };
  }
  if (/liver|lft|bilirubin/.test(combined)) return { category: "blood", title: "Liver Function Test" };
  if (/complete blood|cbc|haemoglobin|hemoglobin/.test(combined)) {
    return { category: "blood", title: "Complete Blood Count" };
  }
  if (tests.length > 0) return { category: "blood", title: "Laboratory Report" };
  return { category: "other", title: (fileName || "Medical Record").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") };
}

export async function analyzeRecordFile(file, onProgress) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  let text = "";
  let confidence = 0;
  let previewDataUrl = "";

  if (isPdf) {
    const pdfResult = await extractPdf(file, onProgress);
    text = pdfResult.text;
    confidence = pdfResult.confidence;
    previewDataUrl = pdfResult.previewDataUrl;
  } else {
    previewDataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("read-error"));
      reader.readAsDataURL(file);
    });
    const img = await loadImageElement(previewDataUrl);
    const canvas = preprocessImageToCanvas(img, 2200);
    const ocr = await runOcrOnCanvas(canvas, onProgress, 1, 1);
    text = ocr.text;
    confidence = ocr.confidence;
  }

  onProgress?.({ stage: "parsing", progress: 98 });

  const date = parseDateFromText(text);
  const detectedHospital = parseFacilityName(text);
  const detectedPatientName = parsePatientName(text);
  const tests = parseLabTests(text, confidence);
  const medications = parseMedications(text);
  const findingsText = parseFindingsImpression(text);
  const { category, title } = detectCategoryAndTitle(text, file.name, tests, medications);
  const nothingFound = tests.length === 0 && medications.length === 0 && !findingsText;

  return {
    fileName: file.name,
    fileType: file.type || (isPdf ? "application/pdf" : "image/png"),
    isPdf,
    previewDataUrl,
    rawText: text,
    confidence: Math.round(confidence),
    date,
    detectedHospital,
    detectedPatientName,
    category,
    title,
    tests,
    medications,
    findingsText,
    nothingFound,
  };
}
