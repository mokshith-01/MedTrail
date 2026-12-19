import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, ShieldX } from "lucide-react";
import { getAuditEntries } from "@/lib/api";
import { verifyAuditChain } from "@/lib/audit";
import { fmtDateTime } from "@/lib/format";
import { Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/a/audit")({
  head: () => ({ meta: [{ title: "Audit log — Meditrail" }] }),
  component: AdminAudit,
});

function AdminAudit() {
  const [entries, setEntries] = useState(null);
  const [chain, setChain] = useState(null);
  const [outcome, setOutcome] = useState("all");

  useEffect(() => {
    getAuditEntries().then(setEntries);
    verifyAuditChain().then(setChain).catch(() => {});
  }, []);

  if (!entries) return <Loader label="Loading the audit trail…" />;

  const filtered = outcome === "all" ? entries : entries.filter((e) => e.outcome === outcome);

  return (
    <div>
      <PageHeader
        title="Audit log"
        subtitle="Hospital-scoped view: actors, actions and outcomes. Medical details stay out of this feed."
        actions={
          chain && (
            <Pill tone={chain.ok ? "success" : "critical"} className="px-3 py-1.5">
              {chain.ok ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldX className="h-3.5 w-3.5" />}
              {chain.ok ? `Chain verified · ${chain.total}` : `Broken at entry ${chain.brokenAt}`}
            </Pill>
          )
        }
      />

      <div className="mb-4 flex gap-1.5">
        {["all", "allowed", "denied", "info"].map((f) => (
          <button
            key={f}
            onClick={() => setOutcome(f)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold capitalize",
              outcome === f ? "border-teal bg-teal text-white" : "border-border bg-card text-ink-500",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <SectionCard>
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-left text-[10.5px] uppercase tracking-wide text-ink-500">
                <th className="py-2 pr-3">When</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Resource</th>
                <th className="py-2 pr-3">Outcome</th>
                <th className="py-2">Hash</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} className="border-t border-border/60">
                  <td className="py-2 pr-3 whitespace-nowrap text-ink-500">{fmtDateTime(e.ts)}</td>
                  <td className="py-2 pr-3 text-ink-700">{e.actorLabel}</td>
                  <td className="py-2 pr-3 text-ink-700">{e.action.replace(/-/g, " ")}</td>
                  <td className="py-2 pr-3 text-ink-500">{e.resource || "—"}</td>
                  <td className="py-2 pr-3">
                    <Pill
                      tone={e.outcome === "allowed" ? "success" : e.outcome === "denied" ? "critical" : "neutral"}
                    >
                      {e.outcome}
                    </Pill>
                  </td>
                  <td className="py-2 font-mono text-[10px] text-ink-500">
                    {String(e.hash || "").slice(0, 12)}…
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="py-6 text-center text-[12.5px] text-ink-500">No entries with this outcome.</p>
        )}
      </SectionCard>

      <p className="mt-4 text-center text-[11px] text-ink-500">
        Chain verified by recomputing SHA-256(prevHash + entry) for every row.
      </p>
    </div>
  );
}