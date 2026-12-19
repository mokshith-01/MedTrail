import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Info } from "lucide-react";
import { toast } from "sonner";
import { useAdmin } from "@/lib/adminContext";
import { createHospital, getHospitals } from "@/lib/api";
import { AGE_GROUPS, DEPARTMENTS, buildAnalyticsDataset, countBy, suppress } from "@/lib/analytics";
import { downloadFile, toCsv } from "@/lib/format";
import { useT } from "@/lib/i18n";
import HospitalMultiSelect from "@/components/common/HospitalMultiSelect";
import { HospitalFormModal } from "@/components/common/EditHistoryControls";
import { PageHeader, SectionCard, Stat } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/a/analytics")({
  head: () => ({ meta: [{ title: "Analytics — Meditrail" }] }),
  component: AnalyticsPage,
});

const COLORS = ["#10534F", "#F9A51A", "#43C5C2", "#2B2F2F", "#C2362B"];

function AnalyticsPage() {
  const { hospital } = useAdmin();
  const t = useT();
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospitals, setSelectedHospitals] = useState([]);
  const [addHospitalOpen, setAddHospitalOpen] = useState(false);
  const [months, setMonths] = useState(18);
  const [department, setDepartment] = useState("all");
  const [ageGroup, setAgeGroup] = useState("all");
  const [scope, setScope] = useState("hospital");

  useEffect(() => {
    getHospitals().then(setHospitals).catch(() => {});
  }, []);

  const dataset = useMemo(() => buildAnalyticsDataset(), []);

  const records = useMemo(() => {
    const allowedIndices = selectedHospitals.length
      ? selectedHospitals.map((id) => {
          const idx = hospitals.findIndex((h) => h.id === id);
          return idx >= 0 ? idx % 3 : 0;
        })
      : null;
    const hospitalIndex = Math.max(
      0,
      hospitals.findIndex((h) => h.id === hospital?.id) % 3,
    );
    return dataset.filter((r) => {
      if (allowedIndices) {
        if (!allowedIndices.includes(r.hospitalIndex)) return false;
      } else if (scope === "hospital" && r.hospitalIndex !== hospitalIndex) {
        return false;
      }
      if (r.monthsAgo > months) return false;
      if (department !== "all" && r.department !== department) return false;
      if (ageGroup !== "all" && r.ageGroup !== ageGroup) return false;
      return true;
    });
  }, [dataset, hospital?.id, hospitals, selectedHospitals, scope, months, department, ageGroup]);

  const topDiagnoses = useMemo(
    () =>
      Object.entries(countBy(records, "diagnosis"))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7)
        .map(([name, value]) => ({ name: name.length > 26 ? `${name.slice(0, 24)}…` : name, value })),
    [records],
  );

  const monthly = useMemo(() => {
    const out = [];
    for (let m = months - 1; m >= 0; m -= 1) {
      const d = new Date();
      d.setMonth(d.getMonth() - m);
      out.push({
        label: d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
        visits: records.filter((r) => r.monthsAgo === m).length,
      });
    }
    return out;
  }, [records, months]);

  const byAge = useMemo(
    () => AGE_GROUPS.map((g) => ({ name: g, value: records.filter((r) => r.ageGroup === g).length })),
    [records],
  );

  const bySex = useMemo(
    () =>
      ["female", "male"].map((s) => ({
        name: s,
        value: records.filter((r) => r.sex === s).length,
      })),
    [records],
  );

  const byDepartment = useMemo(
    () => DEPARTMENTS.map((d) => ({ name: d, value: records.filter((r) => r.department === d).length })),
    [records],
  );

  const chronic = records.filter((r) => r.chronic).length;
  const abnormal = records.filter((r) => r.hba1cAbnormal).length;
  const repeat = records.filter((r) => r.repeatTest).length;
  const shared = records.filter((r) => r.sharedAcrossHospitals).length;

  const exportCsv = () => {
    const rows = [
      { metric: "Records in view", value: suppress(records.length) },
      { metric: "Chronic condition share", value: `${Math.round((chronic / (records.length || 1)) * 100)}%` },
      { metric: "Abnormal HbA1c share", value: `${Math.round((abnormal / (records.length || 1)) * 100)}%` },
      { metric: "Repeat test share", value: `${Math.round((repeat / (records.length || 1)) * 100)}%` },
      { metric: "Records shared across hospitals", value: suppress(shared) },
      ...topDiagnoses.map((d) => ({ metric: d.name, value: suppress(d.value) })),
    ];
    downloadFile(`meditrail-analytics-${Date.now()}.csv`, toCsv(rows), "text/csv");
  };

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Aggregated and anonymised. No patient identifiers anywhere in this view."
        actions={
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-3.5 py-2.5 text-[14px] font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        }
      />

      <div className="mb-4 space-y-3">
        <HospitalMultiSelect
          hospitals={hospitals}
          label={t("admin_filter_hospitals")}
          selectedIds={selectedHospitals}
          onChange={setSelectedHospitals}
          onAddHospital={() => setAddHospitalOpen(true)}
        />
        <div className="flex flex-wrap gap-2">
        <div className="flex gap-1 rounded-full border border-border bg-card p-1">
          {[
            { id: "hospital", label: "This hospital" },
            { id: "network", label: "Network benchmark" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setScope(s.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[14px] font-semibold",
                scope === s.id ? "bg-teal text-white" : "text-ink-500",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
        <select
          value={months}
          onChange={(e) => setMonths(Number(e.target.value))}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-[14px] font-medium text-ink-700 outline-none"
        >
          {[6, 12, 18].map((m) => (
            <option key={m} value={m}>
              Last {m} months
            </option>
          ))}
        </select>
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-[14px] font-medium text-ink-700 outline-none"
        >
          <option value="all">All departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={ageGroup}
          onChange={(e) => setAgeGroup(e.target.value)}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-[14px] font-medium text-ink-700 outline-none"
        >
          <option value="all">All ages</option>
          {AGE_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        </div>
      </div>

      <div className="mb-4 flex items-start gap-2 rounded-xl bg-teal-50 px-3.5 py-2.5">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
        <p className="text-[14px] leading-relaxed text-teal-900/80">
          Aggregated and anonymised. No patient identifiers. Cells with fewer than 5 records show
          &lt;5 to prevent re-identification.
        </p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Records in view" value={suppress(records.length)} hint={`${months} months`} />
        <Stat
          label="Chronic condition share"
          value={`${Math.round((chronic / (records.length || 1)) * 100)}%`}
          hint={`${suppress(chronic)} records`}
        />
        <Stat
          label="Abnormal HbA1c"
          value={`${Math.round((abnormal / (records.length || 1)) * 100)}%`}
          hint={`${suppress(abnormal)} records`}
        />
        <Stat
          label="Repeat tests"
          value={`${Math.round((repeat / (records.length || 1)) * 100)}%`}
          hint={`${suppress(shared)} shared across hospitals`}
          tone="orange"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Top diagnoses">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topDiagnoses} layout="vertical" margin={{ top: 4, right: 16, left: 40, bottom: 0 }}>
                <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 14, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={140}
                  tick={{ fontSize: 14.5, fill: "#5B6464" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 14 }}
                  formatter={(v) => [suppress(v), "records"]}
                />
                <Bar dataKey="value" fill="#10534F" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Monthly visit volume">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly} margin={{ top: 8, right: 10, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 14.5, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 14, fill: "#5B6464" }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 14 }}
                  formatter={(v) => [suppress(v), "visits"]}
                />
                <Line type="monotone" dataKey="visits" stroke="#F9A51A" strokeWidth={2.4} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Age distribution">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byAge} margin={{ top: 8, right: 10, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 14, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 14, fill: "#5B6464" }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 14 }}
                  formatter={(v) => [suppress(v), "records"]}
                />
                <Bar dataKey="value" fill="#43C5C2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Sex distribution">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={bySex} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={3}>
                  {bySex.map((entry, i) => (
                    <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 14 }}
                  formatter={(v, n) => [suppress(v), n]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <SectionCard className="mt-4" title="Department load">
        <div className="overflow-x-auto">
          <table className="w-full text-[14px]">
            <thead>
              <tr className="text-left text-[14px] uppercase tracking-wide text-ink-500">
                <th className="py-2 pr-3">Department</th>
                <th className="py-2 pr-3">Records</th>
                <th className="py-2">Share</th>
              </tr>
            </thead>
            <tbody>
              {byDepartment.map((d) => (
                <tr key={d.name} className="border-t border-border/60">
                  <td className="py-2 pr-3 font-medium text-ink">{d.name}</td>
                  <td className="py-2 pr-3 num">{suppress(d.value)}</td>
                  <td className="py-2 num text-ink-500">
                    {Math.round((d.value / (records.length || 1)) * 100)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
      <HospitalFormModal
        open={addHospitalOpen}
        onClose={() => setAddHospitalOpen(false)}
        onSave={async (payload) => {
          const created = await createHospital(payload);
          setHospitals((prev) => [...prev, created]);
          toast.success(t("hospital_added"));
        }}
      />
    </div>
  );
}