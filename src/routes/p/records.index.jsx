import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ExternalLink, FolderOpen, Plus, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { getHospitals, getLabReports } from "@/lib/api";
import { labSeries } from "@/lib/flags";
import { explainLab } from "@/lib/glossary";
import { fmtDate } from "@/lib/format";
import {
  EmptyState,
  FlagBadge,
  HospitalChip,
  Loader,
  PageHeader,
  Pill,
  SectionCard,
} from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/records/")({
  head: () => ({ meta: [{ title: "Records — Meditrail" }] }),
  component: RecordsPage,
});

function RecordsPage() {
  const { patient } = usePatient();
  const [reports, setReports] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [testName, setTestName] = useState("");
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    if (!patient?.id) return;
    let active = true;
    Promise.all([getLabReports(patient.id), getHospitals()]).then(([r, h]) => {
      if (!active) return;
      setReports(r);
      setHospitals(h);
    });
    return () => {
      active = false;
    };
  }, [patient?.id]);

  const testNames = useMemo(() => {
    const set = new Set();
    (reports || []).forEach((r) => (r.tests || []).forEach((t) => set.add(t.name)));
    return Array.from(set).sort();
  }, [reports]);

  useEffect(() => {
    if (!testName && testNames.length) {
      setTestName(testNames.find((n) => /hba1c/i.test(n)) || testNames[0]);
    }
  }, [testNames, testName]);

  const series = useMemo(() => labSeries(reports || [], testName || ""), [reports, testName]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (reports || []).filter((r) => {
      if (tab === "labs" && r.category === "imaging") return false;
      if (tab === "imaging" && r.category !== "imaging") return false;
      if (tab === "uploads" && r.source !== "patient-uploaded") return false;
      if (!q) return true;
      return `${r.title} ${JSON.stringify(r.tests || [])} ${r.findingsText || ""}`.toLowerCase().includes(q);
    });
  }, [reports, query, tab]);

  const openFile = async (fileKey) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileKey });
      window.open(signed_url, "_blank");
    } catch {
      toast.error("This file could not be opened");
    }
  };

  if (!reports) return <Loader label="Loading reports…" />;

  const first = series[0];
  const last = series[series.length - 1];
  const change = first && last && first.value ? ((last.value - first.value) / first.value) * 100 : null;

  return (
    <div>
      <PageHeader
        title="Records"
        subtitle="Every lab report, image and uploaded document, searchable and chartable."
        actions={
          <Link
            to="/p/records/add"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Add a record
          </Link>
        }
      />

      <div className="mb-5 flex gap-1 rounded-full border border-border bg-card p-1">
        {[
          { id: "all", label: "All" },
          { id: "labs", label: "Lab reports" },
          { id: "imaging", label: "Imaging" },
          { id: "uploads", label: "Uploaded by me" },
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

      <SectionCard className="mb-5" title="Compare a test over time" subtitle="Click any point to see the source report">
        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <div>
            <select
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            >
              {testNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            {first && last && (
              <div className="mt-3 space-y-2 rounded-xl bg-muted p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                  First vs latest
                </p>
                <div className="flex items-baseline gap-2 text-[13px]">
                  <span className="num font-semibold text-ink">{first.value}</span>
                  <span className="text-ink-500">→</span>
                  <span className="num font-semibold text-ink">{last.value}</span>
                  <span className="text-[11px] text-ink-500">{last.unit}</span>
                </div>
                {change !== null && (
                  <p
                    className={cn(
                      "text-[12px] font-semibold",
                      change > 0 ? "text-critical" : "text-teal",
                    )}
                  >
                    {change > 0 ? "+" : ""}
                    {Math.round(change)}% since {fmtDate(first.date)}
                  </p>
                )}
                <p className="text-[11px] leading-snug text-ink-500">
                  Reference {first.refLow ?? "—"}–{first.refHigh ?? "—"} {first.unit}
                </p>
              </div>
            )}
          </div>

          <div className="h-[220px]">
            {series.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={series.map((p) => ({
                    label: new Date(p.date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
                    value: p.value,
                    id: p.reportId,
                  }))}
                  margin={{ top: 8, right: 10, left: -18, bottom: 0 }}
                >
                  <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#10534F"
                    strokeWidth={2.4}
                    dot={{ r: 4, fill: "#F9A51A", strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-14 text-center text-[12.5px] text-ink-500">
                Two or more values are needed to draw a trend.
              </p>
            )}
          </div>
        </div>

        {series.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-ink-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Value</th>
                  <th className="py-2 pr-3">Change</th>
                  <th className="py-2">Source</th>
                </tr>
              </thead>
              <tbody>
                {series.map((p, i) => {
                  const prev = series[i - 1];
                  const delta = prev ? p.value - prev.value : null;
                  return (
                    <tr key={`${p.reportId}-${p.date}-${i}`} className="border-t border-border/60">
                      <td className="py-2 pr-3">{fmtDate(p.date)}</td>
                      <td className="py-2 pr-3 num font-medium">
                        {p.value} {p.unit}
                      </td>
                      <td className={cn("py-2 pr-3 num", delta > 0 ? "text-critical" : "text-teal")}>
                        {delta === null ? "—" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}`}
                      </td>
                      <td className="py-2 text-ink-500">{p.reportTitle}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
        <Search className="h-4 w-4 text-ink-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search reports and tests…"
          className="w-full bg-transparent text-[13px] outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No records here yet"
          body="Upload a photo or PDF of a report and Meditrail will turn it into structured data."
          action={
            <Link to="/p/records/add" className="rounded-xl bg-teal px-4 py-2 text-[12.5px] font-semibold text-white">
              Add a record
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const open = openId === r.id;
            return (
              <article key={r.id} className="surface overflow-hidden">
                <button
                  onClick={() => setOpenId(open ? null : r.id)}
                  className="flex w-full items-start justify-between gap-3 p-4 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                        {fmtDate(r.date)}
                      </span>
                      <HospitalChip hospitals={hospitals} hospitalId={r.hospitalId} />
                      {r.source === "patient-uploaded" && <Pill tone="orange">Uploaded · unverified</Pill>}
                      {r.verified && <Pill tone="success">Reviewed</Pill>}
                    </div>
                    <h3 className="mt-1.5 text-[14.5px] font-semibold text-ink">{r.title}</h3>
                    <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-500">
                      {(r.tests || []).length
                        ? (r.tests || []).map((t) => `${t.name} ${t.value}`).join(" · ")
                        : r.findingsText}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-teal">{open ? "Hide" : "Open"}</span>
                </button>

                {open && (
                  <div className="border-t border-border bg-muted/40 p-4">
                    {(r.tests || []).length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-[12.5px]">
                          <thead>
                            <tr className="text-left text-[11px] uppercase tracking-wide text-ink-500">
                              <th className="py-1.5 pr-3">Test</th>
                              <th className="py-1.5 pr-3">Value</th>
                              <th className="py-1.5 pr-3">Reference</th>
                              <th className="py-1.5">Flag</th>
                            </tr>
                          </thead>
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
                      </div>
                    )}
                    {r.findingsText && (
                      <p className="mt-3 text-[12.5px] leading-relaxed text-ink-700">{r.findingsText}</p>
                    )}
                    {(r.tests || []).slice(0, 1).map((t) => {
                      const text = explainLab(t);
                      return text ? (
                        <p key={t.name} className="mt-3 rounded-xl bg-card px-3 py-2 text-[12px] leading-relaxed text-ink-700">
                          <span className="font-semibold">In simple words: </span>
                          {text}
                        </p>
                      ) : null;
                    })}
                    {r.fileKey && (
                      <button
                        onClick={() => openFile(r.fileKey)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[12px] font-semibold text-teal"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open the uploaded file
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}