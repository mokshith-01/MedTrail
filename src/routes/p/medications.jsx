import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Clock, Pencil, Pill as PillIcon, Plus } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { addMedication, deleteMedication, getMedications, logDose, updateMedication } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { ConfirmDeleteButton, EditedBadge } from "@/components/common/EditHistoryControls";
import { adherence, buildTodayDoses } from "@/lib/doses";
import { fmtDate } from "@/lib/format";
import {
  EmptyState,
  Loader,
  PageHeader,
  Pill,
  SectionCard,
  StatusPill,
} from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/medications")({
  head: () => ({ meta: [{ title: "Medications — Meditrail" }] }),
  component: MedicationsPage,
});

const FREQ = [
  { label: "Once daily", value: 1, times: ["09:00"] },
  { label: "Twice daily", value: 2, times: ["08:00", "20:00"] },
  { label: "Three times", value: 3, times: ["08:00", "14:00", "20:00"] },
  { label: "At bedtime", value: 1, times: ["22:00"] },
];

function MedicationsPage() {
  const { patient } = usePatient();
  const t = useT();
  const [meds, setMeds] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", dose: "", freq: 1, instructions: "" });
  const [saving, setSaving] = useState(false);

  const load = () => getMedications(patient.id).then(setMeds);

  useEffect(() => {
    if (patient?.id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  const doses = useMemo(() => buildTodayDoses(meds || []), [meds]);
  const active = (meds || []).filter((m) => m.status === "active");
  const past = (meds || []).filter((m) => m.status !== "active");

  const act = async (dose, status) => {
    await logDose(dose.medication, {
      scheduledFor: dose.scheduledFor,
      takenAt: new Date().toISOString(),
      status,
    });
    await load();
    toast.success(status === "taken" ? "Dose recorded" : status === "snoozed" ? "Snoozed 10 minutes" : "Skipped");
  };

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("Enter the medicine name");
      return;
    }
    setSaving(true);
    try {
      const preset = FREQ.find((f) => f.value === form.freq) || FREQ[0];
      if (editingId) {
        const prev = (meds || []).find((m) => m.id === editingId);
        await updateMedication(
          editingId,
          {
            name: form.name,
            dose: form.dose,
            timesPerDay: preset.value,
            times: preset.times,
            instructions: form.instructions,
          },
          prev,
        );
        setEditingId(null);
        toast.success(t("common_saved"));
      } else {
        await addMedication({
          patientId: patient.id,
          name: form.name,
          dose: form.dose,
          timesPerDay: preset.value,
          times: preset.times,
          instructions: form.instructions,
          prescribedBy: "Added by patient",
        });
        toast.success(t("common_saved"));
      }
      setForm({ name: "", dose: "", freq: 1, instructions: "" });
      setShowAdd(false);
      await load();
    } catch {
      toast.error("Could not add the medicine");
    } finally {
      setSaving(false);
    }
  };

  if (!meds) return <Loader label="Loading your medicines…" />;

  const week = adherence(meds, 7);
  const month = adherence(meds, 30);

  return (
    <div>
      <PageHeader
        title="Medications"
        subtitle="Doses, reminders and how consistently you have been taking them."
        actions={
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[14px] font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Add medicine
          </button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="surface p-4">
          <p className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">Adherence (7 days)</p>
          <p className="mt-1.5 text-[24px] font-semibold num text-teal">{week === null ? "—" : `${week}%`}</p>
        </div>
        <div className="surface p-4">
          <p className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">Adherence (30 days)</p>
          <p className="mt-1.5 text-[24px] font-semibold num text-teal">{month === null ? "—" : `${month}%`}</p>
        </div>
        <div className="surface p-4">
          <p className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">Active medicines</p>
          <p className="mt-1.5 text-[24px] font-semibold num text-ink">{active.length}</p>
        </div>
      </div>

      {showAdd && (
        <SectionCard className="mb-5" title="Add a medicine" subtitle="It will appear in today's schedule immediately.">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Medicine name"
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
            />
            <input
              value={form.dose}
              onChange={(e) => setForm({ ...form, dose: e.target.value })}
              placeholder="Dose (e.g. 500 mg)"
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
            />
            <select
              value={form.freq}
              onChange={(e) => setForm({ ...form, freq: Number(e.target.value) })}
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
            >
              {FREQ.map((f, i) => (
                <option key={f.label} value={f.value} disabled={FREQ.findIndex((x) => x.value === f.value) !== i}>
                  {f.label}
                </option>
              ))}
            </select>
            <input
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              placeholder="Instructions (after food, etc.)"
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
            />
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={submit}
              disabled={saving}
              className="rounded-xl bg-teal px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save medicine"}
            </button>
            <button
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-border px-4 py-2.5 text-[14px] font-semibold text-ink-700"
            >
              Cancel
            </button>
          </div>
        </SectionCard>
      )}

      <SectionCard className="mb-5" title="Today's schedule" subtitle="Taken, snoozed or skipped doses are recorded">
        {doses.length === 0 ? (
          <p className="text-[14px] text-ink-500">No doses scheduled today.</p>
        ) : (
          <ul className="space-y-2">
            {doses.map((dose) => (
              <li
                key={dose.scheduledFor}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-3 py-2.5"
              >
                <span className="flex items-center gap-1.5 text-[14px] font-semibold text-ink-500 num">
                  <Clock className="h-3.5 w-3.5" /> {dose.time}
                </span>
                <span className="flex-1 text-[14px] font-medium text-ink">
                  {dose.medication.name} {dose.medication.dose}
                </span>
                {dose.status === "pending" ? (
                  <span className="flex gap-1.5">
                    <button
                      onClick={() => act(dose, "taken")}
                      className="rounded-lg bg-teal px-2.5 py-1.5 text-[14px] font-semibold text-white"
                    >
                      Taken
                    </button>
                    <button
                      onClick={() => act(dose, "snoozed")}
                      className="rounded-lg border border-border px-2.5 py-1.5 text-[14px] font-semibold text-ink-700"
                    >
                      Snooze
                    </button>
                    <button
                      onClick={() => act(dose, "missed")}
                      className="rounded-lg border border-border px-2.5 py-1.5 text-[14px] font-semibold text-ink-500"
                    >
                      Skip
                    </button>
                  </span>
                ) : (
                  <Pill tone={dose.status === "taken" ? "success" : dose.status === "snoozed" ? "orange" : "critical"}>
                    {dose.status === "taken" && <Check className="h-3 w-3" />}
                    {dose.status}
                  </Pill>
                )}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Current medicines" subtitle="Prescribed or added by you">
        {active.length === 0 ? (
          <EmptyState icon={PillIcon} title="No active medicines" body="Anything prescribed to you appears here automatically." />
        ) : (
          <ul className="divide-y divide-border">
            {active.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-ink">
                    {m.name} {m.dose}
                  </p>
                  <p className="mt-0.5 text-[14px] text-ink-500">
                    {(m.times || []).join(", ") || `${m.timesPerDay}× daily`}
                    {m.instructions ? ` · ${m.instructions}` : ""}
                  </p>
                  <p className="mt-0.5 text-[14px] text-ink-500">
                    {m.prescribedBy ? `Prescribed by ${m.prescribedBy}` : "Added by you"}
                    {m.hospitalName ? ` · ${m.hospitalName}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <EditedBadge
                    entity="Medication"
                    id={m.id}
                    onRestore={async (snap) => {
                      const { id, created_date, updated_date, created_by, ...rest } = snap;
                      await updateMedication(m.id, rest, m);
                      await load();
                    }}
                  />
                  <StatusPill status={m.status} />
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(m.id);
                      setForm({
                        name: m.name || "",
                        dose: m.dose || "",
                        freq: m.timesPerDay || 1,
                        instructions: m.instructions || "",
                      });
                      setShowAdd(true);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-border px-3 text-[14px] font-semibold text-ink-700"
                  >
                    <Pencil className="h-4 w-4" /> {t("common_edit")}
                  </button>
                  <button
                    onClick={async () => {
                      await updateMedication(m.id, { status: "stopped", endDate: new Date().toISOString() }, m);
                      await load();
                      toast.success("Marked as stopped");
                    }}
                    className="min-h-[48px] rounded-xl border border-border px-3 text-[14px] font-semibold text-ink-500"
                  >
                    Stop
                  </button>
                  <ConfirmDeleteButton
                    iconOnly
                    onConfirm={async () => {
                      await deleteMedication(m.id);
                      await load();
                      toast.success(t("common_deleted"));
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {past.length > 0 && (
        <SectionCard className="mt-4" title="Previous medicines">
          <ul className="divide-y divide-border">
            {past.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="text-[14px] font-medium text-ink">
                    {m.name} {m.dose}
                  </p>
                  <p className="text-[14px] text-ink-500">
                    {fmtDate(m.startDate)} → {m.endDate ? fmtDate(m.endDate) : "—"}
                  </p>
                </div>
                <Pill tone={m.status === "stopped" ? "critical" : "neutral"}>{m.status}</Pill>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}