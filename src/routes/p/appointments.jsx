import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Clock, Plus, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import {
  bookAppointment,
  cancelAppointment,
  createConsentFromOtp,
  createHospital,
  deleteAppointment,
  getAppointmentsForPatient,
  getBookedSlots,
  getDoctors,
  getHospitals,
  rescheduleAppointment,
} from "@/lib/api";
import { useT } from "@/lib/i18n";
import HospitalMultiSelect from "@/components/common/HospitalMultiSelect";
import { ConfirmDeleteButton, HospitalFormModal } from "@/components/common/EditHistoryControls";
import { fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import {
  EmptyState,
  HospitalChip,
  Loader,
  PageHeader,
  Pill,
  SectionCard,
  StatusPill,
} from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/appointments")({
  head: () => ({ meta: [{ title: "Appointments — Meditrail" }] }),
  component: AppointmentsPage,
});

const SLOTS = [];
for (let h = 9; h < 17; h += 1) {
  SLOTS.push(`${String(h).padStart(2, "0")}:00`);
  SLOTS.push(`${String(h).padStart(2, "0")}:30`);
}

function AppointmentsPage() {
  const { patient, actor } = usePatient();
  const t = useT();
  const [appointments, setAppointments] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [filterHospitals, setFilterHospitals] = useState([]);
  const [addHospitalOpen, setAddHospitalOpen] = useState(false);
  const [tab, setTab] = useState("upcoming");
  const [showBook, setShowBook] = useState(false);
  const [hospitalId, setHospitalId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(new Date(Date.now() + 864e5).toISOString().slice(0, 10));
  const [slot, setSlot] = useState("");
  const [reason, setReason] = useState("");
  const [share, setShare] = useState(false);
  const [booked, setBooked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [rescheduleId, setRescheduleId] = useState(null);
  const [cancelId, setCancelId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  const load = () => getAppointmentsForPatient(patient.id).then(setAppointments);

  useEffect(() => {
    if (!patient?.id) return;
    load();
    Promise.all([getDoctors(), getHospitals()]).then(([d, h]) => {
      setDoctors(d);
      setHospitals(h);
      setHospitalId(h[0]?.id || "");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  useEffect(() => {
    if (!doctorId || !date) return;
    getBookedSlots(doctorId, new Date(`${date}T09:00:00`).toISOString()).then(setBooked);
  }, [doctorId, date]);

  const hospitalDoctors = useMemo(
    () =>
      doctors.filter((d) => {
        const affiliated = Array.isArray(d.hospitalIds) && d.hospitalIds.length ? d.hospitalIds : [d.hospitalId];
        return affiliated.includes(hospitalId) && d.status === "verified";
      }),
    [doctors, hospitalId],
  );

  const scopedAppointments = useMemo(
    () =>
      (appointments || []).filter((a) =>
        filterHospitals.length ? filterHospitals.includes(a.hospitalId) : true,
      ),
    [appointments, filterHospitals],
  );

  const upcoming = scopedAppointments
    .filter((a) => a.status === "booked" && new Date(a.start) >= new Date(Date.now() - 3600e3))
    .sort((a, b) => new Date(a.start) - new Date(b.start));
  const past = scopedAppointments
    .filter((a) => !upcoming.includes(a))
    .sort((a, b) => new Date(b.start) - new Date(a.start));

  const doctorName = (id) => doctors.find((d) => d.id === id)?.name || "Doctor";

  const book = async () => {
    if (!doctorId || !slot) {
      toast.error("Choose a doctor and a slot");
      return;
    }
    setBusy(true);
    try {
      const start = new Date(`${date}T${slot}:00`);
      const end = new Date(start.getTime() + 30 * 60000);
      await bookAppointment({
        patientId: patient.id,
        doctorId,
        hospitalId,
        start: start.toISOString(),
        end: end.toISOString(),
        reason,
      });
      if (share) {
        await createConsentFromOtp({
          patientId: patient.id,
          doctorId,
          hospitalId,
          scope: ["encounters", "labs", "medications", "vaccinations", "vitals", "allergies-conditions"],
          hours: 24 * 7,
          doctorName: doctorName(doctorId),
        });
      }
      await load();
      setShowBook(false);
      setSlot("");
      setReason("");
      setShare(false);
      toast.success("Appointment booked");
    } catch {
      toast.error("Could not book the appointment");
    } finally {
      setBusy(false);
    }
  };

  if (!appointments) return <Loader label="Loading appointments…" />;

  const list = tab === "upcoming" ? upcoming : past;

  return (
    <div>
      <PageHeader
        title="Appointments"
        subtitle="Book, move or cancel a visit. The clinic is notified each time."
        actions={
          <button
            onClick={() => setShowBook((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[14px] font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Book appointment
          </button>
        }
      />

      {showBook && (
        <SectionCard className="mb-5" title="New appointment" subtitle="Slots already taken are hidden">
          <div className="grid gap-3 sm:grid-cols-2">
            <HospitalMultiSelect
              hospitals={hospitals}
              single
              selectedIds={hospitalId ? [hospitalId] : []}
              onChange={(ids) => {
                setHospitalId(ids[0] || "");
                setDoctorId("");
                setSlot("");
              }}
              onAddHospital={() => setAddHospitalOpen(true)}
            />
            <select
              value={doctorId}
              onChange={(e) => {
                setDoctorId(e.target.value);
                setSlot("");
              }}
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
            >
              <option value="">Choose a doctor</option>
              {hospitalDoctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.department}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => {
                setDate(e.target.value);
                setSlot("");
              }}
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
            />
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for visit"
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
            />
          </div>

          <div className="mt-4">
            <p className="mb-2 text-[14px] font-semibold uppercase tracking-wide text-ink-500">
              Available slots
            </p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {SLOTS.map((s) => {
                const iso = new Date(`${date}T${s}:00`).toISOString();
                const taken = booked.includes(iso);
                return (
                  <button
                    key={s}
                    disabled={taken || !doctorId}
                    onClick={() => setSlot(s)}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-[14px] font-medium num transition",
                      slot === s
                        ? "border-teal bg-teal text-white"
                        : taken
                          ? "border-border/60 bg-muted text-ink-500 line-through"
                          : "border-border text-ink-700 hover:border-teal/50",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="mt-4 flex items-start gap-2 rounded-xl bg-teal-50 px-3 py-2.5 text-[14px] text-teal-900">
            <input
              type="checkbox"
              checked={share}
              onChange={(e) => setShare(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#10534F]"
            />
            <span>
              Share my records with {doctorId ? doctorName(doctorId) : "this doctor"} for 7 days
              (optional, off by default).
            </span>
          </label>

          <div className="mt-3 flex gap-2">
            <button
              onClick={book}
              disabled={busy}
              className="rounded-xl bg-teal px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Booking…" : "Confirm booking"}
            </button>
            <button
              onClick={() => setShowBook(false)}
              className="rounded-xl border border-border px-4 py-2.5 text-[14px] font-semibold text-ink-700"
            >
              Cancel
            </button>
          </div>
        </SectionCard>
      )}

      <div className="mb-4">
        <HospitalMultiSelect
          hospitals={hospitals}
          selectedIds={filterHospitals}
          onChange={setFilterHospitals}
          onAddHospital={() => setAddHospitalOpen(true)}
        />
      </div>

      <div className="mb-4 flex gap-1 rounded-full border border-border bg-card p-1">
        {[
          { id: "upcoming", label: `Upcoming (${upcoming.length})` },
          { id: "past", label: "Past" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex-1 rounded-full px-3 py-2 text-[14px] font-semibold transition",
              tab === t.id ? "bg-teal text-white" : "text-ink-500",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={tab === "upcoming" ? "No upcoming appointments" : "No past appointments"}
          body="Book a visit and it will appear here with reminders 24 hours and 1 hour before."
        />
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <article key={a.id} className="surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                      {fmtDate(a.start)}
                    </span>
                    <StatusPill status={a.status} />
                    {a.rescheduledFrom && <Pill tone="orange">Rescheduled</Pill>}
                  </div>
                  <p className="mt-1.5 text-[14.5px] font-semibold text-ink">{doctorName(a.doctorId)}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[14px] text-ink-500">
                    <Clock className="h-3.5 w-3.5" /> {fmtTime(a.start)} · {a.reason || "Consultation"}
                  </p>
                  <div className="mt-1.5">
                    <HospitalChip hospitals={hospitals} hospitalId={a.hospitalId} />
                  </div>
                  {a.rescheduledFrom && (
                    <p className="mt-1.5 text-[14px] text-ink-500">
                      Moved from {fmtDateTime(a.rescheduledFrom)}
                    </p>
                  )}
                  {a.cancelReason && (
                    <p className="mt-1.5 text-[14px] text-critical">Cancelled: {a.cancelReason}</p>
                  )}
                </div>

                {a.status === "booked" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setRescheduleId(rescheduleId === a.id ? null : a.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[14px] font-semibold text-ink-700"
                    >
                      <RefreshCw className="h-3 w-3" /> Move
                    </button>
                    <button
                      onClick={() => setCancelId(cancelId === a.id ? null : a.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[14px] font-semibold text-critical"
                    >
                      <X className="h-4 w-4" /> Cancel
                    </button>
                  </div>
                )}
                <ConfirmDeleteButton
                  iconOnly
                  onConfirm={async () => {
                    await deleteAppointment(a.id);
                    await load();
                    toast.success(t("common_deleted"));
                  }}
                />
              </div>

              {rescheduleId === a.id && (
                <div className="mt-3 rounded-xl bg-muted p-3">
                  <p className="mb-2 text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                    Pick a new slot for {fmtDate(a.start)}
                  </p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {SLOTS.map((s) => (
                      <button
                        key={s}
                        onClick={async () => {
                          const start = new Date(a.start);
                          const [h, m] = s.split(":").map(Number);
                          start.setHours(h, m, 0, 0);
                          await rescheduleAppointment(a, start.toISOString(), new Date(start.getTime() + 30 * 60000).toISOString());
                          await load();
                          setRescheduleId(null);
                          toast.success("Appointment moved");
                        }}
                        className="rounded-lg border border-border bg-card px-2 py-1.5 text-[14px] num"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {cancelId === a.id && (
                <div className="mt-3 rounded-xl bg-muted p-3">
                  <input
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancelling"
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-[14px] outline-none focus:border-teal"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={async () => {
                        await cancelAppointment(a, cancelReason);
                        await load();
                        setCancelId(null);
                        setCancelReason("");
                        toast.success("Appointment cancelled");
                      }}
                      className="rounded-lg bg-critical px-3 py-1.5 text-[14px] font-semibold text-white"
                    >
                      Confirm cancellation
                    </button>
                    <button
                      onClick={() => setCancelId(null)}
                      className="rounded-lg border border-border px-3 py-1.5 text-[14px] font-semibold text-ink-700"
                    >
                      Keep it
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <HospitalFormModal
        open={addHospitalOpen}
        onClose={() => setAddHospitalOpen(false)}
        onSave={async (payload) => {
          const created = await createHospital(payload);
          setHospitals((prev) => [...prev, created]);
          setHospitalId(created.id);
          toast.success(t("hospital_added"));
        }}
      />
      <span className="hidden">{actor.label}</span>
    </div>
  );
}