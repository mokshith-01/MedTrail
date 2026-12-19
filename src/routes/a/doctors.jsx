import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Ban, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useAdmin } from "@/lib/adminContext";
import { setDoctorStatus } from "@/lib/api";
import { Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/a/doctors")({
  head: () => ({ meta: [{ title: "Doctors — Meditrail" }] }),
  component: AdminDoctors,
});

function AdminDoctors() {
  const { doctors, refresh, loading } = useAdmin();
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return <Loader label="Loading doctors…" />;

  const list = filter === "all" ? doctors : doctors.filter((d) => d.status === filter);

  const act = async (doctor, status) => {
    if ((status === "suspended") && !reason.trim()) {
      toast.error("A reason is required to suspend a doctor");
      return;
    }
    setBusy(true);
    try {
      await setDoctorStatus(doctor, status, reason || `Marked ${status} by hospital admin`);
      refresh();
      setOpenId(null);
      setReason("");
      toast.success(`Doctor ${status}`);
    } catch {
      toast.error("Could not update the doctor");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Doctors"
        subtitle="Verification controls access to every patient record. Approvals and suspensions are audited."
      />

      <div className="mb-4 flex gap-1.5">
        {["all", "verified", "pending", "suspended"].map((f) => (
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
        {list.map((d) => (
          <SectionCard key={d.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-[12px] font-semibold text-teal-900">
                  {d.name.replace(/^Dr\.?\s*/, "").slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                    {d.name}
                    {d.status === "verified" && <BadgeCheck className="h-3.5 w-3.5 text-teal" />}
                  </p>
                  <p className="text-[11.5px] text-ink-500">
                    {d.department} · {d.medicalRegNo} · {d.council}
                  </p>
                  <p className="text-[11px] text-ink-500">
                    {(d.qualifications || []).join(", ")} · {d.experienceYears} yrs
                  </p>
                  {d.statusReason && (
                    <p className="mt-1 text-[11px] text-critical">{d.statusReason}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Pill tone={d.status === "verified" ? "success" : d.status === "pending" ? "orange" : "critical"}>
                  {d.status}
                </Pill>
                <button
                  onClick={() => setOpenId(openId === d.id ? null : d.id)}
                  className="rounded-lg border border-border px-2.5 py-1.5 text-[11.5px] font-semibold text-ink-700"
                >
                  Manage
                </button>
              </div>
            </div>

            {openId === d.id && (
              <div className="mt-3 rounded-xl bg-muted p-3">
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason (shown to the doctor, required for suspension)"
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-[12px] outline-none focus:border-teal"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => act(d, "verified")}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white disabled:opacity-50"
                  >
                    <Check className="h-3 w-3" /> Approve
                  </button>
                  <button
                    onClick={() => act(d, "pending")}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
                  >
                    <X className="h-3 w-3" /> Send back to review
                  </button>
                  <button
                    onClick={() => act(d, "suspended")}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-lg border border-critical/40 px-3 py-1.5 text-[11.5px] font-semibold text-critical"
                  >
                    <Ban className="h-3 w-3" /> Suspend
                  </button>
                </div>
              </div>
            )}
          </SectionCard>
        ))}
        {list.length === 0 && (
          <p className="py-10 text-center text-[13px] text-ink-500">No doctors with this status.</p>
        )}
      </div>
    </div>
  );
}