import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Clock, Phone, X } from "lucide-react";
import { endEmergencySession, getEmergencyProfile, getEmergencySession } from "@/lib/api";
import { ageFromDob, fmtDateTime } from "@/lib/format";
import { Loader } from "@/components/common/Primitives";

export const Route = createFileRoute("/emergency_/session/$id")({
  head: () => ({ meta: [{ title: "Emergency profile — Meditrail" }] }),
  component: EmergencySessionPage,
});

function EmergencySessionPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getEmergencySession(id);
      setSession(s);
      if (s.endedAt) {
        setEnded(true);
        return;
      }
      const p = await getEmergencyProfile(s.patientId);
      setProfile(p);
    })().catch(() => {});
  }, [id]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const end = async () => {
    await endEmergencySession(id);
    setEnded(true);
  };

  if (!session) return <Loader label="Opening the emergency profile…" />;

  const msLeft = new Date(session.endsAt).getTime() - now;
  const minutes = Math.max(0, Math.floor(msLeft / 60000));
  const seconds = Math.max(0, Math.floor((msLeft % 60000) / 1000));
  const expired = msLeft <= 0;

  if (ended || expired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="surface max-w-[420px] p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBE7E5] text-critical">
            <Clock className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-[19px] font-semibold text-ink">Emergency session ended</h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
            Access expired {ended ? "when you ended it" : "after 30 minutes"}. The patient and their
            contacts have been notified, and the access is in the audit log.
          </p>
          <button
            onClick={() => navigate({ to: "/emergency" })}
            className="mt-4 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white"
          >
            Start a new session
          </button>
        </div>
      </div>
    );
  }

  const patient = profile?.patient;

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-critical px-5 py-3 text-white">
        <div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-[12px] font-bold uppercase tracking-[0.12em]">
              Emergency access ·{" "}
              {session.method === "break-glass"
                ? "break-glass"
                : session.method === "qr"
                  ? "emergency QR"
                  : "family OTP"}
            </span>
          </div>
          <span className="rounded-full bg-white/20 px-3 py-1 text-[12px] font-bold num">
            {minutes}:{String(seconds).padStart(2, "0")}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[640px] px-5 py-6">
        {!patient ? (
          <Loader label="Loading the minimum profile…" />
        ) : (
          <>
            <div className="surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.14em] text-ink-500">
                    Emergency health profile
                  </p>
                  <h1 className="mt-1 text-[24px] font-semibold text-ink">{patient.name}</h1>
                  <p className="text-[13px] text-ink-500">
                    {ageFromDob(patient.dob)} yrs · {patient.sex} · {patient.tesseraId}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10.5px] uppercase tracking-[0.14em] text-ink-500">Blood</p>
                  <p className="text-[32px] font-bold leading-none text-critical">
                    {patient.bloodGroup || "—"}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-critical">
                  <AlertTriangle className="h-3.5 w-3.5" /> Allergies
                </p>
                <ul className="mt-2 space-y-1">
                  {(patient.allergies || []).length === 0 && (
                    <li className="text-[15px] font-semibold text-ink">None recorded</li>
                  )}
                  {(patient.allergies || []).map((a) => (
                    <li key={a.substance} className="text-[17px] font-bold leading-snug text-ink">
                      {a.substance}
                      <span className="ml-1.5 text-[12px] font-normal text-ink-500">
                        {a.reaction} · {a.severity}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">
                  Critical conditions
                </p>
                <ul className="mt-1.5 space-y-1">
                  {(patient.conditions || []).map((c) => (
                    <li key={c.name} className="text-[14px] text-ink-700">
                      {c.name}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">
                  Current medicines
                </p>
                <ul className="mt-1.5 space-y-1">
                  {(profile.medications || []).map((m) => (
                    <li key={m.id} className="text-[14px] text-ink-700">
                      {m.name} {m.dose}
                    </li>
                  ))}
                  {(profile.medications || []).length === 0 && (
                    <li className="text-[14px] text-ink-500">None recorded</li>
                  )}
                </ul>
              </div>

              {patient.implants && (
                <div className="mt-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">
                    Implants / alerts
                  </p>
                  <p className="mt-1 text-[14px] text-ink-700">{patient.implants}</p>
                </div>
              )}
            </div>

            <div className="surface mt-4 p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">
                Emergency contacts
              </p>
              <ul className="mt-2 space-y-2">
                {(patient.emergencyContacts || []).map((c) => (
                  <li key={c.name}>
                    <a
                      href={`tel:${c.phone.replace(/\s/g, "")}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal px-3.5 py-2 text-[13.5px] font-semibold text-white"
                    >
                      <Phone className="h-3.5 w-3.5" /> {c.name} · {c.phone}
                    </a>
                    <span className="ml-2 text-[11.5px] text-ink-500">{c.relation}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 rounded-xl bg-muted px-4 py-3 text-[11.5px] leading-relaxed text-ink-500">
              Accessed by {session.responderName} ({session.organisation}, ID {session.responderIdNo}) at{" "}
              {fmtDateTime(session.startedAt)}. Reason: {session.reason}. The patient and their
              emergency contacts were notified.
            </div>

            <button
              onClick={end}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-critical px-4 py-3 text-[13px] font-semibold text-critical"
            >
              <X className="h-4 w-4" /> End session now
            </button>
          </>
        )}
      </div>
    </div>
  );
}