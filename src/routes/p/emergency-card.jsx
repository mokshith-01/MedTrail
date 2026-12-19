import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Check, Download, QrCode, RotateCcw, Siren, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { usePatient } from "@/lib/patientContext";
import {
  createEmergencyToken,
  emergencyTokenState,
  getEmergencyTokens,
  getMedications,
  revokeEmergencyToken,
} from "@/lib/api";
import { Loader, PageHeader, SectionCard } from "@/components/common/Primitives";
import Logo from "@/components/brand/Logo";
import { ageFromDob } from "@/lib/format";

export const Route = createFileRoute("/p/emergency-card")({
  head: () => ({ meta: [{ title: "Emergency card — Meditrail" }] }),
  component: EmergencyCardPage,
});

function EmergencyCardPage() {
  const { patient, refresh } = usePatient();
  const [editing, setEditing] = useState(false);
  const [meds, setMeds] = useState([]);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [tokens, setTokens] = useState(null);
  const [qrHours, setQrHours] = useState(24);
  const [qrBusy, setQrBusy] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!patient?.id) return;
    getEmergencyTokens(patient.id)
      .then(setTokens)
      .catch(() => setTokens([]));
    getMedications(patient.id).then(setMeds);
    setForm({
      bloodGroup: patient.bloodGroup || "",
      implants: patient.implants || "",
      allergiesText: (patient.allergies || []).map((a) => `${a.substance} | ${a.reaction} | ${a.severity}`).join("\n"),
      contactsText: (patient.emergencyContacts || []).map((c) => `${c.name} | ${c.relation} | ${c.phone}`).join("\n"),
    });
  }, [patient?.id]);

  if (!patient || !form) return <Loader label="Preparing your emergency card…" />;

  const save = async () => {
    setSaving(true);
    try {
      const allergies = form.allergiesText
        .split("\n")
        .map((line) => line.split("|").map((s) => s.trim()))
        .filter((parts) => parts[0])
        .map(([substance, reaction, severity]) => ({
          substance,
          reaction: reaction || "reaction not recorded",
          severity: severity || "mild",
        }));
      const emergencyContacts = form.contactsText
        .split("\n")
        .map((line) => line.split("|").map((s) => s.trim()))
        .filter((parts) => parts[0])
        .map(([name, relation, phone]) => ({ name, relation, phone }));
      await base44.entities.Patient.update(patient.id, {
        bloodGroup: form.bloodGroup,
        implants: form.implants,
        allergies,
        emergencyContacts,
      });
      refresh();
      setEditing(false);
      toast.success("Emergency card updated");
    } catch {
      toast.error("Could not save the card");
    } finally {
      setSaving(false);
    }
  };

  const activeMeds = meds.filter((m) => m.status === "active");

  const activeToken = (tokens || []).find((t) => emergencyTokenState(t) === "active") || null;
  const qrLink = activeToken && origin ? `${origin}/e/${activeToken.token}` : "";
  const qrSrc = qrLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(qrLink)}`
    : "";

  const generateQr = async () => {
    setQrBusy(true);
    try {
      const record = await createEmergencyToken(patient.id, qrHours);
      setTokens((list) => [record, ...(list || [])]);
      toast.success("Emergency QR generated");
    } catch {
      toast.error("Could not generate the emergency QR");
    } finally {
      setQrBusy(false);
    }
  };

  const revokeQr = async () => {
    if (!activeToken) return;
    setQrBusy(true);
    try {
      const updated = await revokeEmergencyToken(activeToken);
      setTokens((list) => (list || []).map((t) => (t.id === updated.id ? updated : t)));
      toast.success("Emergency QR revoked");
    } catch {
      toast.error("Could not revoke the emergency QR");
    } finally {
      setQrBusy(false);
    }
  };

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title="Emergency card"
          subtitle="What a responder needs in the first sixty seconds. Shown only through a logged emergency session."
          actions={
            <>
              <button
                onClick={() => setEditing((v) => !v)}
                className="rounded-xl border border-border bg-card px-3 py-2.5 text-[12.5px] font-semibold text-ink-700"
              >
                {editing ? "Close editor" : "Edit card"}
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-3 py-2.5 text-[12.5px] font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Save as wallet card
              </button>
            </>
          }
        />
      </div>

      <div className="surface overflow-hidden print-block">
        <div className="flex items-center justify-between px-5 py-4" style={{ background: "#10534F" }}>
          <div>
            <Logo size={24} dark className="mb-2" />
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-white/60">Emergency health card</p>
            <p className="mt-1 text-[19px] font-semibold text-white">{patient.name}</p>
            <p className="text-[12px] text-white/70">
              {ageFromDob(patient.dob)} yrs · {patient.sex} · {patient.tesseraId}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-white/60">Blood group</p>
            <p className="text-[30px] font-bold leading-none text-white">{patient.bloodGroup || "—"}</p>
          </div>
        </div>

        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-critical">
              <AlertTriangle className="h-3.5 w-3.5" /> Allergies
            </p>
            <ul className="mt-2 space-y-1">
              {(patient.allergies || []).length === 0 && (
                <li className="text-[13px] text-ink-500">None recorded</li>
              )}
              {(patient.allergies || []).map((a) => (
                <li key={a.substance} className="text-[14px] font-semibold text-ink">
                  {a.substance}
                  <span className="ml-1 text-[11.5px] font-normal text-ink-500">
                    {a.reaction} · {a.severity}
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
              Conditions
            </p>
            <ul className="mt-2 space-y-1">
              {(patient.conditions || []).map((c) => (
                <li key={c.name} className="text-[13px] text-ink-700">
                  {c.name} <span className="text-[11px] text-ink-500">(since {c.since})</span>
                </li>
              ))}
            </ul>

            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
              Implants / alerts
            </p>
            <p className="mt-1 text-[13px] text-ink-700">{patient.implants || "None recorded"}</p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
              Current medicines
            </p>
            <ul className="mt-2 space-y-1">
              {activeMeds.length === 0 && <li className="text-[13px] text-ink-500">None recorded</li>}
              {activeMeds.map((m) => (
                <li key={m.id} className="text-[13px] text-ink-700">
                  {m.name} {m.dose}
                </li>
              ))}
            </ul>

            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
              Emergency contacts
            </p>
            <ul className="mt-2 space-y-1.5">
              {(patient.emergencyContacts || []).map((c) => (
                <li key={c.name}>
                  <a
                    href={`tel:${c.phone.replace(/\s/g, "")}`}
                    className="text-[13px] font-semibold text-teal underline-offset-2 hover:underline"
                  >
                    {c.name}
                  </a>
                  <span className="ml-1 text-[11.5px] text-ink-500">
                    {c.relation} · {c.phone}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted px-5 py-3">
          <p className="text-[10.5px] uppercase tracking-[0.12em] text-ink-500">
            Meditrail ID · {patient.tesseraId}
          </p>
          {qrSrc ? (
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-700">
              <QrCode className="h-3.5 w-3.5 text-teal" /> Scan the QR below in an emergency
            </p>
          ) : (
            <p className="text-[10.5px] text-ink-500">Prototype card · fictional data</p>
          )}
        </div>
      </div>

      <SectionCard
        className="mt-5 print-block"
        title="Emergency QR"
        subtitle="A secure, revocable link to your emergency profile. It shows only what a responder needs, and every access is logged and notifies you."
      >
        {tokens === null ? (
          <Loader label="Checking your emergency QR…" />
        ) : activeToken ? (
          <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start">
            <div className="mx-auto w-[168px] rounded-2xl border border-border bg-white p-3 sm:mx-0">
              {qrSrc ? (
                <img
                  src={qrSrc}
                  alt={`Emergency QR code for ${patient.name}`}
                  className="h-full w-full"
                  width={144}
                  height={144}
                />
              ) : (
                <div className="flex h-[144px] items-center justify-center" role="status">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
                </div>
              )}
            </div>
            <div>
              <p className="text-[13px] font-semibold text-ink">
                Active until {new Date(activeToken.expiresAt).toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
                Printed on your card or shown on your phone, this QR opens the emergency access page.
                The responder confirms their identity and reason before seeing your emergency
                profile; the session lasts 30 minutes.
              </p>
              {qrLink && (
                <p className="mt-2 break-all rounded-lg bg-muted px-2.5 py-2 text-[10.5px] text-ink-500">
                  {qrLink}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={revokeQr}
                  disabled={qrBusy}
                  className="rounded-lg border border-critical/40 px-3 py-1.5 text-[12px] font-semibold text-critical disabled:opacity-60"
                >
                  Revoke link
                </button>
                <button
                  onClick={generateQr}
                  disabled={qrBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[12px] font-semibold text-teal disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Replace with a new link
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-[12.5px] leading-relaxed text-ink-500">
              You do not have an active emergency QR. Generate one to let responders open your
              emergency profile quickly. You can revoke it at any time.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                value={qrHours}
                onChange={(e) => setQrHours(Number(e.target.value))}
                className="rounded-xl border border-border bg-background px-3 py-2 text-[12.5px] outline-none focus:border-teal"
                aria-label="Emergency QR validity"
              >
                <option value={1}>Valid for 1 hour</option>
                <option value={24}>Valid for 24 hours</option>
                <option value={168}>Valid for 7 days</option>
              </select>
              <button
                onClick={generateQr}
                disabled={qrBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60"
              >
                <QrCode className="h-4 w-4" /> {qrBusy ? "Generating…" : "Generate emergency QR"}
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      {editing && (
        <SectionCard className="mt-5" title="Edit the emergency card" subtitle="One item per line, separated by |">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Blood group</span>
              <input
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Implants / alerts</span>
              <input
                value={form.implants}
                onChange={(e) => setForm({ ...form, implants: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                Allergies (substance | reaction | severity)
              </span>
              <textarea
                value={form.allergiesText}
                onChange={(e) => setForm({ ...form, allergiesText: e.target.value })}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                Emergency contacts (name | relation | phone)
              </span>
              <textarea
                value={form.contactsText}
                onChange={(e) => setForm({ ...form, contactsText: e.target.value })}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-teal"
              />
            </label>
          </div>
          <button
            onClick={save}
            disabled={saving}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            <Check className="h-4 w-4" /> {saving ? "Saving…" : "Save card"}
          </button>
        </SectionCard>
      )}

      <div className="no-print mt-5 grid gap-3 sm:grid-cols-2">
        <SectionCard title="Add to your phone">
          <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-500">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
            On iPhone: Share → Add to Home Screen. On Android: menu → Add to Home screen. The card
            then opens in one tap.
          </p>
        </SectionCard>
        <SectionCard title="How responders reach it">
          <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-500">
            <Siren className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
            They scan your emergency QR, or open the emergency flow and enter your Meditrail ID.
            They confirm who they are and why, you are notified, and the access is logged.
          </p>
          <Link to="/p/access-log" className="mt-2 inline-block text-[12px] font-semibold text-teal">
            See the access log
          </Link>
        </SectionCard>
      </div>

    </div>
  );
}