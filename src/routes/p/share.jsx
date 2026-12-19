import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, KeyRound, Lock, QrCode, Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { usePatient } from "@/lib/patientContext";
import {
  createHospital,
  denyConsent,
  getConsents,
  getDoctors,
  getHospitals,
  grantConsent,
  revokeConsent,
} from "@/lib/api";
import { useT } from "@/lib/i18n";
import HospitalMultiSelect from "@/components/common/HospitalMultiSelect";
import { HospitalFormModal } from "@/components/common/EditHistoryControls";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/accessGuard";
import { issueCode, currentCode } from "@/lib/shareCode";
import { fmtDateTime } from "@/lib/format";
import {
  EmptyState,
  HospitalChip,
  Loader,
  PageHeader,
  Pill,
  SectionCard,
  StatusPill,
} from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/share")({
  head: () => ({ meta: [{ title: "Share my records — Meditrail" }] }),
  component: SharePage,
});

const DURATIONS = [
  { label: "24 hours", hours: 24 },
  { label: "7 days", hours: 168 },
  { label: "30 days", hours: 720 },
  { label: "Until I revoke", hours: 0 },
];

function SharePage() {
  const { patient } = usePatient();
  const t = useT();
  const [consents, setConsents] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [addHospitalOpen, setAddHospitalOpen] = useState(false);
  const [drafts, setDrafts] = useState({});
  const [code, setCode] = useState(null);
  const [now, setNow] = useState(Date.now());

  const load = () => getConsents(patient.id).then(setConsents);

  useEffect(() => {
    if (!patient?.id) return;
    load();
    Promise.all([getDoctors(), getHospitals()]).then(([d, h]) => {
      setDoctors(d);
      setHospitals(h);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const doctorName = (id) => doctors.find((d) => d.id === id)?.name || "Doctor";

  const pending = (consents || []).filter((c) => c.status === "requested");
  const active = (consents || []).filter(
    (c) => c.status === "active" && (!c.expiresAt || new Date(c.expiresAt).getTime() > now),
  );
  const past = (consents || []).filter(
    (c) => !pending.includes(c) && !active.includes(c),
  );

  const draftFor = (consent) =>
    drafts[consent.id] || {
      scope: consent.scope || CATEGORIES,
      hospitalIds: Array.isArray(consent.hospitalIds) ? consent.hospitalIds : [],
      hours: 168,
    };

  const setDraft = (id, patch) =>
    setDrafts((d) => ({
      ...d,
      [id]: { ...draftFor({ id, scope: CATEGORIES, hospitalIds: [], hours: 168 }), ...patch },
    }));

  const liveCode = useMemo(() => code || currentCode(), [code, now]);

  if (!consents) return <Loader label="Loading consents…" />;

  return (
    <div>
      <PageHeader
        title="Who can see my records"
        subtitle="Nothing is shared without your permission. You choose the scope, the duration, and can revoke at any time."
      />

      {pending.length > 0 && (
        <div className="mb-5 space-y-3">
          {pending.map((consent) => {
            const draft = draftFor(consent);
            return (
              <section key={consent.id} className="rounded-2xl border border-orange/50 bg-orange-100 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-ink">{doctorName(consent.doctorId)}</p>
                    <p className="mt-0.5 text-[14px] text-ink-700">
                      {hospitals.find((h) => h.id === consent.hospitalId)?.name} · {fmtDateTime(consent.createdAt)}
                    </p>
                  </div>
                  <Pill tone="orange">Requested</Pill>
                </div>
                {consent.reason && (
                  <p className="mt-2 rounded-lg bg-card/70 px-3 py-2 text-[14px] text-ink-700">
                    “{consent.reason}”
                  </p>
                )}

                <p className="mt-3 text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                  What they can see
                </p>
                <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                  {CATEGORIES.map((cat) => (
                    <label key={cat} className="flex items-center gap-2 text-[14px] text-ink-700">
                      <input
                        type="checkbox"
                        checked={draft.scope.includes(cat)}
                        onChange={(e) =>
                          setDraft(consent.id, {
                            scope: e.target.checked
                              ? [...draft.scope, cat]
                              : draft.scope.filter((s) => s !== cat),
                          })
                        }
                        className="h-4 w-4 accent-[#10534F]"
                      />
                      {CATEGORY_LABELS[cat]}
                    </label>
                  ))}
                </div>

                <div className="mt-3">
                  <HospitalMultiSelect
                    hospitals={hospitals}
                    label={t("share_hospitals_scope")}
                    placeholder={t("share_all_hospitals")}
                    selectedIds={draft.hospitalIds || []}
                    onChange={(ids) => setDraft(consent.id, { hospitalIds: ids })}
                    onAddHospital={() => setAddHospitalOpen(true)}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-semibold uppercase tracking-wide text-ink-500">
                    For
                  </span>
                  {DURATIONS.map((d) => (
                    <button
                      key={d.label}
                      onClick={() => setDraft(consent.id, { hours: d.hours })}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[14px] font-semibold",
                        draft.hours === d.hours
                          ? "border-teal bg-teal text-white"
                          : "border-ink/20 bg-card text-ink-700",
                      )}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    onClick={async () => {
                      await grantConsent({
                        consent,
                        scope: draft.scope,
                        hospitalIds: draft.hospitalIds,
                        hours: draft.hours,
                      });
                      await load();
                      toast.success("Access granted");
                    }}
                    className="rounded-xl bg-teal px-4 py-2 text-[14px] font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    onClick={async () => {
                      await denyConsent(consent);
                      await load();
                      toast.success("Request denied");
                    }}
                    className="rounded-xl border border-ink/20 bg-card px-4 py-2 text-[14px] font-semibold text-ink-700"
                  >
                    Deny
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <SectionCard title="Active access" subtitle="Live consents you can withdraw instantly">
          {active.length === 0 ? (
            <EmptyState icon={Lock} title="Nobody has access" body="When you approve a request it appears here." />
          ) : (
            <ul className="space-y-3">
              {active.map((c) => {
                const hoursLeft = c.expiresAt
                  ? Math.max(0, Math.round((new Date(c.expiresAt).getTime() - now) / 3600000))
                  : null;
                return (
                  <li key={c.id} className="rounded-xl border border-border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-semibold text-ink">{doctorName(c.doctorId)}</p>
                        <p className="mt-0.5 text-[14px] text-ink-500">
                          {hospitals.find((h) => h.id === c.hospitalId)?.name}
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          await revokeConsent(c);
                          await load();
                          toast.success("Access revoked immediately");
                        }}
                        className="rounded-lg border border-critical/40 px-2.5 py-1.5 text-[14px] font-semibold text-critical"
                      >
                        Revoke
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {(c.scope || []).map((s) => (
                        <Pill key={s} tone="aqua">
                          {CATEGORY_LABELS[s] || s}
                        </Pill>
                      ))}
                    </div>
                    <p className="mt-2 flex items-center gap-1 text-[14px] text-ink-500">
                      <Clock className="h-3 w-3" />
                      {c.expiresAt
                        ? `${hoursLeft} h left · expires ${fmtDateTime(c.expiresAt)}`
                        : "Until you revoke"}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Share at the desk"
            subtitle="Show this code to the doctor. It is valid for 5 minutes."
          >
            {liveCode ? (
              <div className="text-center">
                <p className="text-[36px] font-semibold tracking-[0.24em] num text-teal">{liveCode.code}</p>
                <p className="mt-1 text-[14px] text-ink-500">
                  Expires {new Date(liveCode.expiresAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
                <div className="mt-3 flex items-center justify-center gap-2 text-[14px] text-ink-500">
                  <QrCode className="h-3.5 w-3.5" /> This code is for the front desk. For emergency
                  responders, use your Emergency QR.
                </div>
              </div>
            ) : (
              <div className="text-center">
                <button
                  onClick={() => setCode(issueCode())}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-[14px] font-semibold text-white"
                >
                  <KeyRound className="h-4 w-4" /> Show a 6-digit code
                </button>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-500">
                  The doctor enters this code to create a consent you can see here.
                </p>
              </div>
            )}
          </SectionCard>

          <SectionCard title="How consent works">
            <ul className="space-y-2 text-[14px] leading-relaxed text-ink-500">
              <li className="flex gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                Every access is written to a tamper-evident log you can read.
              </li>
              <li className="flex gap-2">
                <Share2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                Consent is scoped: a doctor may see labs but not your prescriptions.
              </li>
              <li className="flex gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                Expiry is checked continuously. A doctor's open view locks the moment it lapses.
              </li>
            </ul>
          </SectionCard>
        </div>
      </div>

      {past.length > 0 && (
        <SectionCard className="mt-4" title="Past consents">
          <ul className="divide-y divide-border">
            {past.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-[14px] font-medium text-ink">{doctorName(c.doctorId)}</p>
                  <p className="text-[14px] text-ink-500">
                    {fmtDateTime(c.createdAt)} · {c.method}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <HospitalChip hospitals={hospitals} hospitalId={c.hospitalId} />
                  <StatusPill status={c.status} />
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
      <HospitalFormModal
        open={addHospitalOpen}
        onClose={() => setAddHospitalOpen(false)}
        onSave={async (payload) => {
          const created = await createHospital(payload);
          setHospitals((prev) => [...prev, created]);
          toast.success(t("hospital_added"));
        }}
      />
    </div>
  );
}