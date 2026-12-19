import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  DatabaseBackup,
  Download,
  Languages,
  LifeBuoy,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { usePatient } from "@/lib/patientContext";
import { useSession } from "@/lib/session";
import { LANGUAGES, useT } from "@/lib/i18n";
import {
  clearAllData,
  getClinicalData,
  resetDemoData,
} from "@/lib/api";
import { verifyOtpValue } from "@/lib/otp";
import { buildFhirBundle } from "@/lib/fhir";
import { sha256Hex } from "@/lib/audit";
import { downloadFile, fmtDateTime } from "@/lib/format";
import { Loader, PageHeader, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/settings")({
  head: () => ({ meta: [{ title: "Settings — Meditrail" }] }),
  component: SettingsPage,
});

const TEXT_SIZES = [
  { label: "100%", value: 1 },
  { label: "115%", value: 1.15 },
  { label: "130%", value: 1.3 },
  { label: "150%", value: 1.5 },
];

function SettingsPage() {
  const { patient, actor, refresh } = usePatient();
  const session = useSession();
  const t = useT();
  const [data, setData] = useState(null);
  const [abha, setAbha] = useState({ value: "", otp: "", step: "idle" });
  const [restore, setRestore] = useState(null);
  const [busy, setBusy] = useState(false);
  const [clearModal, setClearModal] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");
  const fileInput = useRef(null);

  useEffect(() => {
    if (patient?.id) getClinicalData(actor, patient.id).then(setData).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  if (!patient) return <Loader label={t("settings_loading")} />;

  const exportFhir = () => {
    if (!data) return;
    const bundle = buildFhirBundle(data);
    downloadFile(`meditrail-${patient.tesseraId}.fhir.json`, JSON.stringify(bundle, null, 2));
    toast.success(t("settings_export_fhir"));
  };

  const exportBackup = async () => {
    if (!data) return;
    const payload = {
      version: 1,
      generatedAt: new Date().toISOString(),
      patient: {
        tesseraId: patient.tesseraId,
        name: patient.name,
        bloodGroup: patient.bloodGroup,
        allergies: patient.allergies,
        conditions: patient.conditions,
        emergencyContacts: patient.emergencyContacts,
        implants: patient.implants,
      },
      counts: {
        encounters: data.encounters.length,
        labs: data.labs.length,
        vitals: data.vitals.length,
        medications: data.medications.length,
        vaccinations: data.vaccinations.length,
      },
    };
    const checksum = await sha256Hex(JSON.stringify(payload));
    downloadFile(
      `meditrail-backup-${patient.tesseraId}.json`,
      JSON.stringify({ ...payload, checksum }, null, 2),
    );
    toast.success(t("settings_export_backup"));
  };

  const readBackup = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const { checksum, ...rest } = parsed;
      const expected = await sha256Hex(JSON.stringify(rest));
      setRestore({ ...parsed, valid: checksum === expected });
    } catch {
      toast.error(t("common_error_generic"));
    }
  };

  const applyRestore = async () => {
    if (!restore?.valid) return;
    setBusy(true);
    try {
      await base44.entities.Patient.update(patient.id, {
        bloodGroup: restore.patient.bloodGroup,
        allergies: restore.patient.allergies || [],
        conditions: restore.patient.conditions || [],
        emergencyContacts: restore.patient.emergencyContacts || [],
        implants: restore.patient.implants || "",
      });
      refresh();
      setRestore(null);
      toast.success(t("common_saved"));
    } catch {
      toast.error(t("common_error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const linkAbha = async () => {
    if (abha.step === "idle") {
      const value = abha.value.trim();
      const isNumber = /^\d{2}-\d{4}-\d{4}-\d{4}$/.test(value);
      const isAddress = /^[a-z0-9._-]+@abdm$/i.test(value);
      if (!isNumber && !isAddress) {
        toast.error("Enter 12-3456-7890-1234 or name@abdm");
        return;
      }
      setAbha({ ...abha, step: "otp" });
      toast.success(t("auth_code_sent"));
      return;
    }
    if (!verifyOtpValue(abha.otp)) {
      toast.error(t("auth_otp_incorrect"));
      return;
    }
    await base44.entities.Patient.update(patient.id, {
      abhaLinked: true,
      abhaNumber: /^\d/.test(abha.value) ? abha.value : patient.abhaNumber || "",
      abhaAddress: abha.value.includes("@") ? abha.value : patient.abhaAddress || "",
    });
    refresh();
    setAbha({ value: "", otp: "", step: "idle" });
    toast.success(t("settings_abha_linked"));
  };

  const unlinkAbha = async () => {
    await base44.entities.Patient.update(patient.id, {
      abhaLinked: false,
      abhaNumber: "",
      abhaAddress: "",
    });
    refresh();
    toast.success(t("common_saved"));
  };

  return (
    <div>
      <PageHeader title={t("settings_title")} subtitle={t("settings_subtitle")} />

      <SectionCard className="mb-4" title={t("common_language")}>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => session.set({ lang: l.code })}
              className={cn(
                "inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 text-[15px] font-semibold",
                session.lang === l.code ? "border-teal bg-teal text-white" : "border-border text-ink-700",
              )}
            >
              <Languages className="h-4 w-4" /> {l.native}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard className="mb-4" title={t("settings_accessibility")}>
        <p className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">
          {t("common_text_size")}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TEXT_SIZES.map((s) => (
            <button
              key={s.value}
              onClick={() => session.set({ textScale: s.value })}
              className={cn(
                "min-h-[48px] rounded-xl border px-4 text-[15px] font-semibold",
                session.textScale === s.value ? "border-teal bg-teal text-white" : "border-border text-ink-700",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          {[
            { key: "highContrast", label: t("common_high_contrast"), hint: t("settings_hc_hint") },
            { key: "simpleMode", label: t("common_simple_mode"), hint: t("settings_simple_hint") },
            { key: "reduceMotion", label: t("common_reduce_motion"), hint: t("settings_motion_hint") },
          ].map((item) => (
            <label
              key={item.key}
              className="flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
            >
              <span>
                <span className="block text-[15px] font-medium text-ink">{item.label}</span>
                <span className="block text-[14px] text-ink-500">{item.hint}</span>
              </span>
              <input
                type="checkbox"
                checked={!!session[item.key]}
                onChange={(e) => session.set({ [item.key]: e.target.checked })}
                className="h-5 w-5 accent-[#10534F]"
              />
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard className="mb-4" title={t("settings_abha_title")} subtitle={t("settings_abha_subtitle")}>
        {patient.abhaLinked ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[15px] font-semibold text-ink">{t("settings_abha_linked")}</p>
              <p className="text-[14px] text-ink-500">
                {patient.abhaNumber
                  ? patient.abhaNumber.replace(/^(\d{2})-\d{4}-\d{4}-(\d{4})$/, "$1-****-****-$2")
                  : patient.abhaAddress}
              </p>
            </div>
            <button
              onClick={unlinkAbha}
              className="min-h-[48px] rounded-xl border border-critical/40 px-4 text-[14px] font-semibold text-critical"
            >
              {t("settings_abha_unlink")}
            </button>
          </div>
        ) : abha.step === "idle" ? (
          <div className="flex flex-wrap gap-2">
            <input
              value={abha.value}
              onChange={(e) => setAbha({ ...abha, value: e.target.value })}
              placeholder="12-3456-7890-1234 / name@abdm"
              className="min-w-[240px] flex-1 rounded-xl border border-border bg-background px-3.5 text-[15px] outline-none focus:border-teal"
            />
            <button onClick={linkAbha} className="min-h-[48px] rounded-xl bg-teal px-5 text-[15px] font-semibold text-white">
              {t("settings_abha_send")}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={abha.otp}
              onChange={(e) => setAbha({ ...abha, otp: e.target.value.replace(/\D/g, "").slice(0, 6) })}
              placeholder="••••••"
              inputMode="numeric"
              className="w-[180px] rounded-xl border border-border bg-background px-3.5 text-center text-[18px] tracking-[0.25em] num outline-none focus:border-teal"
            />
            <button onClick={linkAbha} className="min-h-[48px] rounded-xl bg-teal px-5 text-[15px] font-semibold text-white">
              {t("settings_abha_verify")}
            </button>
          </div>
        )}
        <p className="mt-3 text-[14px] text-ink-500">{t("settings_abha_note")}</p>
      </SectionCard>

      <SectionCard className="mb-4" title={t("settings_data_title")}>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportFhir}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-4 text-[14px] font-semibold text-white"
          >
            <Download className="h-4 w-4" /> {t("settings_export_fhir")}
          </button>
          <button
            onClick={exportBackup}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border px-4 text-[14px] font-semibold text-ink-700"
          >
            <DatabaseBackup className="h-4 w-4" /> {t("settings_export_backup")}
          </button>
          <button
            onClick={() => fileInput.current?.click()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border px-4 text-[14px] font-semibold text-ink-700"
          >
            <Upload className="h-4 w-4" /> {t("settings_restore_backup")}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => readBackup(e.target.files?.[0])}
          />
        </div>

        {restore && (
          <div className="mt-3 rounded-xl border border-border bg-muted p-4">
            <p className="text-[15px] font-semibold text-ink">
              {restore.valid ? "Checksum verified" : "Checksum mismatch"}
            </p>
            <p className="mt-1 text-[14px] text-ink-500">
              {restore.patient?.name} · {fmtDateTime(restore.generatedAt)}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={applyRestore}
                disabled={!restore.valid || busy}
                className="min-h-[48px] rounded-xl bg-teal px-4 text-[14px] font-semibold text-white disabled:opacity-40"
              >
                {t("common_restore")}
              </button>
              <button
                onClick={() => setRestore(null)}
                className="min-h-[48px] rounded-xl border border-border px-4 text-[14px] font-semibold text-ink-700"
              >
                {t("common_cancel")}
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      <SectionCard className="mb-4" title={t("settings_support")}>
        <Link to="/p/help" className="inline-flex min-h-[48px] items-center gap-2 text-[15px] font-semibold text-teal">
          <LifeBuoy className="h-5 w-5" /> {t("settings_help_link")}
        </Link>
      </SectionCard>

      <SectionCard title={t("settings_data_management")}>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={async () => {
              if (!window.confirm(t("settings_restore_confirm"))) return;
              setBusy(true);
              await resetDemoData();
              window.location.reload();
            }}
            disabled={busy}
            className="min-h-[48px] rounded-xl border border-teal/40 px-4 text-[15px] font-semibold text-teal disabled:opacity-50"
          >
            {t("settings_restore_original")}
          </button>
          <button
            onClick={() => {
              setClearConfirmText("");
              setClearModal(true);
            }}
            disabled={busy}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-critical/40 px-4 text-[15px] font-semibold text-critical disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" /> {t("settings_clear_all")}
          </button>
        </div>
        <p className="mt-2.5 text-[14px] text-ink-500">{t("settings_restore_original_hint")}</p>
      </SectionCard>

      {clearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={() => setClearModal(false)}>
          <div className="w-full max-w-[440px] rounded-2xl border border-border bg-card p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-[19px] font-semibold text-ink">{t("settings_clear_all")}</h3>
            <p className="mt-2 text-[15px] text-ink-500">{t("settings_clear_all_hint")}</p>
            <label className="mt-4 block">
              <span className="text-[14px] font-semibold text-ink-700">{t("settings_clear_type_label")}</span>
              <input
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 text-[15px] uppercase tracking-wider outline-none focus:border-critical"
                autoFocus
              />
            </label>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={clearConfirmText.trim().toUpperCase() !== "CLEAR" || busy}
                onClick={async () => {
                  setBusy(true);
                  await clearAllData();
                  toast.success(t("settings_clear_done"));
                  window.location.href = "/";
                }}
                className="flex-1 rounded-xl bg-critical px-4 py-3 text-[15px] font-semibold text-white disabled:opacity-40"
              >
                {t("settings_clear_confirm_btn")}
              </button>
              <button
                type="button"
                onClick={() => setClearModal(false)}
                className="rounded-xl border border-border px-4 py-3 text-[15px] font-semibold text-ink-700"
              >
                {t("common_cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
