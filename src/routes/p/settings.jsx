import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlarmClock,
  DatabaseBackup,
  Download,
  Languages,
  LifeBuoy,
  RefreshCw,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { usePatient } from "@/lib/patientContext";
import { useSession } from "@/lib/session";
import { LANGUAGES } from "@/lib/i18n";
import {
  getClinicalData,
  resetDemoData,
} from "@/lib/api";
import { buildFhirBundle } from "@/lib/fhir";
import { sha256Hex } from "@/lib/audit";
import { buildTodayDoses, nextDoses } from "@/lib/doses";
import { downloadFile, fmtDateTime } from "@/lib/format";
import { Loader, PageHeader, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/settings")({
  head: () => ({ meta: [{ title: "Settings — Meditrail" }] }),
  component: SettingsPage,
});

const TEXT_SIZES = [
  { label: "100%", value: 1 },
  { label: "125%", value: 1.25 },
  { label: "150%", value: 1.5 },
  { label: "175%", value: 1.75 },
];

function SettingsPage() {
  const { patient, actor, refresh } = usePatient();
  const session = useSession();
  const [data, setData] = useState(null);
  const [abha, setAbha] = useState({ value: "", otp: "", step: "idle" });
  const [restore, setRestore] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    if (patient?.id) getClinicalData(actor, patient.id).then(setData).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  if (!patient) return <Loader label="Loading settings…" />;

  const exportFhir = () => {
    if (!data) return;
    const bundle = buildFhirBundle(data);
    downloadFile(`tessera-${patient.tesseraId}.fhir.json`, JSON.stringify(bundle, null, 2));
    toast.success("FHIR bundle downloaded");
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
      `tessera-backup-${patient.tesseraId}.json`,
      JSON.stringify({ ...payload, checksum }, null, 2),
    );
    toast.success("Backup downloaded with a SHA-256 checksum");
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
      toast.error("That file is not a Meditrail backup");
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
      toast.success("Profile restored from backup");
    } catch {
      toast.error("Restore failed");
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
        toast.error("Enter 12-34-5678-9012 or name@abdm");
        return;
      }
      setAbha({ ...abha, step: "otp" });
      return;
    }
    if (abha.otp !== "123456") {
      toast.error("The demo OTP is 123456");
      return;
    }
    await base44.entities.Patient.update(patient.id, {
      abhaLinked: true,
      abhaNumber: /^\d/.test(abha.value) ? abha.value : patient.abhaNumber || "",
      abhaAddress: abha.value.includes("@") ? abha.value : patient.abhaAddress || "",
    });
    refresh();
    setAbha({ value: "", otp: "", step: "idle" });
    toast.success("ABHA linked");
  };

  const unlinkAbha = async () => {
    await base44.entities.Patient.update(patient.id, {
      abhaLinked: false,
      abhaNumber: "",
      abhaAddress: "",
    });
    refresh();
    toast.success("ABHA unlinked");
  };

  const doses = data ? nextDoses(buildTodayDoses(data.medications, new Date(Date.now() + session.demoOffset)), 1) : [];

  return (
    <div>
      <PageHeader title="Settings" subtitle="Display, language, your data, and the demo controls." />

      <SectionCard className="mb-4" title="Language">
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => session.set({ lang: l.code })}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] font-semibold",
                session.lang === l.code ? "border-teal bg-teal text-white" : "border-border text-ink-700",
              )}
            >
              <Languages className="h-3.5 w-3.5" /> {l.native}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-ink-500">
          Tamil, Kannada, Marathi and Bengali can be added by dropping in a translation file.
        </p>
      </SectionCard>

      <SectionCard className="mb-4" title="Accessibility">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Text size</p>
        <div className="mt-2 flex gap-2">
          {TEXT_SIZES.map((s) => (
            <button
              key={s.value}
              onClick={() => session.set({ textScale: s.value })}
              className={cn(
                "rounded-xl border px-3 py-2 text-[12.5px] font-semibold",
                session.textScale === s.value ? "border-teal bg-teal text-white" : "border-border text-ink-700",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-1">
          {[
            { key: "highContrast", label: "High contrast theme", hint: "Dark background, brighter text" },
            { key: "simpleMode", label: "Simple mode", hint: "Fewer items, larger targets, plain words" },
            { key: "reduceMotion", label: "Reduce motion", hint: "No sliding or scaling animations" },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5"
            >
              <span>
                <span className="block text-[13px] font-medium text-ink">{item.label}</span>
                <span className="block text-[11px] text-ink-500">{item.hint}</span>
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

      <SectionCard className="mb-4" title="ABHA" subtitle="Link India's health account identifier">
        {patient.abhaLinked ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-ink">ABHA linked</p>
              <p className="text-[12px] text-ink-500">
                {patient.abhaNumber ? patient.abhaNumber.replace(/^(\d{2})-\d{4}-\d{4}-(\d{4})$/, "$1-****-****-$2") : patient.abhaAddress}
              </p>
            </div>
            <button
              onClick={unlinkAbha}
              className="rounded-xl border border-critical/40 px-3 py-2 text-[12px] font-semibold text-critical"
            >
              Unlink
            </button>
          </div>
        ) : abha.step === "idle" ? (
          <div className="flex flex-wrap gap-2">
            <input
              value={abha.value}
              onChange={(e) => setAbha({ ...abha, value: e.target.value })}
              placeholder="12-3456-7890-1234 or name@abdm"
              className="min-w-[220px] flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            />
            <button onClick={linkAbha} className="rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white">
              Send OTP
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={abha.otp}
              onChange={(e) => setAbha({ ...abha, otp: e.target.value.replace(/\D/g, "").slice(0, 6) })}
              placeholder="Demo OTP 123456"
              className="w-[180px] rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] num outline-none focus:border-teal"
            />
            <button onClick={linkAbha} className="rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white">
              Verify and link
            </button>
          </div>
        )}
        <p className="mt-3 rounded-xl bg-orange-100 px-3 py-2 text-[11px] leading-relaxed text-ink">
          Simulated sandbox flow. A real integration needs ABDM onboarding, a consent manager, and
          HIP/HIU registration.
        </p>
      </SectionCard>

      <SectionCard className="mb-4" title="Your data">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportFhir}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-3.5 py-2.5 text-[12.5px] font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Download health data (FHIR)
          </button>
          <button
            onClick={exportBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2.5 text-[12.5px] font-semibold text-ink-700"
          >
            <DatabaseBackup className="h-3.5 w-3.5" /> Export backup
          </button>
          <button
            onClick={() => fileInput.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2.5 text-[12.5px] font-semibold text-ink-700"
          >
            <Upload className="h-3.5 w-3.5" /> Restore from backup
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
          <div className="mt-3 rounded-xl border border-border bg-muted p-3">
            <p className="text-[12px] font-semibold text-ink">
              {restore.valid ? "Checksum verified" : "Checksum does not match — do not restore"}
            </p>
            <p className="mt-1 text-[11.5px] text-ink-500">
              {restore.patient?.name} · {fmtDateTime(restore.generatedAt)} ·{" "}
              {restore.counts ? `${restore.counts.labs} reports, ${restore.counts.vitals} readings` : ""}
            </p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={applyRestore}
                disabled={!restore.valid || busy}
                className="rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white disabled:opacity-40"
              >
                Restore profile
              </button>
              <button
                onClick={() => setRestore(null)}
                className="rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
          The FHIR bundle is R4-structured for demonstration. It is not a certified implementation.
        </p>
      </SectionCard>

      <SectionCard className="mb-4" title="Demo controls" subtitle="For showing reminders and the audit chain live">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => session.set({ demoOffset: session.demoOffset + 3600000 })}
            className="rounded-xl border border-border px-3 py-2 text-[12px] font-semibold text-ink-700"
          >
            +1 hour
          </button>
          <button
            onClick={() => session.set({ demoOffset: session.demoOffset + 86400000 })}
            className="rounded-xl border border-border px-3 py-2 text-[12px] font-semibold text-ink-700"
          >
            +1 day
          </button>
          <button
            onClick={() => session.set({ demoOffset: 0 })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[12px] font-semibold text-ink-700"
          >
            <RefreshCw className="h-3 w-3" /> Reset clock
          </button>
          <button
            onClick={() =>
              toast.message("Medication reminder", {
                description: doses.length
                  ? `${doses[0].medication.name} ${doses[0].medication.dose} is due at ${doses[0].time}.`
                  : "No doses are due right now.",
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange px-3 py-2 text-[12px] font-semibold text-ink"
          >
            <AlarmClock className="h-3.5 w-3.5" /> Trigger medication reminder
          </button>
          <button
            onClick={async () => {
              const { getAuditEntries } = await import("@/lib/api");
              const entries = await getAuditEntries(patient.id);
              if (!entries.length) {
                toast.error("No audit entries to tamper with");
                return;
              }
              await base44.entities.AuditEntry.update(entries[0].id, {
                details: `${entries[0].details || ""} (edited after the fact)`,
              });
              toast.success("One audit entry was altered. Open the access log to see it detected.");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-critical/40 px-3 py-2 text-[12px] font-semibold text-critical"
          >
            <ShieldAlert className="h-3.5 w-3.5" /> Simulate tampering
          </button>
        </div>
        <p className="mt-2 text-[11px] text-ink-500">
          Demo clock offset: {Math.round(session.demoOffset / 3600000)} hours. Reminders use this
          offset.
        </p>
      </SectionCard>

      <SectionCard className="mb-4" title="Support">
        <Link to="/p/help" className="inline-flex items-center gap-2 text-[13px] font-semibold text-teal">
          <LifeBuoy className="h-4 w-4" /> Help centre and tickets
        </Link>
      </SectionCard>

      <SectionCard title="Danger zone">
        <button
          onClick={async () => {
            if (!window.confirm("Reset all demo data back to the original sample family?")) return;
            setBusy(true);
            await resetDemoData();
            window.location.reload();
          }}
          disabled={busy}
          className="rounded-xl border border-critical/40 px-4 py-2.5 text-[12.5px] font-semibold text-critical disabled:opacity-50"
        >
          {busy ? "Resetting…" : "Reset demo data"}
        </button>
        <p className="mt-2 text-[11px] text-ink-500">
          Restores the seed family, hospitals and audit trail.
        </p>
      </SectionCard>
    </div>
  );
}