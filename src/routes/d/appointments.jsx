import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Clock } from "lucide-react";
import { useDoctor } from "@/lib/doctorContext";
import { getAppointmentsForDoctor, getPatients } from "@/lib/api";
import { fmtDate, fmtTime } from "@/lib/format";
import {
  EmptyState,
  HospitalChip,
  Loader,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/d/appointments")({
  head: () => ({ meta: [{ title: "Agenda — Meditrail" }] }),
  component: DoctorAppointments,
});

function DoctorAppointments() {
  const { doctor, hospital } = useDoctor();
  const [appointments, setAppointments] = useState(null);
  const [patients, setPatients] = useState([]);
  const [mode, setMode] = useState("day");

  useEffect(() => {
    if (!doctor?.id) return;
    Promise.all([getAppointmentsForDoctor(doctor.id), getPatients()]).then(([a, p]) => {
      setAppointments(a);
      setPatients(p);
    });
  }, [doctor?.id]);

  const grouped = useMemo(() => {
    const list = (appointments || []).filter((a) => a.status !== "cancelled");
    const now = new Date();
    const horizon = mode === "day" ? 1 : 7;
    const upcoming = list
      .filter((a) => {
        const d = new Date(a.start);
        return d >= new Date(now.toDateString()) && d <= new Date(now.getTime() + horizon * 864e5);
      })
      .sort((a, b) => new Date(a.start) - new Date(b.start));
    return upcoming;
  }, [appointments, mode]);

  if (!appointments) return <Loader label="Loading your agenda…" />;

  const patientName = (id) => patients.find((p) => p.id === id)?.name || "Patient";

  return (
    <div>
      <PageHeader
        title="Agenda"
        subtitle="Open an appointment to start the consultation and write the note."
        actions={<HospitalChip hospitals={[hospital].filter(Boolean)} hospitalId={doctor.hospitalId} />}
      />

      <div className="mb-4 flex gap-1 rounded-full border border-border bg-card p-1">
        {[
          { id: "day", label: "Today" },
          { id: "week", label: "Next 7 days" },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={cn(
              "flex-1 rounded-full px-3 py-2 text-[12.5px] font-semibold transition",
              mode === m.id ? "bg-teal text-white" : "text-ink-500",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      {grouped.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nothing in this window" body="New bookings appear here as soon as a patient books." />
      ) : (
        <div className="space-y-3">
          {grouped.map((a) => (
            <SectionCard key={a.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                      {fmtDate(a.start)}
                    </span>
                    <StatusPill status={a.status} />
                  </div>
                  <p className="mt-1.5 text-[14px] font-semibold text-ink">{patientName(a.patientId)}</p>
                  <p className="flex items-center gap-1.5 text-[12px] text-ink-500">
                    <Clock className="h-3.5 w-3.5" /> {fmtTime(a.start)} · {a.reason || "Consultation"}
                  </p>
                </div>
                <div className="flex gap-2">
                  {a.status === "completed" && a.encounterId ? (
                    <Link
                      to="/d/patient/$id"
                      params={{ id: a.patientId }}
                      className="rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
                    >
                      View record
                    </Link>
                  ) : (
                    <Link
                      to="/d/consult/$patientId"
                      params={{ patientId: a.patientId }}
                      search={{ appointmentId: a.id }}
                      className="rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white"
                    >
                      Start consultation
                    </Link>
                  )}
                </div>
              </div>
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}