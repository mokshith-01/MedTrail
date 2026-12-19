import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, ShieldX } from "lucide-react";
import { usePatient } from "@/lib/patientContext";
import { getAuditEntries } from "@/lib/api";
import { verifyAuditChain } from "@/lib/audit";
import { fmtDateTime } from "@/lib/format";
import { EmptyState, Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";

export const Route = createFileRoute("/p/access-log")({
  head: () => ({ meta: [{ title: "Access log — Meditrail" }] }),
  component: AccessLogPage,
});

function AccessLogPage() {
  const { patient } = usePatient();
  const [entries, setEntries] = useState(null);
  const [chain, setChain] = useState(null);

  useEffect(() => {
    if (!patient?.id) return;
    getAuditEntries(patient.id).then(setEntries);
    verifyAuditChain().then(setChain).catch(() => {});
  }, [patient?.id]);

  if (!entries) return <Loader label="Reading the audit trail…" />;

  return (
    <div>
      <PageHeader
        title="Access log"
        subtitle="Every view, request and denial, chained with SHA-256 so edits cannot go unnoticed."
        actions={
          chain && (
            <Pill tone={chain.ok ? "success" : "critical"} className="px-3 py-1.5">
              {chain.ok ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldX className="h-3.5 w-3.5" />}
              {chain.ok ? `Chain verified · ${chain.total} entries` : `Chain broken at entry ${chain.brokenAt}`}
            </Pill>
          )
        }
      />

      {entries.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No access recorded yet" body="When someone opens your record it is logged here." />
      ) : (
        <div className="space-y-2">
          {entries.map((e) => (
            <article key={e.id} className="surface p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-ink">{e.action.replace(/-/g, " ")}</p>
                  <p className="mt-0.5 text-[14px] text-ink-500">
                    {e.actorLabel} {e.resource ? `· ${e.resource}` : ""}
                  </p>
                  {e.details && <p className="mt-1 text-[14px] leading-relaxed text-ink-500">{e.details}</p>}
                  <p className="mt-1.5 text-[14px] uppercase tracking-wide text-ink-500">
                    {fmtDateTime(e.ts)} · hash {String(e.hash || "").slice(0, 10)}…
                  </p>
                </div>
                <Pill tone={e.outcome === "allowed" ? "success" : e.outcome === "denied" ? "critical" : "neutral"}>
                  {e.outcome}
                </Pill>
              </div>
            </article>
          ))}
        </div>
      )}

      <SectionCard className="mt-5" title="How the chain works">
        <p className="text-[14px] leading-relaxed text-ink-500">
          Each entry stores a hash of the previous hash plus its own fields. If any earlier entry is
          altered, every later hash stops matching and the badge above turns red. Try it from
          Every record view, request and change is hash-chained so any unauthorized modification is detected.
        </p>
      </SectionCard>
    </div>
  );
}