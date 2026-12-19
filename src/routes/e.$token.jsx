import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { Loader } from "@/components/common/Primitives";
import { resolveEmergencyToken, startEmergencySession } from "@/lib/api";
import { ageFromDob } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/e/$token")({
  head: () => ({
    meta: [{ title: "Emergency QR access — Meditrail" }, { name: "robots", content: "noindex" }],
  }),
  component: EmergencyQrPage,
});

const REASONS = ["Unconscious / unresponsive", "Cardiac arrest", "Major trauma", "Other"];

const STATE_COPY = {
  revoked: "This emergency QR link was revoked by the patient.",
  expired: "This emergency QR link has expired.",
  invalid: "This emergency QR link is not valid.",
};

const inputCls =
  "mt-1.5 w-full rounded-xl border border-border bg-card px-3 py-3 text-[14px] outline-none focus:border-teal";

function EmergencyQrPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const [state, setState] = useState("loading");
  const [patient, setPatient] = useState(null);
  const [responder, setResponder] = useState({ name: "", idNo: "", organisation: "" });
  const [reason, setReason] = useState(REASONS[0]);
  const [otherReason, setOtherReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    resolveEmergencyToken(token)
      .then((res) => {
        if (!active) return;
        setState(res.state);
        setPatient(res.patient);
      })
      .catch(() => active && setState("invalid"));
    return () => {
      active = false;
    };
  }, [token]);

  const open = async () => {
    if (!responder.name.trim() || !responder.idNo.trim() || !responder.organisation.trim()) {
      toast.error("Enter your name, ID number and organisation");
      return;
    }
    setBusy(true);
    try {
      const finalReason = reason === "Other" ? otherReason || "Other emergency" : reason;
      const { session } = await startEmergencySession({
        patientId: patient.id,
        responderName: responder.name,
        responderIdNo: responder.idNo,
        organisation: responder.organisation,
        reason: finalReason,
        method: "qr",
      });
      navigate({ to: "/emergency/session/$id", params: { id: session.id } });
    } catch {
      toast.error("Could not start the emergency session");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-[560px] px-5 py-8">
        <div className="flex items-center justify-between gap-2">
          <Logo size={32} />
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <span className="rounded-full bg-[#FBE7E5] px-2.5 py-1 text-[14px] font-bold uppercase tracking-wide text-critical">
              Emergency QR
            </span>
          </div>
        </div>

        {state === "loading" && <Loader label="Checking the emergency link…" />}

        {state !== "loading" && state !== "active" && (
          <div className="surface mt-8 p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBE7E5] text-critical">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h1 className="mt-4 text-[20px] font-semibold text-ink">Emergency link unavailable</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">
              {STATE_COPY[state] || STATE_COPY.invalid} Ask the patient or family for a new QR, or use
              the emergency access flow with the patient's Meditrail ID.
            </p>
            <Link
              to="/emergency"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-[14px] font-semibold text-white"
            >
              Open emergency access <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {state === "active" && patient && (
          <>
            <h1 className="mt-6 text-[25px] font-semibold tracking-[-0.01em] text-ink">
              Emergency access for {patient.name}
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">
              This secure QR was issued by the patient for emergency use. Confirm who you are and why
              you need access. The session lasts 30 minutes, is logged, and notifies the patient.
            </p>

            <div className="surface mt-5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold text-ink">{patient.name}</p>
                  <p className="text-[14px] text-ink-500">
                    {ageFromDob(patient.dob)} yrs · {patient.sex} · {patient.tesseraId}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[14px] uppercase tracking-[0.14em] text-ink-500">Blood</p>
                  <p className="text-[22px] font-bold leading-none text-critical">
                    {patient.bloodGroup || "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="surface mt-4 space-y-3 p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal" />
                <p className="text-[14px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                  Responder identity
                </p>
              </div>
              {[
                { key: "name", label: "Your name", placeholder: "Paramedic A. Sharma" },
                { key: "idNo", label: "Service ID number", placeholder: "EMT-2291" },
                { key: "organisation", label: "Organisation", placeholder: "Hyderabad Emergency Services" },
              ].map((f) => (
                <label key={f.key} className="block">
                  <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                    {f.label}
                  </span>
                  <input
                    value={responder[f.key]}
                    onChange={(e) => setResponder({ ...responder, [f.key]: e.target.value })}
                    placeholder={f.placeholder}
                    className={inputCls}
                  />
                </label>
              ))}

              <label className="block">
                <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                  Reason for access
                </span>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              {reason === "Other" && (
                <input
                  value={otherReason}
                  onChange={(e) => setOtherReason(e.target.value)}
                  placeholder="Describe the emergency"
                  className={inputCls}
                />
              )}

              <button
                onClick={open}
                disabled={busy}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-xl bg-critical px-4 py-3 text-[14px] font-semibold text-white transition disabled:opacity-60",
                )}
              >
                {busy ? "Opening…" : "Open emergency profile"} <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-ink-500">
              Only your emergency profile is shown: identity, blood group, allergies, current
              medicines, important conditions and emergency contacts. Your full medical history is
              never exposed through this link.
            </p>
          </>
        )}

      </div>
    </div>
  );
}