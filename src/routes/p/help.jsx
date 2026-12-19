import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, LifeBuoy, Plus } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { createTicket, getTickets } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { Loader, PageHeader, Pill, SectionCard, StatusPill } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/help")({
  head: () => ({ meta: [{ title: "Help and support — Meditrail" }] }),
  component: HelpPage,
});

const FAQS = [
  {
    q: "Who can see my records?",
    a: "Only you, guardians you add for a dependent, and doctors you approve. Each approval is limited to the categories you tick and the time you choose.",
  },
  {
    q: "How do I stop a doctor seeing my records?",
    a: "Open Share my records and press Revoke next to that doctor. Access ends immediately, even if their screen is open.",
  },
  {
    q: "What happens in an emergency?",
    a: "A responder can open a minimal profile: blood group, allergies, critical conditions, current medicines and your emergency contacts. You and your contacts are notified, and the access is logged.",
  },
  {
    q: "Can I upload a paper report?",
    a: "Yes. Take a photo or upload a PDF under Records → Add a record. Meditrail reads it into structured values for you to confirm.",
  },
  {
    q: "Why is an uploaded report marked unverified?",
    a: "Because a person entered it, not a laboratory. A doctor can mark it reviewed, and the badge changes.",
  },
  {
    q: "Are my records sent to other hospitals automatically?",
    a: "No. Nothing moves unless you grant consent. You can also download your whole history as a FHIR file at any time.",
  },
  {
    q: "What is the audit log?",
    a: "A list of every access, request and denial, chained with SHA-256 hashes. If anyone edits an entry, the chain check turns red.",
  },
  {
    q: "Can I change the language?",
    a: "Yes. English, Hindi and Telugu are available in Settings and on the welcome screen. Your choice is remembered.",
  },
  {
    q: "How do I make the text bigger?",
    a: "Settings → Accessibility → Text size. Simple mode also enlarges targets and explains medical words in plain language.",
  },
  {
    q: "What is ABHA?",
    a: "India's health account identifier. Linking it lets a hospital match your records to you. The flow here is simulated for demonstration.",
  },
  {
    q: "Can I add my mother or child?",
    a: "Yes. Family → Add dependent creates a full profile you manage as guardian, with its own timeline and vaccinations.",
  },
  {
    q: "How are medicine reminders sent?",
    a: "As in-app reminders on your home screen. Snooze delays a dose by ten minutes; skip records it as missed.",
  },
  {
    q: "Can I get my data out?",
    a: "Settings → Your data. You can download a FHIR bundle or a JSON backup with a checksum.",
  },
  {
    q: "I spotted a wrong value in my record. What now?",
    a: "Use Report incorrect information below. It creates a correction request that the hospital can resolve.",
  },
  {
    q: "Is this connected to real hospitals?",
    a: "No. This is a prototype with fictional patients, hospitals and doctors. Never enter real patient data.",
  },
];

function HelpPage() {
  const { patient } = usePatient();
  const [tickets, setTickets] = useState(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(0);
  const [form, setForm] = useState({ kind: "support", subject: "", body: "" });
  const [saving, setSaving] = useState(false);

  const load = () => getTickets().then((all) => setTickets(all.filter((t) => t.userId === patient.id)));

  useEffect(() => {
    if (patient?.id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  if (!tickets) return <Loader label="Loading help centre…" />;

  const filtered = FAQS.filter(
    (f) => !query.trim() || `${f.q} ${f.a}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const submit = async () => {
    if (!form.subject.trim() || !form.body.trim()) {
      toast.error("Add a subject and a message");
      return;
    }
    setSaving(true);
    try {
      await createTicket({
        userId: patient.id,
        userName: patient.name,
        kind: form.kind,
        subject: form.subject,
        body: form.body,
      });
      setForm({ kind: "support", subject: "", body: "" });
      await load();
      toast.success("Ticket created");
    } catch {
      toast.error("Could not create the ticket");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Help and support" subtitle="Answers first, then a real ticket if you still need one." />

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search help topics…"
        className="mb-4 w-full rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none focus:border-teal"
      />

      <SectionCard className="mb-4" title="Common questions">
        <div className="divide-y divide-border">
          {filtered.map((f, i) => (
            <div key={f.q} className="py-2.5">
              <button
                onClick={() => setOpen(open === i ? -1 : i)}
                className="flex w-full items-center justify-between gap-3 text-left"
              >
                <span className="text-[13px] font-medium text-ink">{f.q}</span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-ink-500 transition", open === i && "rotate-180")} />
              </button>
              {open === i && <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-500">{f.a}</p>}
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="py-6 text-center text-[12.5px] text-ink-500">No help topics match that search.</p>
          )}
        </div>
      </SectionCard>

      <SectionCard className="mb-4" title="Create a ticket">
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value })}
            className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
          >
            <option value="support">Support</option>
            <option value="data-correction">Report incorrect information</option>
            <option value="feedback">Feedback</option>
          </select>
          <input
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="Subject"
            className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
          />
        </div>
        <textarea
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          rows={4}
          placeholder="Tell us what happened, and which record it concerns."
          className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
        />
        <button
          onClick={submit}
          disabled={saving}
          className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
        >
          <Plus className="h-4 w-4" /> {saving ? "Sending…" : "Submit ticket"}
        </button>
      </SectionCard>

      <SectionCard title="Your tickets">
        {tickets.length === 0 ? (
          <p className="flex items-center gap-2 py-4 text-[12.5px] text-ink-500">
            <LifeBuoy className="h-4 w-4" /> No tickets yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {tickets.map((t) => (
              <li key={t.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{t.subject}</p>
                    <p className="text-[11px] text-ink-500">
                      {t.kind.replace("-", " ")} · {fmtDateTime(t.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Pill tone={t.kind === "data-correction" ? "orange" : "neutral"}>{t.kind.replace("-", " ")}</Pill>
                    <StatusPill status={t.status} />
                  </div>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-500">{t.body}</p>
                {(t.replies || []).map((r, i) => (
                  <p key={i} className="mt-2 rounded-lg bg-muted px-3 py-2 text-[12px] text-ink-700">
                    <span className="font-semibold">{r.by}: </span>
                    {r.body}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}