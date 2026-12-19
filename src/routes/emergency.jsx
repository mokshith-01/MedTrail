import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, KeyRound, Lock, Siren } from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/brand/Logo";
import { findPatient, startEmergencySession } from "@/lib/api";
import { verifyCode } from "@/lib/shareCode";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/emergency")({
  head: () => ({ meta: [{ title: "Emergency access — Meditrail" }] }),
  component: EmergencyPage,
});

const REASONS = ["Unconscious / unresponsive", "Cardiac arrest", "Major trauma", "Other"];

function EmergencyPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [responder, setResponder] = useState({ name: "", idNo: "", organisation: "" });
  const [identifier, setIdentifier] = useState("");
  const [patient, setPatient] = useState(null);
  const [method, setMethod] = useState("otp");
  const [code, setCode] = useState("");
  const [reason, setReason] = useState(REASONS[0]);
  const [otherReason, setOtherReason] = useState("");
  const [legal, setLegal] = useState(false);
  const [busy, setBusy] = useState(false);

  const findPatientStep = async () => {
    if (!responder.name.trim() || !responder.idNo.trim() || !responder.organisation.trim()) {
      toast.error("Enter your name, ID number and organisation");
      return;
    }
    const found = await findPatient(identifier);
    if (!found) {
      toast.error("No patient matched that Meditrail ID or phone number");
      return;
    }
    setPatient(found);
    setStep(3);
  };

  const start = async () => {
    if (method === "otp" && !verifyCode(code.trim())) {
      toast.error("That code is not valid. Ask the family for the code in the patient's app.");
      return;
    }
    if (method === "break-glass" && !legal) {
      toast.error("Tick the legal responsibility box to continue");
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
        method,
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
        <button
          onClick={() => (step === 1 ? navigate({ to: "/" }) : setStep(step - 1))}
          className="mb-6 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>

        <div className="flex items-center gap-2">
          <Logo size={32} />
          <span className="rounded-full bg-[#FBE7E5] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-critical">
            Emergency
          </span>
        </div>

        <h1 className="mt-6 text-[25px] font-semibold tracking-[-0.01em] text-ink">
          {step === 1 ? "Who is responding?" : step === 2 ? "Which patient?" : "How are you verifying?"}
        </h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
          {step === 1
            ? "Your details are recorded with the access. No login is needed."
            : step === 2
              ? "Enter the Meditrail ID from the patient's card or phone, or their registered phone number."
              : "Prefer the family's code. Break-glass is for when nobody can confirm."}
        </p>

        <div className="mt-6 space-y-3">
          {step === 1 && (
            <>
              {[
                { key: "name", label: "Your name", placeholder: "Paramedic A. Sharma" },
                { key: "idNo", label: "Service ID number", placeholder: "EMT-2291" },
                { key: "organisation", label: "Organisation", placeholder: "Hyderabad Emergency Services" },
              ].map((f) => (
                <label key={f.key} className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    {f.label}
                  </span>
                  <input
                    value={responder[f.key]}
                    onChange={(e) => setResponder({ ...responder, [f.key]: e.target.value })}
                    placeholder={f.placeholder}
                    className="mt-1.5 w-full rounded-xl border border-border bg-card px-3 py-3 text-[13.5px] outline-none focus:border-teal"
                  />
                </label>
              ))}
              <button
                onClick={() => setStep(2)}
                className="w-full rounded-xl bg-teal px-4 py-3 text-[13.5px] font-semibold text-white"
              >
                Continue
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <input
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="MTR-4829-1175 or 98490 11234"
                className="w-full rounded-xl border border-border bg-card px-3 py-3 text-[13.5px] outline-none focus:border-teal"
              />
              <p className="text-[11.5px] text-ink-500">
                Demo IDs: MTR-4829-1175 (Ravi Kumar), MTR-3307-4412 (Sita Devi).
              </p>
              <p className="rounded-xl bg-aqua-100 px-3.5 py-2.5 text-[12px] leading-relaxed text-teal-900">
                Have the patient's emergency QR? Scan it or open its link to start emergency access
                directly.
              </p>
              <button
                onClick={findPatientStep}
                className="w-full rounded-xl bg-teal px-4 py-3 text-[13.5px] font-semibold text-white"
              >
                Find patient
              </button>
            </>
          )}

          {step === 3 && patient && (
            <>
              <div className="surface p-4">
                <p className="text-[15px] font-semibold text-ink">{patient.name}</p>
                <p className="text-[12px] text-ink-500">
                  {patient.tesseraId} · {patient.bloodGroup || "blood group not recorded"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setMethod("otp")}
                  className={cn(
                    "rounded-xl border p-3 text-left",
                    method === "otp" ? "border-teal bg-teal-50" : "border-border bg-card",
                  )}
                >
                  <KeyRound className="h-4 w-4 text-teal" />
                  <p className="mt-1.5 text-[12.5px] font-semibold text-ink">Patient or family OTP</p>
                  <p className="text-[11px] text-ink-500">Preferred</p>
                </button>
                <button
                  onClick={() => setMethod("break-glass")}
                  className={cn(
                    "rounded-xl border p-3 text-left",
                    method === "break-glass" ? "border-critical bg-[#FBE7E5]" : "border-border bg-card",
                  )}
                >
                  <Lock className="h-4 w-4 text-critical" />
                  <p className="mt-1.5 text-[12.5px] font-semibold text-ink">Break-glass</p>
                  <p className="text-[11px] text-ink-500">Patient unreachable</p>
                </button>
              </div>

              {method === "otp" ? (
                <div>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6-digit code from the family"
                    className="w-full rounded-xl border border-border bg-card px-3 py-3 text-center text-[17px] tracking-[0.3em] num outline-none focus:border-teal"
                  />
                  <p className="mt-1.5 text-[11px] text-ink-500">
                    Demo: 123456 always works, or the live code the patient generated.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-critical/40 bg-[#FBE7E5] p-3">
                  <p className="flex items-center gap-1.5 text-[12px] font-bold text-critical">
                    <AlertTriangle className="h-3.5 w-3.5" /> Break-glass access is logged and notified
                  </p>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-[12.5px] outline-none"
                  >
                    {REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {reason === "Other" && (
                    <input
                      value={otherReason}
                      onChange={(e) => setOtherReason(e.target.value)}
                      placeholder="Describe the emergency"
                      className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-[12.5px] outline-none focus:border-critical"
                    />
                  )}
                  <label className="mt-2 flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-700">
                    <input
                      type="checkbox"
                      checked={legal}
                      onChange={(e) => setLegal(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#C2362B]"
                    />
                    I confirm this is a genuine emergency and accept legal responsibility for this
                    access, which is time-limited to 30 minutes.
                  </label>
                </div>
              )}

              <button
                onClick={start}
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-critical px-4 py-3 text-[13.5px] font-semibold text-white disabled:opacity-60"
              >
                <Siren className="h-4 w-4" /> {busy ? "Opening…" : "Open emergency profile"}
              </button>
            </>
          )}
        </div>

        <p className="mt-8 text-center text-[11px] text-ink-500">
          Prototype with fictional data. Not for clinical use.
        </p>
      </div>
    </div>
  );
}