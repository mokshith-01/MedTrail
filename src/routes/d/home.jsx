import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Clock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useDoctor } from "@/lib/doctorContext";
import {
  getAppointmentsForDoctor,
  getDoctorConsents,
  getDoctorPatients,
  getPatients,
  getLabReports,
} from "@/lib/api";
import { fmtTime, fmtDate } from "@/lib/format";
import {
  EmptyState,
  HospitalChip,
  Loader,
  PageHeader,
  Pill,
  SectionCard,
  StatusPill,
} from "@/components/common/Primitives";

export const Route = createFileRoute("/d/home")({
  head: () => ({ meta: [{ title: "Today — Meditrail" }] }),
  component: DoctorHome,
});

function DoctorHome() {
  const { doctor, hospital } = useDoctor();
  const [appointments, setAppointments] = useState(null);
  const [patients, setPatients] = useState([]);
  const [allPatients, setAllPatients] = useState([]);
  const [pending, setPending] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (!doctor?.id) return;
    let active = true;
    (async () => {
      const [appts, mine, consents, everyone] = await Promise.all([
        getAppointmentsForDoctor(doctor.id),
        getDoctorPatients(doctor.id),
        getDoctorConsents(doctor.id),
        getPatients(),
      ]);
      if (!active) return;
      setAppointments(appts);
      setPatients(mine);
      setAllPatients(everyone);
      setPending(consents.filter((c) => c.status === "requested"));

      const critical = [];
      for (const p of mine) {
        const labs = await getLabReports(p.id);
        labs.slice(0, 6).forEach((r) => {
          (r.tests || []).forEach((t) => {
            if (t.flag === "critical")
              critical.push({ patient: p, test: t, report: r });
          });
        });
      }
      if (active) setAlerts(critical);
    })();
    return () => {
      active = false;
    };
  }, [doctor?.id]);

  if (!appointments) return <Loader label="Loading your clinic…" />;

  const today = new Date().toDateString();
  const todayAppts = appointments
    .filter((a) => new Date(a.start).toDateString() === today && a.status !== "cancelled")
    .sort((a, b) => new Date(a.start) - new Date(b.start));
  const patientName = (id) => allPatients.find((p) => p.id === id)?.name || "Patient";

  return (
    <div>
      <PageHeader
        title={`Good day, ${doctor.name.replace(/^Dr\.?\s*/, "Dr ")}`}
        subtitle={`${doctor.department} · ${hospital?.name || ""}`}
        actions={<HospitalChip hospitals={[hospital].filter(Boolean)} hospitalId={doctor.hospitalId} />}
      />

      {doctor.status !== "verified" && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#F3CFCB] bg-[#FBE7E5] px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 text-critical" />
          <p className="text-[12.5px] leading-relaxed text-ink-700">
            <span className="font-semibold text-critical">
              Your verification is {doctor.status}.
            </span>{" "}
            Patient records stay locked until a hospital admin approves your registration.
            {doctor.statusReason ? ` Reason: ${doctor.statusReason}` : ""}
          </p>
        </div>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Today</p>
          <p className="mt-1.5 text-[24px] font-semibold num text-teal">{todayAppts.length}</p>
          <p className="text-[11px] text-ink-500">appointments</p>
        </div>
        <div className="surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Consented patients</p>
          <p className="mt-1.5 text-[24px] font-semibold num text-teal">{patients.length}</p>
          <p className="text-[11px] text-ink-500">active consents</p>
        </div>
        <div className="surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Pending requests</p>
          <p className="mt-1.5 text-[24px] font-semibold num text-ink">{pending.length}</p>
          <p className="text-[11px] text-ink-500">waiting for the patient</p>
        </div>
      </div>

      {alerts.length > 0 && (
        <SectionCard className="mb-4" title="Critical results in your consented patients">
          <ul className="space-y-2">
            {alerts.slice(0, 4).map((a, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-[#FBE7E5] px-3 py-2">
                <AlertTriangle className="h-3.5 w-3.5 text-critical" />
                <span className="text-[12.5px] font-semibold text-critical">{a.test.name} {a.test.value} {a.test.unit}</span>
                <span className="text-[12px] text-ink-700">
                  · {a.patient.name} · {a.report.title}
                </span>
                <Link
                  to="/d/patient/$id"
                  params={{ id: a.patient.id }}
                  className="ml-auto text-[11.5px] font-semibold text-teal"
                >
                  Open
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <SectionCard title="Today's agenda" subtitle={fmtDate(new Date())}>
          {todayAppts.length === 0 ? (
            <EmptyState icon={CalendarDays} title="Nothing booked today" body="Your next appointments appear here." />
          ) : (
            <ul className="space-y-2">
              {todayAppts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                  <span className="flex items-center gap-1 text-[12px] font-semibold num text-ink-500">
                    <Clock className="h-3.5 w-3.5" /> {fmtTime(a.start)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">{patientName(a.patientId)}</p>
                    <p className="text-[11.5px] text-ink-500">{a.reason || "Consultation"}</p>
                  </div>
                  <StatusPill status={a.status} />
                  <Link
                    to="/d/consult/$patientId"
                    params={{ patientId: a.patientId }}
                    search={{ appointmentId: a.id }}
                    className="rounded-lg bg-teal px-2.5 py-1.5 text-[11.5px] font-semibold text-white"
                  >
                    Start
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Patients with access" subtitle="Live consents only">
          {patients.length === 0 ? (
            <EmptyState icon={Users} title="No consented patients" body="Search a patient and request access." />
          ) : (
            <ul className="divide-y divide-border">
              {patients.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{p.name}</p>
                    <p className="text-[11px] text-ink-500">
                      {p.tesseraId} ·{" "}
                      {p.consent?.expiresAt
                        ? `${Math.max(0, Math.round((new Date(p.consent.expiresAt) - Date.now()) / 3600000))} h left`
                        : "until revoked"}
                    </p>
                  </div>
                  <Link
                    to="/d/patient/$id"
                    params={{ id: p.id }}
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-teal"
                  >
                    Open <ArrowRight className="h-3 w-3" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {pending.length > 0 && (
        <SectionCard className="mt-4" title="Awaiting patient approval">
          <ul className="space-y-2">
            {pending.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2">
                <div>
                  <p className="text-[12.5px] font-medium text-ink">{patientName(c.patientId)}</p>
                  <p className="text-[11px] text-ink-500">{c.reason}</p>
                </div>
                <Pill tone="orange">
                  <ShieldCheck className="h-3 w-3" /> requested
                </Pill>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}