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
import { ExternalLink, FolderOpen, Pencil, Plus, Search, Upload, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import {
  createHospital,
  deleteLabReport,
  getHospitals,
  getLabReports,
  updateLabReport,
} from "@/lib/api";
import { labSeries } from "@/lib/flags";
import { explainLab } from "@/lib/glossary";
import { fmtDate } from "@/lib/format";
import { useT } from "@/lib/i18n";
import HospitalMultiSelect from "@/components/common/HospitalMultiSelect";
import {
  ConfirmDeleteButton,
  EditedBadge,
  HospitalFormModal,
} from "@/components/common/EditHistoryControls";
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
  const t = useT();
  const [reports, setReports] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospitals, setSelectedHospitals] = useState([]);
  const [addHospitalOpen, setAddHospitalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [testName, setTestName] = useState("");
  const [openId, setOpenId] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    if (!patient?.id) return;
    const [r, h] = await Promise.all([getLabReports(patient.id), getHospitals()]);
    setReports(r);
    setHospitals(h);
  };

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  const testCounts = useMemo(() => {
    const map = {};
    (reports || []).forEach((r) => {
      (r.tests || []).forEach((test) => {
        const name = (test.name || "").trim();
        if (!name) return;
        map[name] = (map[name] || 0) + 1;
      });
    });
    return map;
  }, [reports]);

  const testNames = useMemo(() => Object.keys(testCounts).sort(), [testCounts]);

  const comparableTests = useMemo(
    () =>
      Object.entries(testCounts)
        .filter(([, count]) => count >= 2)
        .sort((a, b) => b[1] - a[1]),
    [testCounts],
  );

  useEffect(() => {
    if (!testName && testNames.length) {
      setTestName(
        testNames.find((n) => /hba1c/i.test(n) && (testCounts[n] || 0) >= 2) ||
          comparableTests[0]?.[0] ||
          testNames[0],
      );
    }
  }, [testNames, testName, testCounts, comparableTests]);

  const series = useMemo(() => labSeries(reports || [], testName || ""), [reports, testName]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (reports || []).filter((r) => {
      if (selectedHospitals.length && !selectedHospitals.includes(r.hospitalId)) return false;
      if (tab === "labs" && r.category === "imaging") return false;
      if (tab === "imaging" && r.category !== "imaging") return false;
      if (tab === "uploads" && r.source !== "patient-uploaded") return false;
      if (!q) return true;
      return `${r.title} ${JSON.stringify(r.tests || [])} ${r.findingsText || ""}`.toLowerCase().includes(q);
    });
  }, [reports, query, tab, selectedHospitals]);

  const openFile = async (fileKey) => {
    if (!fileKey) return;
    if (fileKey.startsWith("data:") || fileKey.startsWith("blob:") || fileKey.startsWith("http")) {
      window.open(fileKey, "_blank");
      return;
    }
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileKey });
      window.open(signed_url, "_blank");
    } catch {
      toast.error(t("common_error_generic"));
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteLabReport(id);
      setReports((prev) => (prev || []).filter((r) => r.id !== id));
      toast.success(t("common_deleted"));
    } catch {
      toast.error(t("common_error_generic"));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const original = reports.find((r) => r.id === editing.id);
      const updated = await updateLabReport(
        editing.id,
        {
          title: editing.title,
          date: new Date(`${editing.date}T09:00:00`).toISOString(),
          hospitalId: editing.hospitalId || null,
          findingsText: editing.findingsText,
        },
        original,
      );
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditing(null);
      toast.success(t("common_saved"));
    } catch {
      toast.error(t("common_error_generic"));
    }
  };

  const handleRestore = async (report, snapshot) => {
    const { id, created_date, updated_date, created_by, ...rest } = snapshot;
    const updated = await updateLabReport(report.id, rest, report);
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleAddHospital = async (payload) => {
    const created = await createHospital(payload);
    setHospitals((prev) => [...prev, created]);
    toast.success(t("hospital_added"));
  };

  if (!reports) return <Loader label={t("records_loading")} />;

  const first = series[0];
  const last = series[series.length - 1];
  const change = first && last && first.value ? ((last.value - first.value) / first.value) * 100 : null;

  return (
    <div>
      <PageHeader
        title={t("records_title")}
        subtitle={t("records_subtitle")}
        actions={
          <Link
            to="/p/records/add"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-[15px] font-semibold text-white"
          >
            <Plus className="h-5 w-5" /> {t("records_add")}
          </Link>
        }
      />

      <div className="mb-5 flex gap-1 rounded-2xl border border-border bg-card p-1">
        {[
          { id: "all", label: t("records_tab_all") },
          { id: "labs", label: t("records_tab_labs") },
          { id: "imaging", label: t("records_tab_imaging") },
          { id: "uploads", label: t("records_tab_uploads") },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "min-h-[48px] flex-1 rounded-xl px-3 text-[14px] font-semibold transition",
              tab === item.id ? "bg-teal text-white" : "text-ink-500 hover:text-teal",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <SectionCard
        className="mb-5"
        title={t("records_compare_title")}
        subtitle={t("records_compare_subtitle")}
      >
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div>
            <select
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
            >
              {testNames.map((n) => (
                <option key={n} value={n}>
                  {n} ({testCounts[n]})
                </option>
              ))}
            </select>
            {series.length >= 2 && first && last && (
              <div className="mt-3 space-y-2 rounded-xl bg-muted p-3.5">
                <p className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                  {t("records_compare_first_vs_latest")}
                </p>
                <div className="flex items-baseline gap-2 text-[16px]">
                  <span className="num font-semibold text-ink">{first.value}</span>
                  <span className="text-ink-500">→</span>
                  <span className="num font-semibold text-ink">{last.value}</span>
                  <span className="text-[14px] text-ink-500">{last.unit}</span>
                </div>
                {change !== null && (
                  <p
                    className={cn(
                      "text-[14px] font-semibold",
                      change > 0 ? "text-critical" : "text-teal",
                    )}
                  >
                    {change > 0 ? "+" : ""}
                    {Math.round(change)}% ({fmtDate(first.date)})
                  </p>
                )}
                <p className="text-[14px] leading-snug text-ink-500">
                  {t("records_compare_reference")} {first.refLow ?? "—"}–{first.refHigh ?? "—"} {first.unit}
                </p>
              </div>
            )}
          </div>

          <div className="min-h-[240px]">
            {series.length >= 2 ? (
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={series.map((p) => ({
                      label: new Date(p.date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
                      value: p.value,
                    }))}
                    margin={{ top: 10, right: 12, left: -6, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 14, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 14, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 14 }} />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#10534F"
                      strokeWidth={2.6}
                      dot={{ r: 5, fill: "#F9A51A", strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/40 px-5 py-8 text-center">
                <p className="max-w-[48ch] text-[15px] font-medium text-ink">
                  {t("records_compare_need_two")}
                </p>
                <Link
                  to="/p/records/add"
                  className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-5 text-[15px] font-semibold text-white"
                >
                  <Upload className="h-4 w-4" /> {t("records_compare_upload_btn")}
                </Link>
                {comparableTests.length > 0 && (
                  <div className="mt-5 w-full text-left">
                    <p className="mb-2 text-[14px] font-semibold text-ink-500">
                      {t("records_compare_available")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {comparableTests.map(([name, count]) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setTestName(name)}
                          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-teal/30 bg-card px-3.5 text-[14px] font-semibold text-teal hover:bg-teal-50"
                        >
                          <span>{name}</span>
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[14px] num text-teal-900">
                            {count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {series.length >= 2 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead>
                <tr className="text-left text-[14px] uppercase tracking-wide text-ink-500">
                  <th className="py-2 pr-3">{t("common_date")}</th>
                  <th className="py-2 pr-3">{t("records_table_value")}</th>
                  <th className="py-2 pr-3">{t("records_table_change")}</th>
                  <th className="py-2">{t("records_table_source")}</th>
                </tr>
              </thead>
              <tbody>
                {series.map((p, i) => {
                  const prev = series[i - 1];
                  const delta = prev ? p.value - prev.value : null;
                  return (
                    <tr key={`${p.reportId}-${p.date}-${i}`} className="border-t border-border/60">
                      <td className="py-2.5 pr-3">{fmtDate(p.date)}</td>
                      <td className="py-2.5 pr-3 num font-medium">
                        {p.value} {p.unit}
                      </td>
                      <td className={cn("py-2.5 pr-3 num font-semibold", delta > 0 ? "text-critical" : "text-teal")}>
                        {delta === null ? "—" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}`}
                      </td>
                      <td className="py-2.5 text-ink-500">{p.reportTitle}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1.2fr_1fr]">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3">
          <Search className="h-5 w-5 shrink-0 text-ink-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("records_search")}
            className="h-12 w-full bg-transparent text-[15px] outline-none"
          />
        </div>
        <HospitalMultiSelect
          hospitals={hospitals}
          selectedIds={selectedHospitals}
          onChange={setSelectedHospitals}
          onAddHospital={() => setAddHospitalOpen(true)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={t("records_empty_title")}
          body={t("records_empty_body")}
          action={
            <Link to="/p/records/add" className="inline-flex min-h-[48px] items-center rounded-xl bg-teal px-5 text-[15px] font-semibold text-white">
              {t("records_add")}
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
                      <span className="text-[14px] font-semibold text-ink-500">
                        {fmtDate(r.date)}
                      </span>
                      <HospitalChip hospitals={hospitals} hospitalId={r.hospitalId} />
                      {r.source === "patient-uploaded" && (
                        <Pill tone="orange">{t("records_uploaded_unverified")}</Pill>
                      )}
                      {r.verified && <Pill tone="success">{t("records_reviewed")}</Pill>}
                      <EditedBadge
                        entity="LabReport"
                        id={r.id}
                        onRestore={(snap) => handleRestore(r, snap)}
                      />
                    </div>
                    <h3 className="mt-1.5 text-[16px] font-semibold text-ink">{r.title}</h3>
                    <p className="mt-0.5 line-clamp-1 text-[14px] text-ink-500">
                      {(r.tests || []).length
                        ? (r.tests || []).map((test) => `${test.name} ${test.value}`).join(" · ")
                        : r.findingsText}
                    </p>
                  </div>
                  <span className="shrink-0 text-[14px] font-semibold text-teal">
                    {open ? t("common_hide") : t("common_open")}
                  </span>
                </button>

                {open && (
                  <div className="border-t border-border bg-muted/40 p-4">
                    {(r.tests || []).length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-[14px]">
                          <thead>
                            <tr className="text-left text-[14px] uppercase tracking-wide text-ink-500">
                              <th className="py-2 pr-3">{t("records_table_test")}</th>
                              <th className="py-2 pr-3">{t("records_table_value")}</th>
                              <th className="py-2 pr-3">{t("records_table_ref")}</th>
                              <th className="py-2">{t("records_table_flag")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(r.tests || []).map((test, i) => (
                              <tr key={`${test.name}-${i}`} className="border-t border-border/60">
                                <td className="py-2 pr-3 font-medium text-ink">{test.name}</td>
                                <td className="py-2 pr-3 num">
                                  {test.value} {test.unit}
                                </td>
                                <td className="py-2 pr-3 num text-ink-500">
                                  {test.refLow ?? "—"}–{test.refHigh ?? "—"}
                                </td>
                                <td className="py-2">
                                  <FlagBadge flag={test.flag} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {r.findingsText && (
                      <p className="mt-3 text-[15px] leading-relaxed text-ink-700">{r.findingsText}</p>
                    )}
                    {(r.tests || []).slice(0, 1).map((test) => {
                      const text = explainLab(test);
                      return text ? (
                        <p key={test.name} className="mt-3 rounded-xl bg-card px-3.5 py-2.5 text-[14px] leading-relaxed text-ink-700">
                          <span className="font-semibold">{t("records_in_simple_words")} </span>
                          {text}
                        </p>
                      ) : null;
                    })}
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {r.fileKey && (
                        <button
                          onClick={() => openFile(r.fileKey)}
                          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-[14px] font-semibold text-teal"
                        >
                          <ExternalLink className="h-4 w-4" /> {t("records_open_file")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            id: r.id,
                            title: r.title || "",
                            date: (r.date || new Date().toISOString()).slice(0, 10),
                            hospitalId: r.hospitalId || "",
                            findingsText: r.findingsText || "",
                          })
                        }
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-[14px] font-semibold text-ink-700"
                      >
                        <Pencil className="h-4 w-4" /> {t("common_edit")}
                      </button>
                      <ConfirmDeleteButton onConfirm={() => handleDelete(r.id)} />
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={() => setEditing(null)}>
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-semibold text-ink">{t("common_edit")}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-500 hover:bg-muted"
                aria-label={t("common_close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("upload_report_title")}</span>
                <input
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px]"
                  required
                />
              </label>
              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("common_date")}</span>
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px]"
                />
              </label>
              <HospitalMultiSelect
                hospitals={hospitals}
                single
                label={t("upload_hospital_label")}
                selectedIds={editing.hospitalId ? [editing.hospitalId] : []}
                onChange={(ids) => setEditing({ ...editing, hospitalId: ids[0] || "" })}
                onAddHospital={() => setAddHospitalOpen(true)}
              />
              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("upload_findings_label")}</span>
                <textarea
                  value={editing.findingsText}
                  onChange={(e) => setEditing({ ...editing, findingsText: e.target.value })}
                  rows={3}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[15px]"
                />
              </label>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="submit" className="flex-1 rounded-xl bg-teal px-4 py-3 text-[15px] font-semibold text-white">
                {t("common_save")}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-border px-4 py-3 text-[15px] font-semibold text-ink-700"
              >
                {t("common_cancel")}
              </button>
            </div>
          </form>
        </div>
      )}

      <HospitalFormModal
        open={addHospitalOpen}
        onClose={() => setAddHospitalOpen(false)}
        onSave={handleAddHospital}
      />
    </div>
  );
}
