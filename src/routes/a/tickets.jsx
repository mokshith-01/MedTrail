import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy, Send } from "lucide-react";
import { toast } from "sonner";
import { useAdmin } from "@/lib/adminContext";
import { replyToTicket, setTicketStatus } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { Loader, PageHeader, Pill, SectionCard, StatusPill } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/a/tickets")({
  head: () => ({ meta: [{ title: "Support tickets — Meditrail" }] }),
  component: AdminTickets,
});

function AdminTickets() {
  const { tickets, refresh, loading } = useAdmin();
  const [filter, setFilter] = useState("open");
  const [openId, setOpenId] = useState(null);
  const [reply, setReply] = useState("");

  if (loading) return <Loader label="Loading tickets…" />;

  const list = filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  const send = async (ticket, status) => {
    if (!reply.trim()) {
      toast.error("Write a reply first");
      return;
    }
    await replyToTicket(ticket, { by: "Hospital admin", body: reply, at: new Date().toISOString() }, status);
    setReply("");
    setOpenId(null);
    refresh();
    toast.success("Reply sent. The patient is notified.");
  };

  return (
    <div>
      <PageHeader
        title="Support tickets"
        subtitle="Patient questions, corrections and feedback. Replies notify the patient in their app."
      />

      <div className="mb-4 flex gap-1.5">
        {["open", "in-progress", "resolved", "all"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold capitalize",
              filter === f ? "border-teal bg-teal text-white" : "border-border bg-card text-ink-500",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {list.map((t) => (
          <SectionCard key={t.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={t.kind === "data-correction" ? "orange" : t.kind === "feedback" ? "aqua" : "neutral"}>
                    {t.kind.replace("-", " ")}
                  </Pill>
                  <StatusPill status={t.status} />
                  <span className="text-[10.5px] uppercase tracking-wide text-ink-500">
                    {fmtDateTime(t.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-[13.5px] font-semibold text-ink">{t.subject}</p>
                <p className="text-[11.5px] text-ink-500">{t.userName}</p>
              </div>
              <div className="flex gap-1.5">
                {t.status !== "resolved" && (
                  <button
                    onClick={async () => {
                      await setTicketStatus(t, "resolved");
                      refresh();
                      toast.success("Marked resolved");
                    }}
                    className="rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-ink-700"
                  >
                    Resolve
                  </button>
                )}
                <button
                  onClick={() => setOpenId(openId === t.id ? null : t.id)}
                  className="rounded-lg bg-teal px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  Reply
                </button>
              </div>
            </div>

            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-700">{t.body}</p>
            {(t.replies || []).map((r, i) => (
              <p key={i} className="mt-2 rounded-lg bg-muted px-3 py-2 text-[12px] text-ink-700">
                <span className="font-semibold">{r.by}: </span>
                {r.body}
              </p>
            ))}

            {openId === t.id && (
              <div className="mt-3">
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={3}
                  placeholder="Write a reply the patient will see"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[12.5px] outline-none focus:border-teal"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => send(t, "in-progress")}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white"
                  >
                    <Send className="h-3 w-3" /> Send reply
                  </button>
                  <button
                    onClick={() => send(t, "resolved")}
                    className="rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
                  >
                    Reply and resolve
                  </button>
                </div>
              </div>
            )}
          </SectionCard>
        ))}
        {list.length === 0 && (
          <p className="flex items-center justify-center gap-2 py-10 text-[13px] text-ink-500">
            <LifeBuoy className="h-4 w-4" /> No tickets in this state.
          </p>
        )}
      </div>
    </div>
  );
}