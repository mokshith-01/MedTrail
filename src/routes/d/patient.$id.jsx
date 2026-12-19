import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  FileText,
  Lock,
  Pill,
  Plus,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { useDoctor } from "@/lib/doctorContext";
import {
  AccessDenied,
  evaluateAccess,
  getClinicalData,
  requestConsent,
} from "@/lib/api";
import { CATEGORIES, CATEGORY_LABELS, DENY_COPY } from "@/lib/accessGuard";
import { generateSummary } from "@/lib/summary";
import { buildFhirBundle } from "@/lib/fhir";
import { ageFromDob, downloadFile, fmtDate, fmtDateTime } from "@/lib/format";
import {
  FlagBadge,
  HospitalChip,
  Loader,
  PageHeader,
  Pill as Badge,
  SectionCard,
} from "@/components/common/Primitives";
import TimelineItem from "@/components/timeline/TimelineItem";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/d/patient/$id")({
  head: () => ({ meta: [{ title: "Patient record — Meditrail" }] }),
  component: DoctorPatientPage,
});

function DoctorPatientPage() {
  const { id } = Route.useParams();
  const { doctor, hospital } = useDoctor();
  const [data, setData] = useState(null);
  const [denied, setDenied] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("summary");
  const [reason, setReason] = useState("");
  const [scope, setScope] = useState(CATEGORIES);
  const [requested, setRequested] = useState(false);

  const load = useCallback(async () => {
    if (!doctor?.id) return;
    try {
      const result = await getClinicalData(
        { role: "doctor", doctorId: doctor.id, label: `${doctor.name} · ${hospital?.name || ""}` },
        id,
      );
      setData(result);
      setDenied(null);
    } catch (error) {
      if (error instanceof AccessDenied) {
        const evaluation = await evaluateAccess(
          { role: "doctor", doctorId: doctor.id },
          id,
        ).catch(() => null);
        setDenied({ message: error.message, patient: evaluation?.patient });
      } else {
        toast.error("Could not open the record");
      }
    } finally {
      setLoading(false);
    }
  }, [doctor?.id, hospital?.name, id]);

  useEffect(() => {
    load();
  }, [load]);

  // Consent expiry locks the open view.
  useEffect(() => {
    if (!data) return;
    const tick = window.setInterval(async () => {
      const evaluation = await evaluateAccess(
        { role: "doctor", doctorId: doctor.id },
        id,
      ).catch(() => null);
      if (!evaluation?.allowed) {
        setData(null);
        setDenied({ message: "Consent expired while you were viewing this record.", patient: evaluation?.patient });
      }
    }, 30000);
    return () => window.clearInterval(tick);
  }, [data, doctor?.id, id]);

  const sendRequest = async () => {
    await requestConsent({
      patientId: id,
      doctorId: doctor.id,
      hospitalId: doctor.hospitalId,
      scope,
      reason: reason || "Clinical review",
      doctorName: doctor.name,
    });
    setRequested(true);
    toast.success("Request sent to the patient");
  };

  if (loading) return <Loader label="Checking consent…" />;

  if (denied) {
    return (
      <div>
        <Link to="/d/patients" className="mb-5 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to patients
        </Link>
        <div className="surface p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FBE7E5] text-critical">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-[19px] font-semibold text-ink">{denied.message}</h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
            {denied.message === DENY_COPY["no-consent"] || denied.message.includes("Consent")
              ? "Ask the patient to approve access from their app, or use the OTP they read out to you."
              : denied.message}
          </p>

          {denied.patient && (
            <div className="mt-4 rounded-xl bg-muted p-3">
              <p className="text-[13px] font-semibold text-ink">{denied.patient.name}</p>
              <p className="text-[11.5px] text-ink-500">
                {ageFromDob(denied.patient.dob)} yrs · {denied.patient.tesseraId}
              </p>
            </div>
          )}

          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Request</p>
            <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
              {CATEGORIES.map((cat) => (
                <label key={cat} className="flex items-center gap-2 text-[12px] text-ink-700">
                  <input
                    type="checkbox"
                    checked={scope.includes(cat)}
                    onChange={(e) =>
                      setScope(e.target.checked ? [...scope, cat] : scope.filter((s) => s !== cat))
                    }
                    className="h-4 w-4 accent-[#10534F]"
                  />
                  {CATEGORY_LABELS[cat]}
                </label>
              ))}
            </div>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason the patient will read"
              className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            />
            <button
              onClick={sendRequest}
              disabled={requested}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
            >
              <Plus className="h-4 w-4" /> {requested ? "Request sent" : "Request consent"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const summary = generateSummary(data);
  const consent = data.consents.find(
    (c) => c.status === "active" && c.doctorId === doctor.id,
  );
  const hoursLeft = consent?.expiresAt
    ? Math.max(0, Math.round((new Date(consent.expiresAt) - Date.now()) / 3600000))
    : null;

  const exportBundle = () => {
    const bundle = buildFhirBundle(data);
    downloadFile(`tessera-${data.patient.tesseraId}.fhir.json`, JSON.stringify(bundle, null, 2));
    toast.success("FHIR bundle exported");
  };

  return (
    <div>
      <Link to="/d/patients" className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to patients
      </Link>

      <PageHeader
        title={data.patient.name}
        subtitle={`${ageFromDob(data.patient.dob)} yrs · ${data.patient.sex} · ${data.patient.bloodGroup} · ${data.patient.tesseraId}`}
        actions={
          <>
            <Badge tone="success">
              Consent {hoursLeft === null ? "until revoked" : `${hoursLeft} h left`}
            </Badge>
            <button
              onClick={exportBundle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 text-[12px] font-semibold text-ink-700"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <Link
              to="/d/consult/$patientId"
              params={{ patientId: data.patient.id }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-3.5 py-2.5 text-[12.5px] font-semibold text-white"
            >
              <Stethoscope className="h-3.5 w-3.5" /> New consultation
            </Link>
          </>
        }
      />

      {(data.patient.allergies || []).length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#F3CFCB] bg-[#FBE7E5] px-4 py-2.5">
          <AlertTriangle className="h-4 w-4 text-critical" />
          {(data.patient.allergies || []).map((a) => (
            <span key={a.substance} className="text-[12px] font-semibold text-critical">
              {a.substance}
              <span className="ml-1 font-normal text-ink-700">({a.reaction}, {a.severity})</span>
            </span>
          ))}
        </div>
      )}

      <div className="mb-4 flex gap-1 rounded-full border border-border bg-card p-1">
        {[
          { id: "summary", label: "Summary" },
          { id: "timeline", label: "Timeline" },
          { id: "reports", label: "Reports" },
          { id: "meds", label: "Medicines" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex-1 rounded-full px-3 py-2 text-[12px] font-semibold transition",
              tab === t.id ? "bg-teal text-white" : "text-ink-500",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "summary" && (
        <div className="space-y-3">
          <div className="surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal">
              Auto-generated summary
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-500">
              From {summary.meta.recordCount} records across {summary.meta.hospitalCount} hospitals on{" "}
              {fmtDateTime(summary.meta.generatedAt)}. Clinician must verify.
            </p>
          </div>
          {summary.sections.map((section) => (
            <section key={section.title} className="surface p-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal">
                {section.title}
              </h3>
              <ul className="mt-2 space-y-1.5">
                {section.lines.map((line, i) => (
                  <li
                    key={i}
                    className={cn(
                      "text-[13px] leading-relaxed",
                      line.critical ? "text-critical" : "text-ink-700",
                    )}
                  >
                    {line.text}
                    {(line.cites || []).map((c) => (
                      <span
                        key={c}
                        className="ml-1.5 rounded border border-border bg-muted px-1 py-0.5 text-[10px] font-semibold text-ink-500"
                      >
                        {c}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {tab === "timeline" && (
        <div>
          {data.encounters.length === 0 ? (
            <p className="text-[13px] text-ink-500">No encounters shared.</p>
          ) : (
            data.encounters.map((e) => (
              <TimelineItem
                key={e.id}
                hospitals={data.hospitals}
                item={{
                  id: `enc-${e.id}`,
                  kind: "encounter",
                  date: e.date,
                  title: e.chiefComplaint || "Consultation",
                  hospitalId: e.hospitalId,
                  doctorName: data.doctors.find((d) => d.id === e.doctorId)?.name,
                  summary: (e.notes?.diagnosis || []).join(", "),
                  raw: e,
                }}
              />
            ))
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-3">
          {data.labs.length === 0 ? (
            <p className="text-[13px] text-ink-500">No reports shared.</p>
          ) : (
            data.labs.map((r) => (
              <SectionCard key={r.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">{r.title}</p>
                    <p className="text-[11.5px] text-ink-500">{fmtDate(r.date)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <HospitalChip hospitals={data.hospitals} hospitalId={r.hospitalId} />
                    {r.verified ? <Badge tone="success">reviewed</Badge> : <Badge tone="orange">unverified</Badge>}
                  </div>
                </div>
                {(r.tests || []).length > 0 && (
                  <table className="mt-3 w-full text-[12.5px]">
                    <tbody>
                      {(r.tests || []).map((t) => (
                        <tr key={t.name} className="border-t border-border/60">
                          <td className="py-1.5 pr-3 font-medium text-ink">{t.name}</td>
                          <td className="py-1.5 pr-3 num">
                            {t.value} {t.unit}
                          </td>
                          <td className="py-1.5 pr-3 num text-ink-500">
                            {t.refLow ?? "—"}–{t.refHigh ?? "—"}
                          </td>
                          <td className="py-1.5">
                            <FlagBadge flag={t.flag} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {r.findingsText && (
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink-700">{r.findingsText}</p>
                )}
                {!r.verified && (
                  <button
                    onClick={async () => {
                      const { markReportReviewed } = await import("@/lib/api");
                      await markReportReviewed(r, doctor.name);
                      await load();
                      toast.success("Marked as reviewed");
                    }}
                    className="mt-3 rounded-lg border border-teal/40 px-3 py-1.5 text-[11.5px] font-semibold text-teal"
                  >
                    Mark as reviewed
                  </button>
                )}
              </SectionCard>
            ))
          )}
        </div>
      )}

      {tab === "meds" && (
        <SectionCard title="Medications">
          {data.medications.length === 0 ? (
            <p className="text-[13px] text-ink-500">No medicines shared.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.medications.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                      <Pill className="h-3.5 w-3.5 text-teal" /> {m.name} {m.dose}
                    </p>
                    <p className="text-[11px] text-ink-500">
                      {(m.times || []).join(", ")} · {m.prescribedBy || "—"}
                    </p>
                  </div>
                  <Badge tone={m.status === "active" ? "success" : "neutral"}>{m.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-ink-500">
        <FileText className="h-3 w-3" /> Every view of this record is written to the patient's audit log.
      </p>
    </div>
  );
}