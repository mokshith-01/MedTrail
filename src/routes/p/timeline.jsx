import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, Filter, Search } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { createHospital, getClinicalData, getTimeline } from "@/lib/api";
import { deriveFlags } from "@/lib/flags";
import { useT } from "@/lib/i18n";
import HospitalMultiSelect from "@/components/common/HospitalMultiSelect";
import { HospitalFormModal } from "@/components/common/EditHistoryControls";
import { EmptyState, Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import TimelineItem from "@/components/timeline/TimelineItem";
import TrendsPanel from "@/components/timeline/TrendsPanel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/timeline")({
  head: () => ({ meta: [{ title: "Timeline — Meditrail" }] }),
  component: TimelinePage,
});

function TimelinePage() {
  const { patient, actor } = usePatient();
  const t = useT();
  const [tab, setTab] = useState("records");
  const [items, setItems] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [labs, setLabs] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [selectedHospitals, setSelectedHospitals] = useState([]);
  const [addHospitalOpen, setAddHospitalOpen] = useState(false);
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

  const kinds = [
    { id: "all", label: t("kind_all") },
    { id: "encounter", label: t("kind_encounter") },
    { id: "lab", label: t("kind_lab") },
    { id: "imaging", label: t("kind_imaging") },
    { id: "cardiac", label: t("kind_cardiac") },
    { id: "prescription", label: t("kind_prescription") },
    { id: "vaccination", label: t("kind_vaccination") },
  ];

  const years = useMemo(
    () => Array.from(new Set((items || []).map((i) => new Date(i.date).getFullYear()))).sort((a, b) => b - a),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (items || []).filter((item) => {
      if (selectedHospitals.length && !selectedHospitals.includes(item.hospitalId)) return false;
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
  }, [items, selectedHospitals, kind, year, verifiedOnly, query, order]);

  const flags = deriveFlags({ patient, labs, vitals });

  if (!items) return <Loader label={t("timeline_loading")} />;

  return (
    <div>
      <PageHeader
        title={t("timeline_title")}
        subtitle={t("timeline_subtitle", {
          count: items.length,
          sources: new Set(items.map((i) => i.hospitalId)).size,
        })}
      />

      <div className="mb-5 flex gap-1 rounded-2xl border border-border bg-card p-1">
        {[
          { id: "records", label: t("timeline_tab_records") },
          { id: "trends", label: t("timeline_tab_trends") },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "min-h-[48px] flex-1 rounded-xl px-4 text-[15px] font-semibold transition",
              tab === item.id ? "bg-teal text-white" : "text-ink-500",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {flags.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {flags.map((f) => (
            <Pill key={f.label} tone={f.tone} className="py-1.5">
              <span className="font-semibold">{f.label}</span>
              <span className="font-normal opacity-80">· {f.detail}</span>
            </Pill>
          ))}
        </div>
      )}

      {tab === "records" ? (
        <>
          <SectionCard className="mb-5">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3">
              <Search className="h-5 w-5 shrink-0 text-ink-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("timeline_search")}
                className="h-12 w-full bg-transparent text-[15px] outline-none"
              />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <HospitalMultiSelect
                hospitals={hospitals}
                selectedIds={selectedHospitals}
                onChange={setSelectedHospitals}
                onAddHospital={() => setAddHospitalOpen(true)}
              />
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
              >
                {kinds.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
              >
                <option value="all">{t("timeline_all_years")}</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setOrder(order === "desc" ? "asc" : "desc")}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-[14px] font-semibold text-ink-700"
              >
                <Filter className="h-4 w-4" />
                {order === "desc" ? t("timeline_newest_first") : t("timeline_oldest_first")}
              </button>
            </div>
            <label className="mt-3 inline-flex min-h-[48px] items-center gap-2.5 text-[15px] text-ink-700">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-5 w-5 rounded border-border accent-[#10534F]"
              />
              {t("timeline_verified_only")}
            </label>
          </SectionCard>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Activity}
              title={t("timeline_empty_title")}
              body={t("timeline_empty_body")}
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
