import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { getClinicalData } from "@/lib/api";
import { generateSummary } from "@/lib/summary";
import { explainTerm } from "@/lib/glossary";
import { fmtDateTime } from "@/lib/format";
import { Loader, PageHeader, Pill } from "@/components/common/Primitives";
import Logo from "@/components/brand/Logo";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/summary")({
  head: () => ({ meta: [{ title: "Health summary — Meditrail" }] }),
  component: SummaryPage,
});

function SummaryPage() {
  const { patient, actor } = usePatient();
  const { simpleMode } = useSession();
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

  if (!data || !summary) return <Loader label="Reading your records…" />;

  const plainText = summary.sections
    .map((s) => `${s.title}\n${s.lines.map((l) => `- ${l.text}`).join("\n")}`)
    .join("\n\n");

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title="Your one-page health summary"
          subtitle="Built from your own records with fixed rules, not an AI model. Your doctor should check it."
          actions={
            <>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(plainText);
                  toast.success("Summary copied");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 text-[12.5px] font-semibold text-ink-700"
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-3 py-2.5 text-[12.5px] font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </>
          }
        />
      </div>

      <div className="surface mb-4 p-5 print-block">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Logo size={26} />
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-500">
              Clinical summary
            </p>
            <h2 className="mt-1 text-[19px] font-semibold text-ink">{data.patient.name}</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-500">
              {data.patient.tesseraId} · {data.patient.bloodGroup}
            </p>
          </div>
          <Pill tone="orange">Auto-generated · verify</Pill>
        </div>
        <p className="mt-4 rounded-xl bg-muted px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-700">
          Auto-generated from {summary.meta.recordCount} records across {summary.meta.hospitalCount}{" "}
          hospitals on {fmtDateTime(summary.meta.generatedAt)}. Clinician must verify.
        </p>
      </div>

      <div className="space-y-3">
        {summary.sections.map((section) => (
          <section key={section.title} className="surface p-5 print-block">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal">
              {section.title}
            </h3>
            <ul className="mt-2.5 space-y-2">
              {section.lines.map((line, i) => (
                <li
                  key={`${section.title}-${i}`}
                  className={cn(
                    "flex flex-wrap items-start gap-1.5 text-[13.5px] leading-relaxed",
                    line.critical ? "text-critical" : "text-ink-700",
                  )}
                >
                  <span>{line.text}</span>
                  {(line.cites || []).map((c) => (
                    <span
                      key={c}
                      title={summary.sourceMap.find((s) => s.code === c)?.label || c}
                      className="inline-flex shrink-0 items-center rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-ink-500"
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
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal">
              What this means
            </h3>
            <ul className="mt-2.5 space-y-2.5">
              {(data.patient.conditions || []).map((c) => {
                const text = explainTerm(c.name);
                if (!text) return null;
                return (
                  <li key={c.name} className="text-[13px] leading-relaxed text-ink-700">
                    <span className="font-semibold text-ink">{c.name}: </span>
                    {text}
                  </li>
                );
              })}
              {explainTerm("hba1c") && (
                <li className="text-[13px] leading-relaxed text-ink-700">
                  <span className="font-semibold text-ink">HbA1c: </span>
                  {explainTerm("hba1c")}
                </li>
              )}
            </ul>
          </section>
        )}

        <section className="surface p-5 print-block">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal">
            Source map
          </h3>
          <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {summary.sourceMap.map((s, i) => (
              <li key={`${s.code}-${s.label}-${i}`} className="text-[11.5px] text-ink-500">
                <span className="font-semibold text-ink-700">{s.code}</span> · {s.label}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-ink-500">
        <FileText className="h-3 w-3" /> Rule-based summary for this prototype. Not a diagnosis.
      </p>
    </div>
  );
}