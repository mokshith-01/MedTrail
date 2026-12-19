import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, FileUp, Sparkles, Trash2, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { createLabReport, getHospitals } from "@/lib/api";
import { Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/records/add")({
  head: () => ({ meta: [{ title: "Add a record — Meditrail" }] }),
  component: AddRecordPage,
});

const TEMPLATES = {
  hba1c: {
    label: "HbA1c",
    category: "blood",
    title: "HbA1c",
    tests: [{ name: "HbA1c", value: "8.6", unit: "%", refLow: 4, refHigh: 5.6, flag: "high" }],
  },
  cbc: {
    label: "Complete blood count",
    category: "blood",
    title: "Complete Blood Count",
    tests: [
      { name: "Haemoglobin", value: "13.1", unit: "g/dL", refLow: 13, refHigh: 17, flag: "normal" },
      { name: "WBC", value: "8100", unit: "/µL", refLow: 4000, refHigh: 11000, flag: "normal" },
      { name: "Platelets", value: "225000", unit: "/µL", refLow: 150000, refHigh: 410000, flag: "normal" },
    ],
  },
  lipid: {
    label: "Lipid profile",
    category: "blood",
    title: "Lipid Profile",
    tests: [
      { name: "Total cholesterol", value: "192", unit: "mg/dL", refLow: 125, refHigh: 200, flag: "normal" },
      { name: "LDL cholesterol", value: "118", unit: "mg/dL", refLow: 50, refHigh: 100, flag: "high" },
      { name: "HDL cholesterol", value: "41", unit: "mg/dL", refLow: 40, refHigh: 60, flag: "normal" },
      { name: "Triglycerides", value: "164", unit: "mg/dL", refLow: 50, refHigh: 150, flag: "high" },
    ],
  },
  kidney: {
    label: "Kidney function",
    category: "blood",
    title: "Renal Function Test",
    tests: [
      { name: "Creatinine", value: "1.2", unit: "mg/dL", refLow: 0.7, refHigh: 1.2, flag: "normal" },
      { name: "Urea", value: "34", unit: "mg/dL", refLow: 15, refHigh: 40, flag: "normal" },
    ],
  },
  thyroid: {
    label: "Thyroid profile",
    category: "blood",
    title: "Thyroid Profile",
    tests: [
      { name: "TSH", value: "4.8", unit: "mIU/L", refLow: 0.4, refHigh: 4.5, flag: "high" },
      { name: "Free T4", value: "1.1", unit: "ng/dL", refLow: 0.8, refHigh: 1.8, flag: "normal" },
    ],
  },
  xray: {
    label: "X-ray",
    category: "imaging",
    title: "Chest X-ray",
    findingsText: "Lung fields clear. No focal consolidation or effusion. Cardiac silhouette normal.",
    tests: [],
  },
  ecg: {
    label: "ECG",
    category: "cardiac",
    title: "ECG",
    findingsText: "Normal sinus rhythm at 74/min. No ST-T changes.",
    tests: [],
  },
  prescription: {
    label: "Prescription photo",
    category: "other",
    title: "Prescription (photo)",
    findingsText: "Handwritten prescription photographed by the patient.",
    tests: [],
  },
};

function detectTemplate(filename = "") {
  const f = filename.toLowerCase();
  if (f.includes("hba1c") || f.includes("a1c")) return "hba1c";
  if (f.includes("lipid")) return "lipid";
  if (f.includes("kidney") || f.includes("renal")) return "kidney";
  if (f.includes("thyroid") || f.includes("tsh")) return "thyroid";
  if (f.includes("xray") || f.includes("x-ray") || f.includes("chest")) return "xray";
  if (f.includes("ecg") || f.includes("ekg")) return "ecg";
  if (f.includes("rx") || f.includes("prescription")) return "prescription";
  return "cbc";
}

function flagFor(value, low, high) {
  const num = Number(value);
  if (Number.isNaN(num)) return "normal";
  if (high !== "" && num > Number(high) * 1.6) return "critical";
  if (high !== "" && num > Number(high)) return "high";
  if (low !== "" && num < Number(low)) return "low";
  return "normal";
}

function AddRecordPage() {
  const { patient, actor } = usePatient();
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [step, setStep] = useState("file");
  const [fileName, setFileName] = useState("");
  const [fileKey, setFileKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [template, setTemplate] = useState("cbc");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("blood");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hospitalId, setHospitalId] = useState("");
  const [findings, setFindings] = useState("");
  const [rows, setRows] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getHospitals().then(setHospitals).catch(() => {});
  }, []);

  const pickFile = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Please choose a file under 5 MB");
      return;
    }
    setFileName(file.name);
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setFileKey(file_uri);
    } catch {
      toast.error("Upload failed. You can still type the values by hand.");
    } finally {
      setUploading(false);
    }
    setTemplate(detectTemplate(file.name));
    setStep("extract");
  };

  const runExtraction = () => {
    const tpl = TEMPLATES[template];
    setStep("reading");
    window.setTimeout(() => {
      setTitle(tpl.title);
      setCategory(tpl.category);
      setFindings(tpl.findingsText || "");
      setRows((tpl.tests || []).map((t) => ({ ...t })));
      setStep("review");
    }, 1500);
  };

  const updateRow = (index, patch) => {
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== index) return r;
        const next = { ...r, ...patch };
        next.flag = flagFor(next.value, next.refLow, next.refHigh);
        return next;
      }),
    );
  };

  const save = async () => {
    if (!title.trim()) {
      toast.error("Give the report a title");
      return;
    }
    setSaving(true);
    try {
      await createLabReport({
        patientId: patient.id,
        hospitalId: hospitalId || null,
        date: new Date(`${date}T09:00:00`).toISOString(),
        category,
        title,
        tests: rows.filter((r) => r.name.trim()),
        findingsText: findings,
        fileKey,
        source: "patient-uploaded",
        verified: false,
      });
      toast.success("Added to your timeline");
      navigate({ to: "/p/records" });
    } catch {
      toast.error("Could not save the report");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Add a record"
        subtitle="Upload a photo or PDF. Meditrail reads it into structured values you can confirm."
        actions={<Pill tone="orange">Simulated extraction (demo)</Pill>}
      />

      {step === "file" && (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className="surface flex flex-col items-center justify-center border-dashed px-6 py-14 text-center"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal">
              <FileUp className="h-6 w-6" />
            </span>
            <p className="mt-4 text-[15px] font-semibold text-ink">Drop a report here</p>
            <p className="mt-1 text-[12.5px] text-ink-500">PDF, JPG or PNG · up to 5 MB</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => fileInput.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white"
              >
                <Upload className="h-4 w-4" /> Choose a file
              </button>
              <button
                onClick={() => fileInput.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-[13px] font-semibold text-ink-700"
              >
                <Camera className="h-4 w-4" /> Use camera
              </button>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,image/png,image/jpeg"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            {uploading && <Loader label="Uploading securely…" />}
            <p className="mt-6 max-w-[42ch] text-[11px] leading-relaxed text-ink-500">
              Files are stored privately (only you and doctors you consent to can open them).
            </p>
          </div>

          <SectionCard title="Or type it in" subtitle="No file? Enter the values yourself.">
            <p className="text-[12.5px] leading-relaxed text-ink-500">
              You can skip the upload and fill a blank structured form instead. It is saved as a
              patient-entered record and marked unverified.
            </p>
            <button
              onClick={() => {
                setTemplate("hba1c");
                setTitle("");
                setFindings("");
                setRows([{ name: "", value: "", unit: "", refLow: "", refHigh: "", flag: "normal" }]);
                setStep("review");
              }}
              className="mt-4 w-full rounded-xl border border-teal/30 px-4 py-2.5 text-[13px] font-semibold text-teal"
            >
              Enter values manually
            </button>
          </SectionCard>
        </div>
      )}

      {step === "extract" && (
        <SectionCard title="What kind of report is this?" subtitle={fileName}>
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
          >
            {Object.entries(TEMPLATES).map(([key, tpl]) => (
              <option key={key} value={key}>
                {tpl.label}
              </option>
            ))}
          </select>
          <button
            onClick={runExtraction}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white"
          >
            <Sparkles className="h-4 w-4" /> Read this report
          </button>
          <p className="mt-3 text-[11px] text-ink-500">
            Extraction is simulated in this prototype. A real version would use OCR and a clinical
            language model, with the same confirm step.
          </p>
        </SectionCard>
      )}

      {step === "reading" && (
        <div className="surface flex flex-col items-center justify-center px-6 py-20 text-center">
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          <p className="mt-5 text-[15px] font-semibold text-ink">Reading your report…</p>
          <p className="mt-1 text-[12px] text-ink-500">Finding test names, values and units</p>
        </div>
      )}

      {step === "review" && (
        <div className="space-y-4">
          <SectionCard title="Check the details" subtitle="Nothing is saved until you confirm.">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Report title">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
                />
              </Field>
              <Field label="Date">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
                />
              </Field>
              <Field label="Hospital">
                <select
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
                >
                  <option value="">Not a hospital report</option>
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Category">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
                >
                  {["blood", "urine", "imaging", "cardiac", "other"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </SectionCard>

          <SectionCard
            title="Structured values"
            subtitle="Edit anything that looks wrong"
            action={
              <button
                onClick={() =>
                  setRows((r) => [
                    ...r,
                    { name: "", value: "", unit: "", refLow: "", refHigh: "", flag: "normal" },
                  ])
                }
                className="text-[12px] font-semibold text-teal"
              >
                + Add row
              </button>
            }
          >
            <div className="space-y-2">
              {rows.map((row, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-border p-2.5 sm:grid-cols-6">
                  <input
                    value={row.name}
                    onChange={(e) => updateRow(i, { name: e.target.value })}
                    placeholder="Test"
                    className="col-span-2 rounded-lg border border-border bg-background px-2 py-1.5 text-[12px] outline-none focus:border-teal sm:col-span-2"
                  />
                  <input
                    value={row.value}
                    onChange={(e) => updateRow(i, { value: e.target.value })}
                    placeholder="Value"
                    className="rounded-lg border border-border bg-background px-2 py-1.5 text-[12px] num outline-none focus:border-teal"
                  />
                  <input
                    value={row.unit}
                    onChange={(e) => updateRow(i, { unit: e.target.value })}
                    placeholder="Unit"
                    className="rounded-lg border border-border bg-background px-2 py-1.5 text-[12px] outline-none focus:border-teal"
                  />
                  <input
                    value={row.refLow}
                    onChange={(e) => updateRow(i, { refLow: e.target.value })}
                    placeholder="Low"
                    className="rounded-lg border border-border bg-background px-2 py-1.5 text-[12px] num outline-none focus:border-teal"
                  />
                  <div className="flex items-center gap-1">
                    <input
                      value={row.refHigh}
                      onChange={(e) => updateRow(i, { refHigh: e.target.value })}
                      placeholder="High"
                      className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[12px] num outline-none focus:border-teal"
                    />
                    <button
                      onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))}
                      className="rounded-lg p-1.5 text-ink-500 hover:text-critical"
                      aria-label="Remove row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span
                    className={cn(
                      "col-span-2 text-[10.5px] font-semibold uppercase tracking-wide sm:col-span-6",
                      row.flag === "normal" ? "text-teal" : row.flag === "critical" ? "text-critical" : "text-ink-500",
                    )}
                  >
                    Flag: {row.flag}
                  </span>
                </div>
              ))}
            </div>

            <Field label="Findings / notes" className="mt-3">
              <textarea
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
              />
            </Field>
          </SectionCard>

          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={saving}
              className="flex-1 rounded-xl bg-teal px-4 py-3 text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Confirm and save"}
            </button>
            <button
              onClick={() => setStep("file")}
              className="rounded-xl border border-border px-4 py-3 text-[13px] font-semibold text-ink-700"
            >
              Back
            </button>
          </div>
          <p className="text-center text-[11px] text-ink-500">
            Saved as <span className="font-semibold">unverified, uploaded by {actor.label}</span>.
            Doctors can mark it reviewed.
          </p>
        </div>
      )}
    </div>
  );
}

function Field({ label, children, className }) {
  return (
    <label className={cn("block", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-500">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}