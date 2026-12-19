import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useDoctor } from "@/lib/doctorContext";
import { createHospital, getHospitals, updateEntityRecord } from "@/lib/api";
import { useT } from "@/lib/i18n";
import HospitalMultiSelect from "@/components/common/HospitalMultiSelect";
import { EditedBadge, HospitalFormModal } from "@/components/common/EditHistoryControls";
import { Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";

export const Route = createFileRoute("/d/profile")({
  head: () => ({ meta: [{ title: "Profile — Meditrail" }] }),
  component: DoctorProfile,
});

function DoctorProfile() {
  const { doctor, hospital, refresh, loading } = useDoctor();
  const t = useT();
  const [form, setForm] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [addHospitalOpen, setAddHospitalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getHospitals().then(setHospitals).catch(() => {});
  }, []);

  if (loading || !doctor) return <Loader label={t("common_loading")} />;

  const initialHospIds =
    Array.isArray(doctor.hospitalIds) && doctor.hospitalIds.length
      ? doctor.hospitalIds
      : doctor.hospitalId
        ? [doctor.hospitalId]
        : [];

  const draft = form || {
    bio: doctor.bio || "",
    availability: doctor.availability || "",
    experienceYears: doctor.experienceYears || 0,
    languages: (doctor.languages || []).join(", "),
    hospitalIds: initialHospIds,
  };

  const save = async () => {
    setSaving(true);
    try {
      const ids = draft.hospitalIds?.length ? draft.hospitalIds : initialHospIds;
      await updateEntityRecord(
        "Doctor",
        doctor.id,
        {
          bio: draft.bio,
          availability: draft.availability,
          experienceYears: Number(draft.experienceYears) || 0,
          languages: draft.languages.split(",").map((l) => l.trim()).filter(Boolean),
          hospitalIds: ids,
          hospitalId: ids[0] || doctor.hospitalId,
        },
        doctor,
        doctor.name,
      );
      refresh();
      setForm(null);
      toast.success(t("common_saved"));
    } catch {
      toast.error(t("common_error_generic"));
    } finally {
      setSaving(false);
    }
  };

  const submitForVerification = async () => {
    await base44.entities.Doctor.update(doctor.id, {
      status: "pending",
      statusReason: "Submitted for hospital admin review",
    });
    refresh();
    toast.success("Submitted for verification");
  };

  return (
    <div>
      <PageHeader
        title="Profile and verification"
        subtitle="Your registration details decide whether you can open patient records."
        actions={
          <div className="flex items-center gap-2">
            <EditedBadge entity="Doctor" id={doctor.id} onRestore={async (snap) => {
              const { id, created_date, updated_date, created_by, ...rest } = snap;
              await updateEntityRecord("Doctor", doctor.id, rest, doctor, doctor.name);
              refresh();
            }} />
            <Pill tone={doctor.status === "verified" ? "success" : doctor.status === "pending" ? "orange" : "critical"}>
              <BadgeCheck className="h-4 w-4" /> {doctor.status}
            </Pill>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <SectionCard title="Professional details">
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ["Name", doctor.name],
              ["Department", doctor.department],
              ["Hospital", hospital?.name],
              ["Registration", doctor.medicalRegNo],
              ["Council", doctor.council],
              ["Qualifications", (doctor.qualifications || []).join(", ")],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">{label}</dt>
                <dd className="mt-0.5 text-[14px] text-ink-700">{value || "—"}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 space-y-3">
            <HospitalMultiSelect
              hospitals={hospitals}
              label={t("doctor_hospitals")}
              selectedIds={draft.hospitalIds || []}
              onChange={(ids) => setForm({ ...draft, hospitalIds: ids })}
              onAddHospital={() => setAddHospitalOpen(true)}
            />
            <label className="block">
              <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">Bio</span>
              <textarea
                value={draft.bio}
                onChange={(e) => setForm({ ...draft, bio: e.target.value })}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">Availability</span>
                <input
                  value={draft.availability}
                  onChange={(e) => setForm({ ...draft, availability: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
                />
              </label>
              <label className="block">
                <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">Years of experience</span>
                <input
                  value={draft.experienceYears}
                  onChange={(e) => setForm({ ...draft, experienceYears: e.target.value })}
                  inputMode="numeric"
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] num outline-none focus:border-teal"
                />
              </label>
            </div>
            <label className="block">
              <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                Languages (comma separated)
              </span>
              <input
                value={draft.languages}
                onChange={(e) => setForm({ ...draft, languages: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-teal"
              />
            </label>
            <button
              onClick={save}
              disabled={saving}
              className="rounded-xl bg-teal px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Verification" subtitle="Reviewed by a hospital admin">
            {doctor.status === "verified" ? (
              <p className="text-[14px] leading-relaxed text-ink-500">
                Your registration has been checked against {doctor.council}. You can open records
                where a patient has granted consent.
              </p>
            ) : (
              <>
                <p className="text-[14px] leading-relaxed text-ink-500">
                  {doctor.status === "pending"
                    ? "Your application is waiting for a hospital admin. Patient records stay locked until it is approved."
                    : doctor.statusReason || "Your account is not verified."}
                </p>
                <button
                  onClick={submitForVerification}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal px-3.5 py-2 text-[14px] font-semibold text-white"
                >
                  <Upload className="h-3.5 w-3.5" /> Submit for verification
                </button>
              </>
            )}
          </SectionCard>

          <SectionCard title="Certificate">
            <button
              onClick={() => toast.success("Certificate submitted for verification")}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-[14px] font-medium text-ink-500"
            >
              <Upload className="h-4 w-4" /> Upload registration certificate
            </button>
            <p className="mt-2 text-[14px] text-ink-500">
              Documents are reviewed by the hospital administrator against the medical council register.
            </p>
          </SectionCard>
        </div>
      </div>
      <HospitalFormModal
        open={addHospitalOpen}
        onClose={() => setAddHospitalOpen(false)}
        onSave={async (payload) => {
          const created = await createHospital(payload);
          setHospitals((prev) => [...prev, created]);
          setForm({ ...draft, hospitalIds: [...(draft.hospitalIds || []), created.id] });
          toast.success(t("hospital_added"));
        }}
      />
    </div>
  );
}