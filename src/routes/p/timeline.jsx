import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, Filter, Search } from "lucide-react";
import { usePatient } from "@/lib/patientContext";
import { getClinicalData, getTimeline } from "@/lib/api";
import { deriveFlags } from "@/lib/flags";
import { EmptyState, Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import TimelineItem from "@/components/timeline/TimelineItem";
import TrendsPanel from "@/components/timeline/TrendsPanel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/timeline")({
  head: () => ({ meta: [{ title: "Timeline — Meditrail" }] }),
  component: TimelinePage,
});

const KINDS = [
  { id: "all", label: "Everything" },
  { id: "encounter", label: "Consultations" },
  { id: "lab", label: "Lab reports" },
  { id: "imaging", label: "Imaging" },
  { id: "cardiac", label: "Cardiac" },
  { id: "prescription", label: "Prescriptions" },
  { id: "vaccination", label: "Vaccinations" },
];

function TimelinePage() {
  const { patient, actor } = usePatient();
  const [tab, setTab] = useState("records");
  const [items, setItems] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [labs, setLabs] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [hospital, setHospital] = useState("all");
  const [kind, setKind] = useState("all");
  const [year, setYear] = useState("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("desc");

  useEffect(() => {
    if (!patient?.id) return;
    let active = true;
    setItems(null);
    (async () => {
      const data = await getClinicalData(actor, patient.id);
      const timeline = await getTimeline(actor, patient.id);
      if (!active) return;
      setItems(timeline);
      setHospitals(data.hospitals);
      setLabs(data.labs);
      setVitals(data.vitals);
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  const years = useMemo(
    () => Array.from(new Set((items || []).map((i) => new Date(i.date).getFullYear()))).sort((a, b) => b - a),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (items || []).filter((item) => {
      if (hospital !== "all" && item.hospitalId !== hospital) return false;
      if (kind !== "all" && item.kind !== kind) return false;
      if (year !== "all" && new Date(item.date).getFullYear() !== Number(year)) return false;
      if (verifiedOnly && item.verified === false) return false;
      if (q) {
        const haystack = `${item.title} ${item.summary} ${item.doctorName || ""} ${JSON.stringify(item.raw)}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return list.sort((a, b) =>
      order === "desc" ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date),
    );
  }, [items, hospital, kind, year, verifiedOnly, query, order]);

  const flags = deriveFlags({ patient, labs, vitals });

  if (!items) return <Loader label="Assembling your history…" />;

  return (
    <div>
      <PageHeader
        title="One history, every hospital"
        subtitle={`${items.length} records from ${new Set(items.map((i) => i.hospitalId)).size} sources, in one chronological timeline.`}
      />

      <div className="mb-5 flex gap-1 rounded-full border border-border bg-card p-1">
        {[
          { id: "records", label: "Records" },
          { id: "trends", label: "Trends" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex-1 rounded-full px-4 py-2 text-[12.5px] font-semibold transition",
              tab === t.id ? "bg-teal text-white" : "text-ink-500",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {flags.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {flags.map((f) => (
            <Pill key={f.label} tone={f.tone} className="py-1">
              <span className="font-semibold">{f.label}</span>
              <span className="font-normal opacity-80">· {f.detail}</span>
            </Pill>
          ))}
        </div>
      )}

      {tab === "records" ? (
        <>
          <SectionCard className="mb-5">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <Search className="h-4 w-4 text-ink-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes, drugs, tests…"
                className="w-full bg-transparent text-[13px] outline-none"
              />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <select
                value={hospital}
                onChange={(e) => setHospital(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-[12.5px] outline-none focus:border-teal"
              >
                <option value="all">All hospitals</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-[12.5px] outline-none focus:border-teal"
              >
                {KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-[12.5px] outline-none focus:border-teal"
              >
                <option value="all">All years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setOrder(order === "desc" ? "asc" : "desc")}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[12px] font-medium text-ink-700"
                >
                  <Filter className="h-3.5 w-3.5" />
                  {order === "desc" ? "Newest first" : "Oldest first"}
                </button>
              </div>
            </div>
            <label className="mt-3 flex items-center gap-2 text-[12px] text-ink-700">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[#10534F]"
              />
              Verified records only
            </label>
          </SectionCard>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No records match these filters"
              body="Try clearing the search or choosing another hospital."
            />
          ) : (
            <div>
              {filtered.map((item) => (
                <TimelineItem key={item.id} item={item} hospitals={hospitals} />
              ))}
            </div>
          )}
        </>
      ) : (
        <TrendsPanel labs={labs} vitals={vitals} />
      )}
    </div>
  );
}