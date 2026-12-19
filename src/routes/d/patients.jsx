import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { KeyRound, Search, ShieldCheck, UserSearch } from "lucide-react";
import { toast } from "sonner";
import { useDoctor } from "@/lib/doctorContext";
import {
  createConsentFromOtp,
  getDoctorConsents,
  getDoctorPatients,
  requestConsent,
  searchPatients,
} from "@/lib/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/accessGuard";
import { verifyCode } from "@/lib/shareCode";
import { ageFromDob, fmtDateTime } from "@/lib/format";
import {
  EmptyState,
  Loader,
  PageHeader,
  Pill,
  SectionCard,
  StatusPill,
} from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/d/patients")({
  head: () => ({ meta: [{ title: "My patients — Meditrail" }] }),
  component: DoctorPatients,
});

function DoctorPatients() {
  const { doctor, hospital } = useDoctor();
  const [mine, setMine] = useState(null);
  const [results, setResults] = useState([]);
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [scope, setScope] = useState(CATEGORIES);
  const [otp, setOtp] = useState("");
  const [consents, setConsents] = useState([]);

  const load = async () => {
    const [m, c] = await Promise.all([getDoctorPatients(doctor.id), getDoctorConsents(doctor.id)]);
    setMine(m);
    setConsents(c);
  };

  useEffect(() => {
    if (doctor?.id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor?.id]);

  const search = async () => {
    const found = await searchPatients(query);
    setResults(found);
    if (!found.length) toast.error("No patient matched that Meditrail ID, phone or ABHA");
  };

  if (!mine) return <Loader label="Loading your patients…" />;

  const hasAccess = (id) =>
    mine.some((p) => p.id === id) &&
    consents.some(
      (c) =>
        c.patientId === id &&
        c.status === "active" &&
        (!c.expiresAt || new Date(c.expiresAt) > new Date()),
    );

  const sendRequest = async (patient) => {
    await requestConsent({
      patientId: patient.id,
      doctorId: doctor.id,
      hospitalId: doctor.hospitalId,
      scope,
      reason: reason || "Clinical review",
      doctorName: doctor.name,
    });
    await load();
    setTarget(null);
    setReason("");
    toast.success("Request sent. The patient will see it in their app.");
  };

  const applyOtp = async (patient) => {
    if (!verifyCode(otp.trim())) {
      toast.error("That code is not valid. The patient's screen shows the live code.");
      return;
    }
    await createConsentFromOtp({
      patientId: patient.id,
      doctorId: doctor.id,
      hospitalId: doctor.hospitalId,
      scope: CATEGORIES,
      hours: 24,
      doctorName: doctor.name,
    });
    await load();
    setTarget(null);
    setOtp("");
    toast.success("Consent created with patient OTP");
  };

  return (
    <div>
      <PageHeader
        title="My patients"
        subtitle="Access is only possible while the patient's consent is active. Expiry is checked continuously."
      />

      {doctor.status !== "verified" && (
        <div className="mb-5 rounded-2xl border border-[#F3CFCB] bg-[#FBE7E5] px-4 py-3 text-[12.5px] text-ink-700">
          <span className="font-semibold text-critical">Verification {doctor.status}.</span> You can
          send requests, but records stay locked until an admin approves your profile.
        </div>
      )}

      <SectionCard className="mb-4" title="Find a patient" subtitle="Search by Meditrail ID, phone or ABHA address">
        <div className="flex flex-wrap gap-2">
          <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
            <Search className="h-4 w-4 text-ink-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && search()}
              placeholder="MTR-4829-1175 or 98490 11234"
              className="w-full bg-transparent text-[13px] outline-none"
            />
          </div>
          <button onClick={search} className="rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white">
            Search
          </button>
        </div>

        {results.length > 0 && (
          <ul className="mt-3 space-y-2">
            {results.map((p) => (
              <li key={p.id} className="rounded-xl border border-border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">{p.name}</p>
                    <p className="text-[11.5px] text-ink-500">
                      {ageFromDob(p.dob)} yrs · {p.sex} · {p.tesseraId}
                    </p>
                  </div>
                  {hasAccess(p.id) ? (
                    <Link
                      to="/d/patient/$id"
                      params={{ id: p.id }}
                      className="rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white"
                    >
                      Open record
                    </Link>
                  ) : (
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setTarget({ patient: p, mode: "request" })}
                        className="rounded-lg border border-teal/40 px-3 py-1.5 text-[11.5px] font-semibold text-teal"
                      >
                        Request access
                      </button>
                      <button
                        onClick={() => setTarget({ patient: p, mode: "otp" })}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
                      >
                        <KeyRound className="h-3 w-3" /> OTP
                      </button>
                    </div>
                  )}
                </div>

                {target?.patient.id === p.id && (
                  <div className="mt-3 rounded-xl bg-muted p-3">
                    {target.mode === "request" ? (
                      <>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                          What do you need?
                        </p>
                        <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                          {CATEGORIES.map((cat) => (
                            <label key={cat} className="flex items-center gap-2 text-[12px] text-ink-700">
                              <input
                                type="checkbox"
                                checked={scope.includes(cat)}
                                onChange={(e) =>
                                  setScope(
                                    e.target.checked
                                      ? [...scope, cat]
                                      : scope.filter((s) => s !== cat),
                                  )
                                }
                                className="h-4 w-4 accent-[#10534F]"
                              />
                              {CATEGORY_LABELS[cat]}
                            </label>
                          ))}
                        </div>
                        <input
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Clinical reason (the patient sees this)"
                          className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-[12.5px] outline-none focus:border-teal"
                        />
                        <div className="mt-2 flex gap-2">
                          <button
                            onClick={() => sendRequest(p)}
                            className="rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white"
                          >
                            Send request
                          </button>
                          <button
                            onClick={() => setTarget(null)}
                            className="rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
                          >
                            Cancel
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                          Enter the 6-digit code from the patient's screen
                        </p>
                        <div className="mt-1.5 flex gap-2">
                          <input
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="••••••"
                            className="w-[140px] rounded-lg border border-border bg-card px-3 py-2 text-center text-[15px] tracking-[0.3em] num outline-none focus:border-teal"
                          />
                          <button
                            onClick={() => applyOtp(p)}
                            className="rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() => setTarget(null)}
                            className="rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-ink-700"
                          >
                            Cancel
                          </button>
                        </div>
                        <p className="mt-1.5 text-[11px] text-ink-500">
                          Demo: 123456 always works, or the live code the patient generated.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Patients with active consent" subtitle={`${mine.length} patients`}>
        {mine.length === 0 ? (
          <EmptyState
            icon={UserSearch}
            title="No patient has granted you access"
            body="Search a patient above and send a consent request."
          />
        ) : (
          <ul className="divide-y divide-border">
            {mine.map((p) => {
              const c = consents.find(
                (x) => x.patientId === p.id && x.status === "active",
              );
              const hours = c?.expiresAt
                ? Math.max(0, Math.round((new Date(c.expiresAt) - Date.now()) / 3600000))
                : null;
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">{p.name}</p>
                    <p className="text-[11.5px] text-ink-500">
                      {p.tesseraId} ·{" "}
                      {hours === null ? "until revoked" : `${hours} h remaining`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Pill tone="success">
                      <ShieldCheck className="h-3 w-3" /> consent active
                    </Pill>
                    <Link
                      to="/d/patient/$id"
                      params={{ id: p.id }}
                      className="rounded-lg bg-teal px-3 py-1.5 text-[11.5px] font-semibold text-white"
                    >
                      Open
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <SectionCard className="mt-4" title="My consent requests">
        <ul className="divide-y divide-border">
          {consents.slice(0, 8).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="text-[12.5px] font-medium text-ink">
                  {c.reason || "Clinical review"}
                </p>
                <p className="text-[11px] text-ink-500">
                  {fmtDateTime(c.createdAt)} · {c.method}
                </p>
              </div>
              <StatusPill status={c.status} />
            </li>
          ))}
          {consents.length === 0 && (
            <li className="py-4 text-[12.5px] text-ink-500">No requests yet.</li>
          )}
        </ul>
      </SectionCard>
      <span className={cn("hidden", hospital ? "" : "")} />
    </div>
  );
}