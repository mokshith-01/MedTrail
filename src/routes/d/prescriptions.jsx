import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pill as PillIcon } from "lucide-react";
import { useDoctor } from "@/lib/doctorContext";
import { getDoctorPrescriptions, getPatients } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { EmptyState, Loader, PageHeader, SectionCard } from "@/components/common/Primitives";

export const Route = createFileRoute("/d/prescriptions")({
  head: () => ({ meta: [{ title: "Prescriptions — Meditrail" }] }),
  component: DoctorPrescriptions,
});

function DoctorPrescriptions() {
  const { doctor, hospital } = useDoctor();
  const [items, setItems] = useState(null);
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    if (!doctor?.id) return;
    Promise.all([getDoctorPrescriptions(doctor.id), getPatients()]).then(([p, list]) => {
      setItems(p);
      setPatients(list);
    });
  }, [doctor?.id]);

  if (!items) return <Loader label="Loading prescriptions…" />;

  return (
    <div>
      <PageHeader
        title="Prescriptions issued"
        subtitle={`${hospital?.name || ""} · numbered and signed in the prototype`}
      />

      {items.length === 0 ? (
        <EmptyState icon={PillIcon} title="No prescriptions yet" body="Finalise a consultation with medicines to issue one." />
      ) : (
        <div className="space-y-3">
          {items.map((p) => (
            <SectionCard key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[14px] font-semibold text-ink">{p.number}</p>
                  <p className="text-[12px] text-ink-500">
                    {patients.find((x) => x.id === p.patientId)?.name || "Patient"} · {fmtDateTime(p.issuedAt)}
                  </p>
                </div>
                <span className="text-[11px] uppercase tracking-wide text-ink-500">
                  {doctor.medicalRegNo}
                </span>
              </div>
              <ul className="mt-3 space-y-1.5">
                {(p.items || []).map((i) => (
                  <li key={i.drug} className="text-[12.5px] text-ink-700">
                    <span className="font-medium text-ink">{i.drug}</span> · {i.frequency} · {i.durationDays} days
                    {i.instructions ? ` · ${i.instructions}` : ""}
                  </li>
                ))}
              </ul>
              {p.notes && <p className="mt-2 text-[11.5px] text-ink-500">{p.notes}</p>}
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}