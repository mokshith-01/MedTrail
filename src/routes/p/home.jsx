import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  FileText,
  FolderOpen,
  Plus,
  Share2,
  Siren,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { getClinicalData, getMedications, logDose } from "@/lib/api";
import { buildTodayDoses, nextDoses } from "@/lib/doses";
import { fmtDateTime, fmtTime, ageFromDob } from "@/lib/format";
import { HospitalChip, Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/home")({
  head: () => ({ meta: [{ title: "Home — Meditrail" }] }),
  component: HomePage,
});

function HomePage() {
  const { patient, actor, family, switchProfile } = usePatient();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!patient?.id) return;
    let active = true;
    setLoading(true);
    getClinicalData(actor, patient.id)
      .then((d) => active && setData(d))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  const doses = useMemo(() => buildTodayDoses(data?.medications || []), [data]);
  const upcomingDoses = nextDoses(doses, 3);
  const pendingConsents = (data?.consents || []).filter((c) => c.status === "requested");
  const nextAppointment = (data?.appointments || [])
    .filter((a) => a.status === "booked" && new Date(a.start).getTime() > now)
    .sort((a, b) => new Date(a.start) - new Date(b.start))[0];
  const doctorName = (id) => data?.doctors.find((d) => d.id === id)?.name || "Clinician";
  const hospitalName = (id) => data?.hospitals.find((h) => h.id === id)?.name || "";

  const act = async (dose, status) => {
    await logDose(dose.medication, {
      scheduledFor: dose.scheduledFor,
      takenAt: new Date().toISOString(),
      status,
    });
    const meds = await getMedications(patient.id);
    setData((d) => (d ? { ...d, medications: meds } : d));
    toast.success(
      status === "taken" ? "Dose marked as taken" : status === "snoozed" ? "Snoozed for 10 minutes" : "Dose skipped",
    );
  };

  if (loading || !data) return <Loader label="Opening your records…" />;

  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <PageHeader
        title={`${greeting}, ${patient.name.split(" ")[0]}`}
        subtitle={`${ageFromDob(patient.dob)} years · ${patient.sex} · ${patient.bloodGroup} · ${patient.tesseraId}`}
        actions={
          <Link
            to="/p/summary"
            className="inline-flex items-center gap-2 rounded-xl bg-orange px-4 py-2.5 text-[13px] font-semibold text-ink transition hover:brightness-95"
          >
            <FileText className="h-4 w-4" /> One-page summary
          </Link>
        }
      />

      {family.length > 1 && (
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {family.map((member) => (
            <button
              key={member.id}
              onClick={() => switchProfile(member.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition",
                member.id === patient.id
                  ? "border-teal bg-teal text-white"
                  : "border-border bg-card text-ink-700 hover:border-teal/40",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold",
                  member.id === patient.id ? "bg-white/20 text-white" : "bg-teal-50 text-teal",
                )}
              >
                {member.name.slice(0, 1)}
              </span>
              {member.relationLabel || member.name.split(" ")[0]}
            </button>
          ))}
        </div>
      )}

      {(patient.allergies || []).length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#F3CFCB] bg-[#FBE7E5] px-4 py-3">
          <AlertTriangle className="h-4 w-4 text-critical" />
          <span className="text-[12px] font-semibold text-critical">Allergies:</span>
          {(patient.allergies || []).map((a) => (
            <span key={a.substance} className="text-[12px] text-ink-700">
              {a.substance} ({a.severity})
            </span>
          ))}
        </div>
      )}

      {pendingConsents.length > 0 && (
        <Link
          to="/p/share"
          className="mb-5 flex items-center gap-3 rounded-2xl border border-orange/40 bg-orange-100 px-4 py-3.5 transition hover:brightness-[0.98]"
        >
          <Share2 className="h-4 w-4 text-ink" />
          <span className="flex-1 text-[13px] font-semibold text-ink">
            {pendingConsents.length} consent request{pendingConsents.length > 1 ? "s" : ""} waiting for you
          </span>
          <ArrowRight className="h-4 w-4 text-ink" />
        </Link>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Medicines today"
          subtitle={upcomingDoses.length ? "Tap to record what you took" : "Nothing due right now"}
          action={
            <Link to="/p/medications" className="text-[12px] font-semibold text-teal">
              All
            </Link>
          }
        >
          {upcomingDoses.length === 0 ? (
            <p className="text-[13px] text-ink-500">
              All doses logged for today. Next:{" "}
              {doses.find((d) => d.status === "pending")?.time || "tomorrow morning"}.
            </p>
          ) : (
            <ul className="space-y-3">
              {upcomingDoses.map((dose) => (
                <li key={dose.scheduledFor} className="rounded-xl border border-border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">
                        {dose.medication.name} {dose.medication.dose}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-ink-500">
                        <Clock className="h-3 w-3" /> {dose.time}
                        {dose.medication.instructions ? ` · ${dose.medication.instructions}` : ""}
                      </p>
                    </div>
                    <Pill tone={dose.at.getTime() < now ? "orange" : "aqua"}>
                      {dose.at.getTime() < now ? "due" : "later"}
                    </Pill>
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      onClick={() => act(dose, "taken")}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" /> Taken
                    </button>
                    <button
                      onClick={() => act(dose, "snoozed")}
                      className="flex-1 rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
                    >
                      Snooze 10 min
                    </button>
                    <button
                      onClick={() => act(dose, "missed")}
                      className="rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-500"
                    >
                      Skip
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Next appointment"
          action={
            <Link to="/p/appointments" className="text-[12px] font-semibold text-teal">
              All
            </Link>
          }
        >
          {nextAppointment ? (
            <div>
              <p className="text-[15px] font-semibold text-ink">{doctorName(nextAppointment.doctorId)}</p>
              <p className="mt-0.5 text-[12.5px] text-ink-500">
                {hospitalName(nextAppointment.hospitalId)}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-teal">
                <CalendarDays className="h-4 w-4" /> {fmtDateTime(nextAppointment.start)}
              </p>
              {nextAppointment.reason && (
                <p className="mt-2 rounded-lg bg-muted px-3 py-2 text-[12px] text-ink-700">
                  {nextAppointment.reason}
                </p>
              )}
            </div>
          ) : (
            <div>
              <p className="text-[13px] text-ink-500">No upcoming appointment.</p>
              <Link
                to="/p/appointments"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-[12px] font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Book one
              </Link>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { to: "/p/records", label: "Add a record", icon: FolderOpen },
          { to: "/p/vitals", label: "Log BP or sugar", icon: Stethoscope },
          { to: "/p/share", label: "Share records", icon: Share2 },
          { to: "/p/emergency-card", label: "Emergency card", icon: Siren },
        ].map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="surface flex flex-col items-start gap-2 p-4 transition hover:-translate-y-0.5 hover:border-teal/40"
          >
            <a.icon className="h-4 w-4 text-teal" />
            <span className="text-[12.5px] font-semibold leading-snug text-ink">{a.label}</span>
          </Link>
        ))}
      </div>

      <SectionCard
        className="mt-4"
        title="Recent history"
        subtitle="Across every hospital you have used"
        action={
          <Link to="/p/timeline" className="text-[12px] font-semibold text-teal">
            Full timeline
          </Link>
        }
      >
        <ul className="space-y-3">
          {data.encounters.slice(0, 3).map((e) => (
            <li key={e.id} className="flex items-start gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal">
                <Stethoscope className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">{e.chiefComplaint || "Consultation"}</p>
                <p className="mt-0.5 text-[11.5px] text-ink-500">
                  {fmtTime(e.date)} · {new Date(e.date).toLocaleDateString("en-IN")} · {doctorName(e.doctorId)}
                </p>
                <div className="mt-1.5">
                  <HospitalChip hospitals={data.hospitals} hospitalId={e.hospitalId} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}