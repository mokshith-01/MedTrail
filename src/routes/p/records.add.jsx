import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Camera,
  Check,
  Cpu,
  FileText,
  FileUp,
  Pill as PillIcon,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { addMedication, createHospital, createLabReport, getHospitals } from "@/lib/api";
import { useT } from "@/lib/i18n";
import {
  analyzeRecordFile,
  computeFlag,
  isOcrEngineLoaded,
  validateRecordFile,
} from "@/lib/recordParser";
import HospitalMultiSelect from "@/components/common/HospitalMultiSelect";
import { HospitalFormModal } from "@/components/common/EditHistoryControls";
import { FlagBadge, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/records/add")({
  head: () => ({ meta: [{ title: "Add a record — Meditrail" }] }),
  component: AddRecordPage,
});

function AddRecordPage() {
  const { patient, actor } = usePatient();
  const navigate = useNavigate();
  const t = useT();
  const fileInput = useRef(null);
  const cameraInput = useRef(null);

  const [step, setStep] = useState("upload");
  const [dragOver, setDragOver] = useState(false);
  const [hospitals, setHospitals] = useState([]);
  const [addHospitalOpen, setAddHospitalOpen] = useState(false);
  const [uploadErrors, setUploadErrors] = useState([]);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [drafts, setDrafts] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [saving, setSaving] = useState(false);
  const [addedMeds, setAddedMeds] = useState({});

  useEffect(() => {
    getHospitals().then(setHospitals).catch(() => {});
  }, []);

  const makeBlankDraft = (file = null, previewDataUrl = "", rawText = "", nothingFound = false) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fileName: file?.name || "",
    fileType: file?.type || "",
    isPdf: file?.type === "application/pdf" || /\.pdf$/i.test(file?.name || ""),
    fileKey: "",
    previewDataUrl,
    rawText,
    detectedHospital: "",
    detectedPatientName: "",
    title: file ? file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") : "",
    category: "blood",
    date: new Date().toISOString().slice(0, 10),
    hospitalId: "",
    findingsText: "",
    rows: [{ name: "", value: "", unit: "", refLow: "", refHigh: "", flag: "normal", lowConfidence: false }],
    medications: [],
    nothingFound,
    confidence: 100,
  });

  const handleFiles = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const valid = [];
    const errs = [];
    for (const file of incoming) {
      const check = validateRecordFile(file);
      if (!check.ok) {
        errs.push(
          `${file.name}: ${check.reason === "size" ? t("upload_err_size") : t("upload_err_type")}`,
        );
      } else {
        valid.push(file);
      }
    }
    setUploadErrors(errs);
    if (!valid.length) return;

    setStep("processing");
    setProgress(5);
    setStatusMsg(isOcrEngineLoaded() ? t("upload_processing_file") : t("upload_first_time_setup"));

    const results = [];
    for (let i = 0; i < valid.length; i += 1) {
      const file = valid[i];
      const basePct = Math.round((i / valid.length) * 100);
      const span = 100 / valid.length;

      let fileKey = "";
      try {
        const res = await base44.integrations.Core.UploadPrivateFile({ file });
        fileKey = res?.file_uri || "";
      } catch {
        // Keep local preview available even if remote upload service is unreachable.
        fileKey = "";
      }

      try {
        const parsed = await analyzeRecordFile(file, (info) => {
          const pct = Math.min(99, Math.round(basePct + ((info.progress || 0) / 100) * span));
          setProgress(pct);
          if (info.stage === "engine-setup") {
            setStatusMsg(t("upload_first_time_setup"));
          } else if (info.stage === "pdf") {
            setStatusMsg(t("upload_rendering_pdf"));
          } else if (info.stage === "ocr") {
            setStatusMsg(
              info.total > 1
                ? t("upload_ocr_page", { page: info.page || 1, total: info.total })
                : t("upload_processing_file"),
            );
          } else {
            setStatusMsg(t("upload_processing_file"));
          }
        });

        // Match detected hospital name against known hospitals list.
        let matchedHospitalId = "";
        if (parsed.detectedHospital) {
          const hit = hospitals.find((h) =>
            h.name.toLowerCase().includes(parsed.detectedHospital.toLowerCase().slice(0, 12)),
          );
          if (hit) matchedHospitalId = hit.id;
        }

        results.push({
          id: `${Date.now()}-${i}`,
          fileName: parsed.fileName,
          fileType: parsed.fileType,
          isPdf: parsed.isPdf,
          fileKey,
          previewDataUrl: parsed.previewDataUrl,
          rawText: parsed.rawText,
          detectedHospital: parsed.detectedHospital,
          detectedPatientName: parsed.detectedPatientName,
          title: parsed.title,
          category: parsed.category,
          date: parsed.date,
          hospitalId: matchedHospitalId,
          findingsText: parsed.findingsText,
          rows: parsed.tests.length
            ? parsed.tests
            : [{ name: "", value: "", unit: "", refLow: "", refHigh: "", flag: "normal", lowConfidence: false }],
          medications: parsed.medications || [],
          nothingFound: parsed.nothingFound,
          confidence: parsed.confidence,
        });
      } catch {
        errs.push(`${file.name}: ${t("upload_err_read")}`);
        let preview = "";
        try {
          preview = await new Promise((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ""));
            r.onerror = () => resolve("");
            r.readAsDataURL(file);
          });
        } catch {
          preview = "";
        }
        const fallback = makeBlankDraft(file, preview, "", true);
        fallback.fileKey = fileKey;
        results.push(fallback);
      }
    }

    setUploadErrors(errs);
    setProgress(100);
    setDrafts((prev) => [...prev, ...results]);
    setActiveIdx(drafts.length);
    setStep("review");
  };

  const active = drafts[activeIdx] || null;

  const updateActive = (patch) => {
    setDrafts((prev) => prev.map((d, i) => (i === activeIdx ? { ...d, ...patch } : d)));
  };

  const updateRow = (rowIdx, patch) => {
    if (!active) return;
    const nextRows = active.rows.map((r, i) => {
      if (i !== rowIdx) return r;
      const updated = { ...r, ...patch, lowConfidence: false };
      updated.flag = computeFlag(updated.value, updated.refLow, updated.refHigh);
      return updated;
    });
    updateActive({ rows: nextRows });
  };

  const addDetectedMedication = async (med, key) => {
    if (!patient?.id) return;
    try {
      await addMedication({
        patientId: patient.id,
        name: med.name,
        dose: med.dose || "As directed",
        timesPerDay: med.timesPerDay || 1,
        times: med.timesPerDay === 2 ? ["08:00", "20:00"] : med.timesPerDay === 3 ? ["08:00", "14:00", "20:00"] : ["09:00"],
        instructions: med.instructions || "",
        hospitalName: hospitals.find((h) => h.id === active?.hospitalId)?.name || active?.detectedHospital || "",
        status: "active",
      });
      setAddedMeds((prev) => ({ ...prev, [key]: true }));
      toast.success(t("upload_med_added"));
    } catch {
      toast.error(t("common_error_generic"));
    }
  };

  const handleAddHospital = async (payload) => {
    const created = await createHospital(payload);
    setHospitals((prev) => [...prev, created]);
    if (active) updateActive({ hospitalId: created.id });
    toast.success(t("hospital_added"));
  };

  const saveAll = async () => {
    if (!patient?.id || !drafts.length) return;
    const missingTitle = drafts.find((d) => !d.title.trim());
    if (missingTitle) {
      toast.error(t("upload_report_title"));
      return;
    }
    setSaving(true);
    try {
      for (const d of drafts) {
        await createLabReport({
          patientId: patient.id,
          hospitalId: d.hospitalId || null,
          date: new Date(`${d.date}T09:00:00`).toISOString(),
          category: d.category,
          title: d.title.trim(),
          tests: d.rows
            .filter((r) => r.name.trim())
            .map(({ lowConfidence, ...rest }) => rest),
          findingsText: d.findingsText,
          fileKey: d.fileKey || (d.previewDataUrl && d.previewDataUrl.length < 350000 ? d.previewDataUrl : ""),
          source: "patient-uploaded",
          verified: false,
        });
      }
      toast.success(t("common_saved"));
      navigate({ to: "/p/records" });
    } catch {
      toast.error(t("common_error_generic"));
    } finally {
      setSaving(false);
    }
  };

  const nameMismatch = (() => {
    if (!active?.detectedPatientName || !patient?.name) return false;
    const found = active.detectedPatientName.toLowerCase().replace(/[^a-z\s]/g, "").trim();
    const expected = patient.name.toLowerCase().replace(/[^a-z\s]/g, "").trim();
    if (!found || !expected) return false;
    const foundTokens = found.split(/\s+/);
    const expectedTokens = expected.split(/\s+/);
    return !foundTokens.some((tok) => tok.length > 2 && expectedTokens.includes(tok));
  })();

  return (
    <div>
      <PageHeader
        title={t("upload_title")}
        subtitle={t("upload_subtitle")}
        actions={
          <Pill tone="teal">
            <Cpu className="h-4 w-4" /> {t("upload_on_device")}
          </Pill>
        }
      />

      {uploadErrors.length > 0 && (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-critical/30 bg-[#FBE7E5] p-4 text-[14px] text-critical"
        >
          <ul className="space-y-1">
            {uploadErrors.map((err, i) => (
              <li key={i} className="flex items-start gap-2 font-medium">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{err}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {step === "upload" && (
        <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={cn(
              "surface flex min-h-[300px] flex-col items-center justify-center border-2 border-dashed px-6 py-14 text-center transition",
              dragOver ? "border-teal bg-teal-50/70" : "border-border",
            )}
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal">
              <FileUp className="h-8 w-8" />
            </span>
            <p className="mt-4 text-[18px] font-semibold text-ink">{t("upload_drop_title")}</p>
            <p className="mt-1.5 max-w-[44ch] text-[14px] text-ink-500">{t("upload_drop_hint")}</p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-teal-900"
              >
                <Upload className="h-5 w-5" /> {t("upload_choose_files")}
              </button>
              <button
                type="button"
                onClick={() => cameraInput.current?.click()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-[15px] font-semibold text-ink-700 hover:border-teal/50"
              >
                <Camera className="h-5 w-5" /> {t("upload_take_photo")}
              </button>
            </div>

            <input
              ref={fileInput}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
            />

            <p className="mt-6 max-w-[46ch] text-[14px] leading-relaxed text-ink-500">
              {t("upload_privacy_note")}
            </p>
          </div>

          <SectionCard title={t("upload_manual_title")} subtitle={t("upload_manual_subtitle")}>
            <p className="text-[15px] leading-relaxed text-ink-500">{t("upload_manual_body")}</p>
            <button
              type="button"
              onClick={() => {
                setDrafts([makeBlankDraft()]);
                setActiveIdx(0);
                setStep("review");
              }}
              className="mt-5 w-full rounded-xl border border-teal/40 px-4 py-3 text-[15px] font-semibold text-teal transition hover:bg-teal-50"
            >
              {t("upload_manual_btn")}
            </button>
          </SectionCard>
        </div>
      )}

      {step === "processing" && (
        <div className="surface mx-auto max-w-[560px] px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal">
            <Cpu className="h-7 w-7 animate-pulse" />
          </span>
          <p className="mt-5 text-[18px] font-semibold text-ink">{statusMsg}</p>
          <p className="mt-1.5 text-[14px] font-medium text-teal">{t("upload_on_device")}</p>
          <div className="mt-6 h-3 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-teal transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-[14px] font-semibold text-ink-500 num">{progress}%</p>
        </div>
      )}

      {step === "review" && active && (
        <div className="space-y-4">
          {drafts.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {drafts.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    "inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 text-[14px] font-semibold transition",
                    idx === activeIdx
                      ? "border-teal bg-teal text-white"
                      : "border-border bg-card text-ink-700 hover:border-teal/40",
                  )}
                >
                  <FileText className="h-4 w-4" />
                  <span className="max-w-[180px] truncate">{d.fileName || d.title || `Record ${idx + 1}`}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-dashed border-teal/50 px-4 text-[14px] font-semibold text-teal"
              >
                <Plus className="h-4 w-4" /> {t("upload_add_more")}
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                className="hidden"
                onChange={(e) => {
                  handleFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>
          )}

          {active.nothingFound && (
            <div className="flex items-start gap-3 rounded-2xl border border-orange/40 bg-orange-100 p-4 text-[15px] text-ink">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
              <p>{t("upload_no_text_found")}</p>
            </div>
          )}

          {nameMismatch && (
            <div className="flex items-start gap-3 rounded-2xl border border-critical/30 bg-[#FBE7E5] p-4 text-[15px] text-critical">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                {t("upload_patient_mismatch", {
                  found: active.detectedPatientName,
                  expected: patient.name,
                })}
              </p>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[1fr_1.35fr]">
            {/* Side 1: Original file preview */}
            <SectionCard title={t("upload_original_doc")} subtitle={active.fileName || t("upload_no_file")}>
              {active.previewDataUrl ? (
                <div className="overflow-hidden rounded-xl border border-border bg-muted">
                  <img
                    src={active.previewDataUrl}
                    alt={active.fileName || "Uploaded document"}
                    className="max-h-[560px] w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/50 text-center text-[14px] text-ink-500">
                  <FileText className="mb-2 h-8 w-8" />
                  {t("upload_preview_unavailable")}
                </div>
              )}

              {active.rawText && (
                <details className="mt-4">
                  <summary className="cursor-pointer text-[14px] font-semibold text-teal">
                    {t("upload_raw_text")}
                  </summary>
                  <pre className="mt-2 max-h-[200px] overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-background p-3 text-[14px] text-ink-700">
                    {active.rawText}
                  </pre>
                </details>
              )}
            </SectionCard>

            {/* Side 2: Editable extracted values */}
            <div className="space-y-4">
              <SectionCard title={t("upload_review_title")} subtitle={t("upload_review_subtitle")}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="text-[14px] font-semibold text-ink-700">{t("upload_report_title")}</span>
                    <input
                      value={active.title}
                      onChange={(e) => updateActive({ title: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 text-[15px] outline-none focus:border-teal"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[14px] font-semibold text-ink-700">{t("common_date")}</span>
                    <input
                      type="date"
                      value={active.date}
                      onChange={(e) => updateActive({ date: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 text-[15px] outline-none focus:border-teal"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[14px] font-semibold text-ink-700">{t("upload_category")}</span>
                    <select
                      value={active.category}
                      onChange={(e) => updateActive({ category: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 text-[15px] outline-none focus:border-teal"
                    >
                      <option value="blood">{t("kind_lab")}</option>
                      <option value="urine">Urine</option>
                      <option value="imaging">{t("kind_imaging")}</option>
                      <option value="cardiac">{t("kind_cardiac")}</option>
                      <option value="other">{t("kind_other")}</option>
                    </select>
                  </label>
                  <div className="sm:col-span-2">
                    <HospitalMultiSelect
                      hospitals={hospitals}
                      single
                      label={t("upload_hospital_label")}
                      selectedIds={active.hospitalId ? [active.hospitalId] : []}
                      onChange={(ids) => updateActive({ hospitalId: ids[0] || "" })}
                      onAddHospital={() => setAddHospitalOpen(true)}
                    />
                    {active.detectedHospital && !active.hospitalId && (
                      <p className="mt-1.5 text-[14px] text-ink-500">
                        {t("upload_detected_lab")}: <span className="font-semibold text-ink">{active.detectedHospital}</span>
                      </p>
                    )}
                  </div>
                </div>
              </SectionCard>

              {active.medications?.length > 0 && (
                <SectionCard title={t("upload_detected_meds")}>
                  <ul className="space-y-2.5">
                    {active.medications.map((med, mIdx) => {
                      const key = `${active.id}-${mIdx}`;
                      const added = !!addedMeds[key];
                      return (
                        <li
                          key={key}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-3"
                        >
                          <div className="flex items-center gap-2.5">
                            <PillIcon className="h-5 w-5 text-teal" />
                            <div>
                              <p className="text-[15px] font-semibold text-ink">
                                {med.name} {med.dose}
                              </p>
                              <p className="text-[14px] text-ink-500">
                                {[med.frequency, med.duration].filter(Boolean).join(" · ")}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={added}
                            onClick={() => addDetectedMedication(med, key)}
                            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-teal px-4 text-[14px] font-semibold text-white disabled:bg-[#1F6B45]"
                          >
                            {added ? (
                              <>
                                <Check className="h-4 w-4" /> {t("upload_med_added")}
                              </>
                            ) : (
                              t("upload_add_to_meds")
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </SectionCard>
              )}

              <SectionCard
                title={t("records_table_test")}
                action={
                  <button
                    type="button"
                    onClick={() =>
                      updateActive({
                        rows: [
                          ...active.rows,
                          { name: "", value: "", unit: "", refLow: "", refHigh: "", flag: "normal", lowConfidence: false },
                        ],
                      })
                    }
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-teal/30 px-3 text-[14px] font-semibold text-teal"
                  >
                    <Plus className="h-4 w-4" /> {t("upload_add_row")}
                  </button>
                }
              >
                <div className="space-y-3">
                  {active.rows.map((row, rIdx) => (
                    <div
                      key={rIdx}
                      className={cn(
                        "grid grid-cols-2 gap-2.5 rounded-xl border p-3 sm:grid-cols-6",
                        row.lowConfidence
                          ? "border-orange bg-orange-100/50 ring-1 ring-orange/50"
                          : "border-border bg-background/60",
                      )}
                    >
                      <input
                        value={row.name}
                        onChange={(e) => updateRow(rIdx, { name: e.target.value })}
                        placeholder={t("records_table_test")}
                        className="col-span-2 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                      />
                      <input
                        value={row.value}
                        onChange={(e) => updateRow(rIdx, { value: e.target.value })}
                        placeholder={t("records_table_value")}
                        className="rounded-xl border border-border bg-card px-3 text-[15px] num outline-none focus:border-teal"
                      />
                      <input
                        value={row.unit}
                        onChange={(e) => updateRow(rIdx, { unit: e.target.value })}
                        placeholder="Unit"
                        className="rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                      />
                      <input
                        value={row.refLow}
                        onChange={(e) => updateRow(rIdx, { refLow: e.target.value })}
                        placeholder="Low"
                        className="rounded-xl border border-border bg-card px-3 text-[15px] num outline-none focus:border-teal"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          value={row.refHigh}
                          onChange={(e) => updateRow(rIdx, { refHigh: e.target.value })}
                          placeholder="High"
                          className="w-full rounded-xl border border-border bg-card px-3 text-[15px] num outline-none focus:border-teal"
                        />
                        <button
                          type="button"
                          onClick={() => updateActive({ rows: active.rows.filter((_, idx) => idx !== rIdx) })}
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-ink-500 hover:bg-[#FBE7E5] hover:text-critical"
                          aria-label={t("common_delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-6">
                        <FlagBadge flag={row.flag} />
                        {row.lowConfidence && (
                          <span className="text-[14px] font-semibold text-ink">
                            {t("upload_low_confidence")}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <label className="mt-4 block">
                  <span className="text-[14px] font-semibold text-ink-700">{t("upload_findings_label")}</span>
                  <textarea
                    value={active.findingsText}
                    onChange={(e) => updateActive({ findingsText: e.target.value })}
                    rows={4}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-3 text-[15px] outline-none focus:border-teal"
                  />
                </label>
              </SectionCard>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={saveAll}
                  disabled={saving}
                  className="flex-1 rounded-xl bg-teal px-5 py-3.5 text-[15px] font-semibold text-white transition hover:bg-teal-900 disabled:opacity-60"
                >
                  {saving
                    ? t("common_saving")
                    : drafts.length > 1
                      ? t("upload_save_all", { count: drafts.length })
                      : t("upload_confirm_save")}
                </button>
                <button
                  type="button"
                  onClick={() => setStep("upload")}
                  className="rounded-xl border border-border bg-card px-5 py-3.5 text-[15px] font-semibold text-ink-700"
                >
                  {t("common_back")}
                </button>
              </div>
              <p className="text-center text-[14px] text-ink-500">
                {t("upload_saved_note")} ({actor?.label})
              </p>
            </div>
          </div>
        </div>
      )}

      <HospitalFormModal
        open={addHospitalOpen}
        onClose={() => setAddHospitalOpen(false)}
        onSave={handleAddHospital}
      />
    </div>
  );
}
