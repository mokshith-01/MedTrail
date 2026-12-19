import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Pill as PillIcon, Printer, Share2 } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import { getDoctors, getHospitals, getPrescriptions } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import {
  EmptyState,
  HospitalChip,
  Loader,
  PageHeader,
  SectionCard,
} from "@/components/common/Primitives";

export const Route = createFileRoute("/p/prescriptions")({
  head: () => ({ meta: [{ title: "Prescriptions — Meditrail" }] }),
  component: PrescriptionsPage,
});

function PrescriptionsPage() {
  const { patient } = usePatient();
  const [items, setItems] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);

  useEffect(() => {
    if (!patient?.id) return;
    Promise.all([getPrescriptions(patient.id), getDoctors(), getHospitals()]).then(([p, d, h]) => {
      setItems(p);
      setDoctors(d);
      setHospitals(h);
    });
  }, [patient?.id]);

  if (!items) return <Loader label="Loading prescriptions…" />;

  const doctorName = (id) => doctors.find((d) => d.id === id)?.name || "Doctor";
  const hospitalName = (id) => hospitals.find((h) => h.id === id)?.name || "";

  const asText = (p) =>
    [
      `Prescription ${p.number}`,
      `${patient.name} · ${patient.tesseraId}`,
      `${doctorName(p.doctorId)} · ${hospitalName(p.hospitalId)}`,
      fmtDate(p.issuedAt),
      "",
      ...(p.items || []).map(
        (i) => `${i.drug} — ${i.frequency} for ${i.durationDays} days. ${i.instructions || ""}`,
      ),
      p.notes ? `\nNotes: ${p.notes}` : "",
    ].join("\n");

  return (
    <div>
      <PageHeader
        title="Prescriptions"
        subtitle="Issued by your doctors, newest first. Print or share any of them."
      />

      {items.length === 0 ? (
        <EmptyState icon={PillIcon} title="No prescriptions yet" body="When a doctor finalises a prescription it appears here." />
      ) : (
        <div className="space-y-3">
          {items.map((p) => (
            <SectionCard key={p.id} className="print-block">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                      {fmtDate(p.issuedAt)}
                    </span>
                    <HospitalChip hospitals={hospitals} hospitalId={p.hospitalId} />
                  </div>
                  <p className="mt-1.5 text-[15px] font-semibold text-ink">{p.number}</p>
                  <p className="text-[12px] text-ink-500">{doctorName(p.doctorId)}</p>
                </div>
                <div className="no-print flex gap-1.5">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(asText(p));
                      toast.success("Prescription copied");
                    }}
                    className="rounded-lg border border-border p-2 text-ink-500 hover:text-teal"
                    aria-label="Copy prescription"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="rounded-lg border border-border p-2 text-ink-500 hover:text-teal"
                    aria-label="Print prescription"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      const text = asText(p);
                      if (navigator.share) {
                        try {
                          await navigator.share({ title: p.number, text });
                          return;
                        } catch {
                          /* fall through to copy */
                        }
                      }
                      navigator.clipboard?.writeText(text);
                      toast.success("Copied, ready to paste");
                    }}
                    className="rounded-lg border border-border p-2 text-ink-500 hover:text-teal"
                    aria-label="Share prescription"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <ul className="mt-3 space-y-2">
                {(p.items || []).map((i) => (
                  <li key={i.drug} className="rounded-xl bg-muted px-3 py-2">
                    <p className="text-[13px] font-semibold text-ink">{i.drug}</p>
                    <p className="text-[11.5px] text-ink-500">
                      {i.frequency} · {i.durationDays} days
                      {i.instructions ? ` · ${i.instructions}` : ""}
                    </p>
                  </li>
                ))}
              </ul>

              {p.notes && <p className="mt-3 text-[12px] leading-relaxed text-ink-700">{p.notes}</p>}
              <p className="mt-3 border-t border-border pt-2 text-[10.5px] uppercase tracking-wide text-ink-500">
                {doctorName(p.doctorId)} · {hospitalName(p.hospitalId)} · prototype document
              </p>
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}