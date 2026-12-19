import { useState } from "react";
import { ChevronDown, FileText, HeartPulse, Pill, ScanLine, Stethoscope, Syringe } from "lucide-react";
import { HospitalChip, FlagBadge, Pill as Badge, StatusPill } from "@/components/common/Primitives";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND_META = {
  encounter: { icon: Stethoscope, label: "Consultation" },
  lab: { icon: FileText, label: "Lab report" },
  imaging: { icon: ScanLine, label: "Imaging" },
  cardiac: { icon: HeartPulse, label: "Cardiac test" },
  prescription: { icon: Pill, label: "Prescription" },
  vaccination: { icon: Syringe, label: "Vaccination" },
};

export default function TimelineItem({ item, hospitals, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const meta = KIND_META[item.kind] || KIND_META.encounter;
  const Icon = meta.icon;
  const raw = item.raw || {};

  return (
    <article className="relative pl-8">
      <span className="absolute left-0 top-3 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-ink-500">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="absolute left-[11px] top-10 h-[calc(100%-1rem)] w-px bg-border last:hidden" />

      <div className="surface mb-4 overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-start gap-3 p-4 text-left"
          aria-expanded={open}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-500">
                {fmtDate(item.date)}
              </span>
              <HospitalChip hospitals={hospitals} hospitalId={item.hospitalId} />
              {item.kind === "lab" && item.verified === false && (
                <Badge tone="orange">Unverified · uploaded</Badge>
              )}
              {raw.status === "draft" && <StatusPill status="draft" />}
            </div>
            <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-ink">{item.title}</h3>
            <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-500">
              {item.summary || meta.label}
            </p>
            {item.doctorName && (
              <p className="mt-1 text-[11.5px] font-medium text-teal">{item.doctorName}</p>
            )}
          </div>
          <ChevronDown
            className={cn("mt-1 h-4 w-4 shrink-0 text-ink-500 transition", open && "rotate-180")}
          />
        </button>

        {open && (
          <div className="border-t border-border bg-muted/40 px-4 py-4 text-[13px] leading-relaxed text-ink-700">
            {item.kind === "encounter" && (
              <div className="space-y-3">
                <Detail label="Type" value={raw.type} />
                <Detail label="Symptoms" value={raw.notes?.symptoms} />
                <Detail label="Examination" value={raw.notes?.findings} />
                <Detail label="Diagnosis" value={(raw.notes?.diagnosis || []).join(", ")} />
                <Detail label="Plan" value={raw.notes?.plan} />
                {raw.notes?.followUpInstructions && (
                  <Detail label="Follow-up" value={raw.notes.followUpInstructions} />
                )}
                {raw.createdVia === "voice" && (
                  <Badge tone="aqua">Entered by voice, reviewed by clinician</Badge>
                )}
              </div>
            )}

            {item.kind === "lab" && (
              <div className="space-y-3">
                {(raw.tests || []).length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[12.5px]">
                      <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wide text-ink-500">
                          <th className="py-1.5 pr-3">Test</th>
                          <th className="py-1.5 pr-3">Value</th>
                          <th className="py-1.5 pr-3">Reference</th>
                          <th className="py-1.5">Flag</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(raw.tests || []).map((t) => (
                          <tr key={t.name} className="border-t border-border/60">
                            <td className="py-1.5 pr-3 font-medium text-ink">{t.name}</td>
                            <td className="py-1.5 pr-3 num">
                              {t.value} {t.unit}
                            </td>
                            <td className="py-1.5 pr-3 num text-ink-500">
                              {t.refLow ?? "—"}–{t.refHigh ?? "—"} {t.unit}
                            </td>
                            <td className="py-1.5">
                              <FlagBadge flag={t.flag} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {raw.findingsText && <p>{raw.findingsText}</p>}
                {raw.source === "patient-uploaded" && (
                  <p className="text-[11.5px] text-ink-500">
                    Uploaded by the patient. Not yet reviewed by a clinician.
                  </p>
                )}
                {raw.reviewedBy && (
                  <p className="text-[11.5px] text-teal">Reviewed by {raw.reviewedBy}</p>
                )}
              </div>
            )}

            {item.kind === "prescription" && (
              <ul className="space-y-2">
                {(raw.items || []).map((i) => (
                  <li key={i.drug} className="rounded-lg bg-card px-3 py-2">
                    <span className="font-medium text-ink">{i.drug}</span>
                    <span className="text-ink-500">
                      {" "}
                      · {i.frequency} · {i.durationDays} days{i.instructions ? ` · ${i.instructions}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {item.kind === "vaccination" && (
              <div className="space-y-1.5">
                <Detail label="Schedule" value={raw.schedule === "child" ? "Childhood immunisation" : "Adult"} />
                <Detail label="Due" value={fmtDate(raw.dueDate)} />
                <Detail label="Given" value={raw.givenDate ? fmtDate(raw.givenDate) : "Not yet"} />
                <Detail label="Batch" value={raw.batchNo} />
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function Detail({ label, value }) {
  if (!value) return null;
  return (
    <p>
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-500">
        {label}:{" "}
      </span>
      <span className="text-ink-700">{value}</span>
    </p>
  );
}