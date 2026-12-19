import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { getClinicalData } from "@/lib/api";
import { generateSummary } from "@/lib/summary";
import { explainTerm } from "@/lib/glossary";
import { fmtDateTime } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { Loader, PageHeader, Pill } from "@/components/common/Primitives";
import Logo from "@/components/brand/Logo";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/summary")({
  head: () => ({ meta: [{ title: "Clinical summary — Meditrail" }] }),
  component: SummaryPage,
});

function SummaryPage() {
  const { patient, actor } = usePatient();
  const { simpleMode } = useSession();
  const t = useT();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!patient?.id) return;
    let active = true;
    getClinicalData(actor, patient.id)
      .then((d) => active && setData(d))
      .catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  const summary = useMemo(() => (data ? generateSummary(data) : null), [data]);

  if (!data || !summary) return <Loader label={t("summary_loading")} />;

  const plainText = summary.sections
    .map((s) => `${s.title}\n${s.lines.map((l) => `- ${l.text}`).join("\n")}`)
    .join("\n\n");

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title={t("summary_title")}
          subtitle={t("summary_subtitle")}
          actions={
            <>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(plainText);
                  toast.success(t("common_copied"));
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-[14px] font-semibold text-ink-700"
              >
                <Copy className="h-4 w-4" /> {t("common_copy")}
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-4 text-[14px] font-semibold text-white"
              >
                <Printer className="h-4 w-4" /> {t("common_print")}
              </button>
            </>
          }
        />
      </div>

      <div className="surface mb-4 p-5 print-block">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Logo size={28} />
            <p className="mt-2 text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              {t("summary_header_label")}
            </p>
            <h2 className="mt-1 text-[21px] font-semibold text-ink">{data.patient.name}</h2>
            <p className="mt-0.5 text-[14px] text-ink-500">
              {data.patient.tesseraId} · {data.patient.bloodGroup}
            </p>
          </div>
          <Pill tone="orange">{t("summary_badge")}</Pill>
        </div>
        <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-[14px] leading-relaxed text-ink-700">
          {t("summary_meta_line", {
            records: summary.meta.recordCount,
            hospitals: summary.meta.hospitalCount,
            date: fmtDateTime(summary.meta.generatedAt),
          })}{" "}
          {t("summary_disclaimer")}.
        </p>
      </div>

      <div className="space-y-3">
        {summary.sections.map((section) => (
          <section key={section.title} className="surface p-5 print-block">
            <h3 className="text-[14px] font-semibold uppercase tracking-[0.08em] text-teal">
              {section.title}
            </h3>
            <ul className="mt-3 space-y-2">
              {section.lines.map((line, i) => (
                <li
                  key={`${section.title}-${i}`}
                  className={cn(
                    "flex flex-wrap items-start gap-2 text-[15px] leading-relaxed",
                    line.critical ? "text-critical font-medium" : "text-ink-700",
                  )}
                >
                  <span>{line.text}</span>
                  {(line.cites || []).map((c) => (
                    <span
                      key={c}
                      title={summary.sourceMap.find((s) => s.code === c)?.label || c}
                      className="inline-flex shrink-0 items-center rounded-md border border-border bg-muted px-2 py-0.5 text-[14px] font-semibold text-ink-500"
                    >
                      {c}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        ))}

        {simpleMode && (
          <section className="surface p-5 print-block">
            <h3 className="text-[14px] font-semibold uppercase tracking-[0.08em] text-teal">
              {t("summary_what_this_means")}
            </h3>
            <ul className="mt-2.5 space-y-2.5">
              {(data.patient.conditions || []).map((c) => {
                const text = explainTerm(c.name);
                if (!text) return null;
                return (
                  <li key={c.name} className="text-[15px] leading-relaxed text-ink-700">
                    <span className="font-semibold text-ink">{c.name}: </span>
                    {text}
                  </li>
                );
              })}
              {explainTerm("hba1c") && (
                <li className="text-[15px] leading-relaxed text-ink-700">
                  <span className="font-semibold text-ink">HbA1c: </span>
                  {explainTerm("hba1c")}
                </li>
              )}
            </ul>
          </section>
        )}

        <section className="surface p-5 print-block">
          <h3 className="text-[14px] font-semibold uppercase tracking-[0.08em] text-teal">
            {t("summary_source_map")}
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {summary.sourceMap.map((s, i) => (
              <li key={`${s.code}-${s.label}-${i}`} className="text-[14px] text-ink-500">
                <span className="font-semibold text-ink-700">{s.code}</span> · {s.label}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p className="mt-6 flex items-center justify-center gap-2 text-[14px] text-ink-500">
        <FileText className="h-4 w-4" /> Auto-generated summary, please verify with your doctor.
      </p>
    </div>
  );
}
