import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Droplet, Heart, Plus, Scale, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { addVital, deleteVital, getVitals } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { EmptyState, Loader, PageHeader, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/vitals")({
  head: () => ({ meta: [{ title: "Vitals — Meditrail" }] }),
  component: VitalsPage,
});

const TYPES = [
  { id: "bp", label: "Blood pressure", icon: Activity },
  { id: "glucose", label: "Blood sugar", icon: Droplet },
  { id: "weight", label: "Weight", icon: Scale },
  { id: "hr", label: "Heart rate", icon: Heart },
];

const RANGES = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
];

function VitalsPage() {
  const { patient } = usePatient();
  const [vitals, setVitals] = useState(null);
  const [type, setType] = useState("bp");
  const [range, setRange] = useState(30);
  const [form, setForm] = useState({ systolic: "", diastolic: "", value: "", context: "fasting", note: "" });
  const [saving, setSaving] = useState(false);

  const load = () => getVitals(patient.id).then(setVitals);

  useEffect(() => {
    if (patient?.id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  const within = useMemo(() => {
    const since = Date.now() - range * 864e5;
    return (vitals || []).filter((v) => new Date(v.ts).getTime() >= since);
  }, [vitals, range]);

  const bp = within.filter((v) => v.type === "bp").slice().reverse();
  const glucose = within.filter((v) => v.type === "glucose").slice().reverse();
  const weight = within.filter((v) => v.type === "weight").slice().reverse();
  const hr = within.filter((v) => v.type === "hr").slice().reverse();

  const save = async () => {
    const payload = {
      patientId: patient.id,
      type,
      unit: type === "bp" ? "mmHg" : type === "glucose" ? "mg/dL" : type === "weight" ? "kg" : "bpm",
      note: form.note,
    };
    if (type === "bp") {
      if (!form.systolic || !form.diastolic) {
        toast.error("Enter both blood pressure numbers");
        return;
      }
      payload.systolic = Number(form.systolic);
      payload.diastolic = Number(form.diastolic);
    } else {
      if (!form.value) {
        toast.error("Enter a value");
        return;
      }
      payload.value = Number(form.value);
      if (type === "glucose") payload.context = form.context;
    }
    setSaving(true);
    try {
      await addVital(payload);
      setForm({ systolic: "", diastolic: "", value: "", context: "fasting", note: "" });
      await load();
      toast.success("Reading saved");
    } catch {
      toast.error("Could not save the reading");
    } finally {
      setSaving(false);
    }
  };

  if (!vitals) return <Loader label="Loading your readings…" />;

  const avg = (arr, key) =>
    arr.length ? Math.round(arr.reduce((s, v) => s + (v[key] || 0), 0) / arr.length) : null;

  const bpWeek = (vitals || [])
    .filter((v) => v.type === "bp" && new Date(v.ts).getTime() >= Date.now() - 7 * 864e5);
  const bpPrev = (vitals || []).filter(
    (v) =>
      v.type === "bp" &&
      new Date(v.ts).getTime() < Date.now() - 7 * 864e5 &&
      new Date(v.ts).getTime() >= Date.now() - 14 * 864e5,
  );
  const weekSys = avg(bpWeek, "systolic");
  const prevSys = avg(bpPrev, "systolic");

  return (
    <div>
      <PageHeader
        title="Home monitoring"
        subtitle="Log readings in seconds. Your doctor sees them only with consent."
      />

      <SectionCard className="mb-5" title="Add a reading">
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setType(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] font-semibold transition",
                type === t.id ? "border-teal bg-teal text-white" : "border-border text-ink-700",
              )}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {type === "bp" ? (
            <>
              <input
                value={form.systolic}
                onChange={(e) => setForm({ ...form, systolic: e.target.value })}
                inputMode="numeric"
                placeholder="Systolic (top)"
                className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] num outline-none focus:border-teal"
              />
              <input
                value={form.diastolic}
                onChange={(e) => setForm({ ...form, diastolic: e.target.value })}
                inputMode="numeric"
                placeholder="Diastolic (bottom)"
                className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] num outline-none focus:border-teal"
              />
            </>
          ) : (
            <>
              <input
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                inputMode="decimal"
                placeholder={type === "glucose" ? "mg/dL" : type === "weight" ? "kg" : "bpm"}
                className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] num outline-none focus:border-teal"
              />
              {type === "glucose" && (
                <select
                  value={form.context}
                  onChange={(e) => setForm({ ...form, context: e.target.value })}
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
                >
                  <option value="fasting">Fasting</option>
                  <option value="post-meal">Post-meal</option>
                  <option value="random">Random</option>
                </select>
              )}
            </>
          )}
          <input
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="Note (optional)"
            className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
          />
          <button
            onClick={save}
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> {saving ? "Saving…" : "Add reading"}
          </button>
        </div>

        {weekSys && prevSys && (
          <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-[12px] text-ink-700">
            BP average this week <span className="font-semibold num">{weekSys}</span>
            {avg(bpWeek, "diastolic") ? `/${avg(bpWeek, "diastolic")}` : ""} — {weekSys > prevSys ? "higher" : "lower"} than last week ({prevSys}).
          </p>
        )}
      </SectionCard>

      <div className="mb-3 flex gap-1 rounded-full border border-border bg-card p-1">
        {RANGES.map((r) => (
          <button
            key={r.days}
            onClick={() => setRange(r.days)}
            className={cn(
              "flex-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition",
              range === r.days ? "bg-teal text-white" : "text-ink-500",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {bp.length > 1 && (
          <ChartCard
            title="Blood pressure"
            unit="mmHg"
            domain={[60, 180]}
            data={bp.map((v) => ({ label: shortDay(v.ts), systolic: v.systolic, diastolic: v.diastolic }))}
          >
            <Line type="monotone" dataKey="systolic" stroke="#10534F" strokeWidth={2.4} dot={{ r: 2 }} />
            <Line type="monotone" dataKey="diastolic" stroke="#43C5C2" strokeWidth={2.4} dot={{ r: 2 }} />
          </ChartCard>
        )}
        {glucose.length > 1 && (
          <ChartCard
            title="Blood sugar"
            unit="mg/dL"
            domain={[60, 280]}
            band={[70, 140]}
            data={glucose.map((v) => ({ label: shortDay(v.ts), value: v.value }))}
          >
            <Line type="monotone" dataKey="value" stroke="#F9A51A" strokeWidth={2.4} dot={{ r: 3 }} />
          </ChartCard>
        )}
        {weight.length > 1 && (
          <ChartCard
            title="Weight"
            unit="kg"
            domain={[55, 100]}
            data={weight.map((v) => ({ label: shortDay(v.ts), value: v.value }))}
          >
            <Line type="monotone" dataKey="value" stroke="#10534F" strokeWidth={2.4} dot={{ r: 3 }} />
          </ChartCard>
        )}
        {hr.length > 1 && (
          <ChartCard
            title="Heart rate"
            unit="bpm"
            domain={[50, 120]}
            data={hr.map((v) => ({ label: shortDay(v.ts), value: v.value }))}
          >
            <Line type="monotone" dataKey="value" stroke="#C2362B" strokeWidth={2.4} dot={{ r: 3 }} />
          </ChartCard>
        )}
      </div>

      <SectionCard className="mt-5" title="History" subtitle="Most recent first">
        {within.length === 0 ? (
          <EmptyState icon={Activity} title="No readings in this range" body="Add a reading above, or switch the range." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-ink-500">
                  <th className="py-2 pr-3">When</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Reading</th>
                  <th className="py-2 pr-3">Note</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {within.slice(0, 40).map((v) => (
                  <tr key={v.id} className="border-t border-border/60">
                    <td className="py-2 pr-3 text-ink-700">{fmtDateTime(v.ts)}</td>
                    <td className="py-2 pr-3 capitalize text-ink-500">
                      {v.type === "bp" ? "Blood pressure" : v.type === "glucose" ? `Sugar (${v.context || "random"})` : v.type}
                    </td>
                    <td className="py-2 pr-3 num font-medium">
                      {v.type === "bp" ? `${v.systolic}/${v.diastolic}` : v.value} {v.unit}
                    </td>
                    <td className="py-2 pr-3 text-ink-500">{v.note || "—"}</td>
                    <td className="py-2 text-right">
                      <button
                        onClick={async () => {
                          await deleteVital(v.id);
                          await load();
                          toast.success("Reading deleted");
                        }}
                        className="rounded-lg p-1.5 text-ink-500 hover:text-critical"
                        aria-label="Delete reading"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

const shortDay = (ts) =>
  new Date(ts).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

function ChartCard({ title, unit, domain, band, data, children }) {
  return (
    <div className="surface p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
        <span className="text-[11px] text-ink-500">{unit}</span>
      </div>
      <div className="h-[170px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
            {band && <ReferenceArea y1={band[0]} y2={band[1]} fill="#43C5C2" fillOpacity={0.12} />}
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#5B6464" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "#5B6464" }} tickLine={false} axisLine={false} domain={domain} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 12 }} />
            {children}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}