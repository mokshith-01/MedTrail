import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Mic,
  MicOff,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useDoctor } from "@/lib/doctorContext";
import { useSession } from "@/lib/session";
import { getClinicalData, issuePrescription, saveEncounter } from "@/lib/api";
import { DRUGS, allergyConflicts, duplicateTherapy, interactionWarnings } from "@/lib/drugs";
import { ageFromDob, fmtDate } from "@/lib/format";
import { Loader, PageHeader, Pill, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/d/consult/$patientId")({
  validateSearch: (search) => ({
    appointmentId: typeof search.appointmentId === "string" ? search.appointmentId : undefined,
  }),
  head: () => ({ meta: [{ title: "Consultation — Meditrail" }] }),
  component: ConsultPage,
});

const FREQUENCIES = ["OD", "BD", "TDS", "QID", "HS", "SOS"];

const SAMPLE_DICTATION =
  "Chief complaint: tiredness and increased thirst for three weeks. Symptoms: waking twice at night to pass urine, mild blurring of vision while reading. Examination: BP 152 by 94, weight 84 kg, no pedal oedema, reduced sensation at both great toes. Diagnosis: type 2 diabetes mellitus uncontrolled, early peripheral neuropathy. Plan: continue metformin, add empagliflozin 10 mg once daily, dietitian review, foot care advice. Follow up in 2 weeks.";

const MARKER_MAP = {
  "chief complaint": "chiefComplaint",
  symptoms: "symptoms",
  examination: "findings",
  findings: "findings",
  diagnosis: "diagnosis",
  plan: "plan",
  treatment: "plan",
  advice: "plan",
};

function parseDictation(text) {
  const tokens = text.split(
    /\b(chief complaint|symptoms|examination|findings|diagnosis|plan|treatment|advice|follow[ -]?up[^.:]*)\b[:\-]?/i,
  );
  const out = {};
  for (let i = 1; i < tokens.length; i += 2) {
    const marker = (tokens[i] || "").toLowerCase();
    const content = (tokens[i + 1] || "").trim();
    const key = MARKER_MAP[marker] || (marker.startsWith("follow") ? "followUpInstructions" : null);
    if (key && content) out[key] = content;
  }
  return out;
}

function ConsultPage() {
  const { patientId } = Route.useParams();
  const { appointmentId } = Route.useSearch();
  const navigate = useNavigate();
  const { doctor, hospital } = useDoctor();
  const { lang } = useSession();
  const [data, setData] = useState(null);
  const [form, setForm] = useState({
    chiefComplaint: "",
    symptoms: "",
    findings: "",
    diagnosis: "",
    plan: "",
    followUpDate: "",
    followUpInstructions: "",
  });
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [rx, setRx] = useState([]);
  const [drugQuery, setDrugQuery] = useState("");
  const [override, setOverride] = useState("");
  const [saving, setSaving] = useState(false);
  const recognition = useRef(null);

  useEffect(() => {
    if (!doctor?.id) return;
    getClinicalData(
      { role: "doctor", doctorId: doctor.id, label: `${doctor.name} · ${hospital?.name || ""}` },
      patientId,
    )
      .then(setData)
      .catch(() => toast.error("Consent is required before starting a consultation"));
  }, [doctor?.id, patientId, hospital?.name]);

  useEffect(() => () => recognition.current?.stop?.(), []);

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast.error("This browser has no speech recognition. Use “Simulate dictation”.");
      return;
    }
    const rec = new SR();
    rec.lang = lang === "hi" ? "hi-IN" : lang === "te" ? "te-IN" : "en-IN";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let text = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        text += event.results[i][0].transcript;
      }
      setTranscript((prev) => `${prev} ${text}`.trim());
      setUsedVoice(true);
    };
    rec.onerror = () => {
      setListening(false);
      toast.error("Microphone unavailable. Use “Simulate dictation”.");
    };
    rec.onend = () => setListening(false);
    rec.start();
    recognition.current = rec;
    setListening(true);
  };

  const stopVoice = () => {
    recognition.current?.stop?.();
    setListening(false);
  };

  const applyTranscript = (text) => {
    const parsed = parseDictation(text);
    setForm((f) => ({
      ...f,
      chiefComplaint: parsed.chiefComplaint || f.chiefComplaint,
      symptoms: parsed.symptoms || f.symptoms,
      findings: parsed.findings || f.findings,
      diagnosis: parsed.diagnosis || f.diagnosis,
      plan: parsed.plan || f.plan,
      followUpInstructions: parsed.followUpInstructions || f.followUpInstructions,
    }));
    setUsedVoice(true);
    if (/in\s+(\d+)\s+(day|week|month)/i.test(text)) {
      const m = text.match(/in\s+(\d+)\s+(day|week|month)/i);
      const days = Number(m[1]) * (m[2].toLowerCase().startsWith("week") ? 7 : m[2].toLowerCase().startsWith("month") ? 30 : 1);
      setForm((f) => ({
        ...f,
        followUpDate: new Date(Date.now() + days * 864e5).toISOString().slice(0, 10),
      }));
    }
    toast.success("Transcript organised into the fields below. Review before saving.");
  };

  if (!data) return <Loader label="Opening the consultation…" />;

  const activeMeds = data.medications.filter((m) => m.status === "active").map((m) => m.name);
  const allergyHits = Array.from(
    new Set(rx.flatMap((item) => allergyConflicts(item.drug, data.patient.allergies))),
  );
  const interactions = interactionWarnings([...rx.map((i) => i.drug), ...activeMeds]);
  const duplicates = duplicateTherapy(rx, activeMeds);
  const blocked = allergyHits.length > 0 && !override.trim();

  const matches = drugQuery.trim()
    ? DRUGS.filter((d) => d.name.toLowerCase().includes(drugQuery.toLowerCase())).slice(0, 6)
    : [];

  const addDrug = (drug) => {
    setRx((prev) => [
      ...prev,
      {
        drug: `${drug.name} ${drug.strength}`,
        dose: drug.strength,
        frequency: "BD",
        durationDays: 7,
        instructions: "",
      },
    ]);
    setDrugQuery("");
  };

  const save = async (status) => {
    if (!form.chiefComplaint.trim()) {
      toast.error("Add a chief complaint first");
      return;
    }
    if (blocked) {
      toast.error("Resolve the allergy warning, or record an override reason.");
      return;
    }
    setSaving(true);
    try {
      const encounter = await saveEncounter(
        {
          patientId,
          hospitalId: doctor.hospitalId,
          doctorId: doctor.id,
          date: new Date().toISOString(),
          type: "OPD",
          chiefComplaint: form.chiefComplaint,
          notes: {
            symptoms: form.symptoms,
            findings: form.findings,
            diagnosis: form.diagnosis
              .split(",")
              .map((d) => d.trim())
              .filter(Boolean),
            plan: form.plan,
            followUpDate: form.followUpDate ? new Date(form.followUpDate).toISOString() : "",
            followUpInstructions: form.followUpInstructions,
          },
          createdVia: usedVoice ? "voice" : "typed",
          status,
          appointmentId,
        },
        `${doctor.name} · ${hospital?.name || ""}`,
      );

      if (status === "final" && rx.length) {
        await issuePrescription({
          patientId,
          doctorId: doctor.id,
          hospitalId: doctor.hospitalId,
          encounterId: encounter.id,
          items: rx,
          notes: override ? `Allergy override: ${override}` : form.plan,
          doctorName: doctor.name,
          hospitalName: hospital?.name || "",
        });
      }

      if (appointmentId) {
        await base44.entities.Appointment.update(appointmentId, {
          status: "completed",
          encounterId: encounter.id,
        });
      }

      toast.success(status === "final" ? "Consultation finalised" : "Draft saved");
      navigate({ to: "/d/patient/$id", params: { id: patientId } });
    } catch {
      toast.error("Could not save the consultation");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Link
        to="/d/patient/$id"
        params={{ id: patientId }}
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to the record
      </Link>

      <PageHeader
        title={`Consultation · ${data.patient.name}`}
        subtitle={`${ageFromDob(data.patient.dob)} yrs · ${data.patient.sex} · ${data.patient.bloodGroup}`}
        actions={<Pill tone="success">Consent active</Pill>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <SectionCard
            title="Dictate or type the note"
            subtitle="Nothing is saved until you approve it"
            action={
              <button
                onClick={listening ? stopVoice : startVoice}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-semibold",
                  listening ? "bg-critical text-white" : "border border-border text-ink-700",
                )}
              >
                {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {listening ? "Stop" : "Mic"}
              </button>
            }
          >
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={3}
              placeholder="Live transcript appears here. You can also type or paste a dictation."
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[12.5px] outline-none focus:border-teal"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                onClick={() => applyTranscript(SAMPLE_DICTATION)}
                className="rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
              >
                Simulate dictation
              </button>
              <button
                onClick={() => applyTranscript(transcript)}
                disabled={!transcript.trim()}
                className="rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white disabled:opacity-40"
              >
                Organise into fields
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Structured note">
            <div className="space-y-3">
              {[
                { key: "chiefComplaint", label: "Chief complaint" },
                { key: "symptoms", label: "Symptoms / history" },
                { key: "findings", label: "Examination findings" },
                { key: "diagnosis", label: "Diagnosis (comma separated)" },
                { key: "plan", label: "Plan / treatment" },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    {field.label}
                  </span>
                  <textarea
                    value={form[field.key]}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    rows={2}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[12.5px] outline-none focus:border-teal"
                  />
                </label>
              ))}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    Follow-up date
                  </span>
                  <input
                    type="date"
                    value={form.followUpDate}
                    onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[12.5px] outline-none focus:border-teal"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    Follow-up instructions
                  </span>
                  <input
                    value={form.followUpInstructions}
                    onChange={(e) => setForm({ ...form, followUpInstructions: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[12.5px] outline-none focus:border-teal"
                  />
                </label>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Prescription" subtitle="Safety checks run as you add drugs">
            <div className="relative">
              <input
                value={drugQuery}
                onChange={(e) => setDrugQuery(e.target.value)}
                placeholder="Search a medicine (e.g. amoxicillin)"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
              />
              {matches.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-border bg-card shadow-lg">
                  {matches.map((d) => (
                    <li key={`${d.name}-${d.strength}`}>
                      <button
                        onClick={() => addDrug(d)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-[12.5px] hover:bg-teal-50"
                      >
                        <span className="font-medium text-ink">{d.name}</span>
                        <span className="text-ink-500">
                          {d.strength} · {d.form}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-3 space-y-2">
              {rx.map((item, i) => (
                <div key={`${item.drug}-${i}`} className="rounded-xl border border-border p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-ink">{item.drug}</p>
                    <button
                      onClick={() => setRx((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-ink-500 hover:text-critical"
                      aria-label="Remove drug"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <input
                      value={item.dose}
                      onChange={(e) =>
                        setRx((prev) => prev.map((r, idx) => (idx === i ? { ...r, dose: e.target.value } : r)))
                      }
                      placeholder="Dose"
                      className="rounded-lg border border-border bg-background px-2 py-1.5 text-[11.5px] outline-none focus:border-teal"
                    />
                    <select
                      value={item.frequency}
                      onChange={(e) =>
                        setRx((prev) => prev.map((r, idx) => (idx === i ? { ...r, frequency: e.target.value } : r)))
                      }
                      className="rounded-lg border border-border bg-background px-2 py-1.5 text-[11.5px] outline-none focus:border-teal"
                    >
                      {FREQUENCIES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                    <input
                      value={item.durationDays}
                      onChange={(e) =>
                        setRx((prev) =>
                          prev.map((r, idx) => (idx === i ? { ...r, durationDays: Number(e.target.value) } : r)),
                        )
                      }
                      type="number"
                      min={1}
                      className="rounded-lg border border-border bg-background px-2 py-1.5 text-[11.5px] num outline-none focus:border-teal"
                    />
                    <input
                      value={item.instructions}
                      onChange={(e) =>
                        setRx((prev) =>
                          prev.map((r, idx) => (idx === i ? { ...r, instructions: e.target.value } : r)),
                        )
                      }
                      placeholder="Instructions"
                      className="rounded-lg border border-border bg-background px-2 py-1.5 text-[11.5px] outline-none focus:border-teal"
                    />
                  </div>
                </div>
              ))}
              {rx.length === 0 && (
                <p className="flex items-center gap-1.5 text-[12px] text-ink-500">
                  <Plus className="h-3.5 w-3.5" /> No medicines added yet.
                </p>
              )}
            </div>

            {allergyHits.length > 0 && (
              <div className="mt-3 rounded-xl border border-critical bg-[#FBE7E5] p-3">
                <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-critical">
                  <AlertTriangle className="h-4 w-4" /> Allergy conflict: {allergyHits.join(", ")}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-700">
                  {data.patient.name} has a recorded allergy. Prescribing is blocked until you record
                  a clinical override reason.
                </p>
                <input
                  value={override}
                  onChange={(e) => setOverride(e.target.value)}
                  placeholder="Override reason (required to proceed)"
                  className="mt-2 w-full rounded-lg border border-critical/50 bg-card px-3 py-2 text-[12px] outline-none focus:border-critical"
                />
              </div>
            )}

            {interactions.length > 0 && (
              <div className="mt-3 rounded-xl border border-orange/50 bg-orange-100 p-3">
                <p className="text-[12px] font-bold text-ink">Interaction warnings</p>
                <ul className="mt-1 space-y-1">
                  {interactions.map((w) => (
                    <li key={w} className="text-[11.5px] text-ink-700">
                      · {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {duplicates.length > 0 && (
              <div className="mt-3 rounded-xl bg-muted p-3">
                <p className="text-[12px] font-semibold text-ink">Duplicate therapy</p>
                <ul className="mt-1 space-y-1">
                  {duplicates.map((d) => (
                    <li key={d} className="text-[11.5px] text-ink-700">
                      · {d}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </SectionCard>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => save("final")}
              disabled={saving || blocked}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-3 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              <Check className="h-4 w-4" /> {saving ? "Saving…" : "Finalise and issue"}
            </button>
            <button
              onClick={() => save("draft")}
              disabled={saving}
              className="rounded-xl border border-border px-4 py-3 text-[13px] font-semibold text-ink-700"
            >
              Save draft
            </button>
          </div>
          <p className="text-[11px] text-ink-500">
            Finalised notes are locked. Amendments are added as addenda, and every action is audited.
          </p>
        </div>

        <div className="space-y-4">
          <SectionCard title="Prior history" subtitle="Shown side by side while you write">
            <ul className="space-y-2">
              {data.encounters.slice(0, 4).map((e) => (
                <li key={e.id} className="rounded-xl bg-muted px-3 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-ink-500">{fmtDate(e.date)}</p>
                  <p className="text-[12.5px] font-medium text-ink">{e.chiefComplaint}</p>
                  <p className="text-[11px] text-ink-500">{(e.notes?.diagnosis || []).join(", ")}</p>
                </li>
              ))}
              {data.encounters.length === 0 && (
                <li className="text-[12px] text-ink-500">No previous encounters shared.</li>
              )}
            </ul>
          </SectionCard>

          <SectionCard title="Current medicines">
            <ul className="space-y-1.5">
              {data.medications
                .filter((m) => m.status === "active")
                .map((m) => (
                  <li key={m.id} className="text-[12px] text-ink-700">
                    {m.name} {m.dose}
                  </li>
                ))}
              {activeMeds.length === 0 && <li className="text-[12px] text-ink-500">None.</li>}
            </ul>
          </SectionCard>

          <SectionCard title="Allergies">
            <ul className="space-y-1.5">
              {(data.patient.allergies || []).map((a) => (
                <li key={a.substance} className="text-[12px] font-medium text-critical">
                  {a.substance}
                  <span className="ml-1 font-normal text-ink-500">({a.reaction})</span>
                </li>
              ))}
              {(data.patient.allergies || []).length === 0 && (
                <li className="text-[12px] text-ink-500">None recorded.</li>
              )}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}