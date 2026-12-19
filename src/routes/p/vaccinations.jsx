import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, Check, Clock, Syringe } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { getHospitals, getVaccinations, recordVaccination } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import {
  EmptyState,
  HospitalChip,
  Loader,
  PageHeader,
  Pill,
  SectionCard,
} from "@/components/common/Primitives";

export const Route = createFileRoute("/p/vaccinations")({
  head: () => ({ meta: [{ title: "Vaccinations — Meditrail" }] }),
  component: VaccinationsPage,
});

function VaccinationsPage() {
  const { patient } = usePatient();
  const [items, setItems] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [recording, setRecording] = useState(null);
  const [batch, setBatch] = useState("");
  const [givenOn, setGivenOn] = useState(new Date().toISOString().slice(0, 10));

  const load = () => getVaccinations(patient.id).then(setItems);

  useEffect(() => {
    if (!patient?.id) return;
    load();
    getHospitals().then(setHospitals);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  if (!items) return <Loader label="Loading the schedule…" />;

  const today = Date.now();
  const given = items.filter((v) => v.givenDate);
  const overdue = items.filter((v) => !v.givenDate && v.dueDate && new Date(v.dueDate).getTime() < today);
  const due = items.filter((v) => !v.givenDate && v.dueDate && new Date(v.dueDate).getTime() >= today);
  const schedule = items[0]?.schedule === "child" ? "child" : "adult";

  const record = async () => {
    await recordVaccination(recording.id, {
      givenDate: new Date(`${givenOn}T09:00:00`).toISOString(),
      batchNo: batch || "—",
      hospitalId: recording.hospitalId || hospitals[0]?.id,
    });
    await load();
    setRecording(null);
    setBatch("");
    toast.success("Dose recorded");
  };

  return (
    <div>
      <PageHeader
        title="Vaccinations"
        subtitle={
          schedule === "child"
            ? "Childhood immunisation schedule, computed from the date of birth."
            : "Adult schedule: boosters, annual flu and pneumococcal protection."
        }
      />

      {overdue.length > 0 && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#F3CFCB] bg-[#FBE7E5] px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 text-critical" />
          <p className="text-[12.5px] leading-relaxed text-ink-700">
            <span className="font-semibold text-critical">{overdue.length} dose{overdue.length > 1 ? "s" : ""} overdue.</span>{" "}
            {overdue.map((v) => `${v.vaccine} (dose ${v.doseNo})`).join(", ")}. Speak to your doctor
            about catch-up.
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <SectionCard title="Due and overdue" subtitle="Record a dose once it has been given">
            {(overdue.length + due.length) === 0 ? (
              <p className="text-[13px] text-ink-500">Everything on this schedule is up to date.</p>
            ) : (
              <ul className="divide-y divide-border">
                {[...overdue, ...due].map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-ink">
                        {v.vaccine} · dose {v.doseNo}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-ink-500">
                        Due {fmtDate(v.dueDate)}
                        {v.schedule === "child" ? " · childhood schedule" : " · adult schedule"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Pill tone={new Date(v.dueDate).getTime() < today ? "critical" : "orange"}>
                        {new Date(v.dueDate).getTime() < today ? "overdue" : "due"}
                      </Pill>
                      <button
                        onClick={() => setRecording(v)}
                        className="rounded-lg border border-teal/40 px-2.5 py-1.5 text-[11.5px] font-semibold text-teal"
                      >
                        Record dose
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {recording && (
            <SectionCard title={`Record ${recording.vaccine}`} subtitle="Batch number comes from the vaccine vial">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Date given</span>
                  <input
                    type="date"
                    value={givenOn}
                    onChange={(e) => setGivenOn(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Batch number</span>
                  <input
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    placeholder="e.g. MR-7742"
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
                  />
                </label>
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={record} className="rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white">
                  Save dose
                </button>
                <button
                  onClick={() => setRecording(null)}
                  className="rounded-xl border border-border px-4 py-2.5 text-[13px] font-semibold text-ink-700"
                >
                  Cancel
                </button>
              </div>
            </SectionCard>
          )}

          <SectionCard title="Completed" subtitle={`${given.length} doses recorded`}>
            {given.length === 0 ? (
              <EmptyState icon={Syringe} title="No doses recorded yet" />
            ) : (
              <ul className="divide-y divide-border">
                {given
                  .slice()
                  .sort((a, b) => new Date(b.givenDate) - new Date(a.givenDate))
                  .map((v) => (
                    <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                          <Check className="h-3.5 w-3.5 text-teal" /> {v.vaccine} · dose {v.doseNo}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-ink-500">
                          {fmtDate(v.givenDate)}
                          {v.batchNo ? ` · batch ${v.batchNo}` : ""}
                        </p>
                      </div>
                      <HospitalChip hospitals={hospitals} hospitalId={v.hospitalId} />
                    </li>
                  ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div>
          <SectionCard title="How this schedule works">
            <p className="text-[12.5px] leading-relaxed text-ink-500">
              {schedule === "child"
                ? "Due dates are computed from the date of birth using a national-style childhood schedule: birth doses, then 6, 10 and 14 weeks, 9 months, 16–24 months, 5 years and 10 years."
                : "The adult schedule tracks tetanus-diphtheria boosters every ten years, an annual influenza vaccine, and pneumococcal protection for adults with chronic conditions."}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-ink-500">
              <Clock className="h-3.5 w-3.5" /> Reminders appear 2 weeks before a dose is due.
            </p>
            <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-[11px] leading-relaxed text-ink-500">
              Prototype schedule for demonstration. Always follow your paediatrician's advice.
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}