import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { usePatient } from "@/lib/patientContext";
import { ageFromDob } from "@/lib/format";
import { Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/family")({
  head: () => ({ meta: [{ title: "Family — Meditrail" }] }),
  component: FamilyPage,
});

function FamilyPage() {
  const { patient, family, switchProfile, refresh, loading } = usePatient();
  const navigate = useNavigate();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", relation: "Daughter", dob: "", sex: "female", bloodGroup: "" });
  const [saving, setSaving] = useState(false);

  if (loading || !patient) return <Loader label="Loading your family…" />;

  const addDependent = async () => {
    if (!form.name.trim() || !form.dob) {
      toast.error("Enter a name and date of birth");
      return;
    }
    setSaving(true);
    try {
      const tesseraId = `MTR-${Math.floor(1000 + Math.random() * 8999)}-${Math.floor(1000 + Math.random() * 8999)}`;
      const created = await base44.entities.Patient.create({
        tesseraId,
        name: form.name,
        dob: form.dob,
        sex: form.sex,
        bloodGroup: form.bloodGroup,
        city: patient.city,
        relationLabel: form.relation,
        guardianIds: [patient.id],
        dependentIds: [],
        allergies: [],
        conditions: [],
        emergencyContacts: [{ name: patient.name, relation: "Guardian", phone: patient.phone }],
        simpleMode: false,
        abhaLinked: false,
      });
      await base44.entities.Patient.update(patient.id, {
        dependentIds: [...(patient.dependentIds || []), created.id],
      });
      refresh();
      setShowAdd(false);
      setForm({ name: "", relation: "Daughter", dob: "", sex: "female", bloodGroup: "" });
      toast.success("Profile added. Switch to it from the top of the screen.");
    } catch {
      toast.error("Could not add the profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Family"
        subtitle="Everyone you look after, in one place. Guardians can manage a dependent's records fully."
        actions={
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Add dependent
          </button>
        }
      />

      {showAdd && (
        <SectionCard className="mb-5" title="New dependent profile" subtitle="They get their own timeline, medicines and appointments.">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Full name"
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            />
            <input
              value={form.relation}
              onChange={(e) => setForm({ ...form, relation: e.target.value })}
              placeholder="Relation (Son, Mother…)"
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            />
            <input
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            />
            <select
              value={form.sex}
              onChange={(e) => setForm({ ...form, sex: e.target.value })}
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
            <input
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
              placeholder="Blood group (optional)"
              className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
            />
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={addDependent}
              disabled={saving}
              className="rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Create profile"}
            </button>
            <button
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-border px-4 py-2.5 text-[13px] font-semibold text-ink-700"
            >
              Cancel
            </button>
          </div>
        </SectionCard>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {family.map((member) => {
          const age = ageFromDob(member.dob);
          const isMinor = age < 18;
          const isElder = age >= 70;
          return (
            <article
              key={member.id}
              className={cn(
                "surface p-4",
                member.id === patient.id && "ring-2 ring-teal/20",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[15px] font-semibold text-ink">{member.name}</p>
                  <p className="mt-0.5 text-[12px] text-ink-500">
                    {member.relationLabel || "Family"} · {age} years · {member.sex}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-ink-500">{member.tesseraId}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {isMinor && <Pill tone="aqua">Minor</Pill>}
                  {isElder && <Pill tone="orange">Elder</Pill>}
                  {member.id === patient.id && <Pill tone="teal">Viewing</Pill>}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(member.allergies || []).slice(0, 2).map((a) => (
                  <Pill key={a.substance} tone="critical">
                    {a.substance}
                  </Pill>
                ))}
                {(member.conditions || []).slice(0, 2).map((c) => (
                  <Pill key={c.name} tone="neutral">
                    {c.name}
                  </Pill>
                ))}
              </div>

              {member.id !== patient.id && (
                <button
                  onClick={() => {
                    switchProfile(member.id);
                    navigate({ to: "/p/home" });
                  }}
                  className="mt-3 w-full rounded-xl border border-teal/30 px-3 py-2 text-[12.5px] font-semibold text-teal"
                >
                  Open {member.name.split(" ")[0]}'s records
                </button>
              )}
            </article>
          );
        })}
      </div>

      <SectionCard className="mt-5" title="Guardians" subtitle="Who can manage these profiles">
        <ul className="divide-y divide-border">
          <li className="flex items-center justify-between py-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-[11px] font-semibold text-teal-900">
                {patient.name.slice(0, 2).toUpperCase()}
              </span>
              <div>
                <p className="text-[13px] font-medium text-ink">{patient.name}</p>
                <p className="text-[11px] text-ink-500">Primary guardian for this family</p>
              </div>
            </div>
            <Pill tone="success">verified</Pill>
          </li>
          <li className="flex items-center justify-between py-2.5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-ink-500" />
              <p className="text-[12.5px] text-ink-500">Invite another guardian</p>
            </div>
            <button
              onClick={() => toast.success("Invite sent (simulated)")}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11.5px] font-semibold text-ink-700"
            >
              <UserPlus className="h-3 w-3" /> Invite
            </button>
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}