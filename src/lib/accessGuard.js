import { base44 } from "@/api/base44Client";
import { appendAudit } from "@/lib/audit";

export const CATEGORIES = [
  "encounters",
  "prescriptions",
  "labs",
  "imaging",
  "vaccinations",
  "vitals",
  "allergies-conditions",
  "medications",
];

export const CATEGORY_LABELS = {
  encounters: "Consultations & encounters",
  prescriptions: "Prescriptions",
  labs: "Laboratory reports",
  imaging: "Imaging",
  vaccinations: "Vaccinations",
  vitals: "Home vitals",
  "allergies-conditions": "Allergies & conditions",
  medications: "Medications",
};

export class AccessDenied extends Error {
  constructor(message, reason) {
    super(message);
    this.name = "AccessDenied";
    this.reason = reason;
  }
}

export const DENY_COPY = {
  "no-consent": "No active consent from this patient.",
  "doctor-pending": "Your verification is pending. You cannot open patient records yet.",
  "doctor-suspended": "Your account is suspended. Patient records are unavailable.",
  "not-your-record": "This record belongs to another patient.",
  role: "This role cannot open clinical records.",
  "no-actor": "You are not signed in.",
};

export function actorLabel(actor) {
  return actor?.label || "Unknown user";
}

/** Pure rule evaluation — no audit written here. */
export async function evaluateAccess(actor, patientId) {
  const patient = await base44.entities.Patient.get(patientId);
  if (!actor) return { allowed: false, categories: [], reason: "no-actor", patient };

  if (actor.role === "patient") {
    if (actor.patientId === patientId) {
      return { allowed: true, categories: CATEGORIES, reason: "self", patient };
    }
    if ((patient.guardianIds || []).includes(actor.patientId)) {
      return { allowed: true, categories: CATEGORIES, reason: "guardian", patient };
    }
    return { allowed: false, categories: [], reason: "not-your-record", patient };
  }

  if (actor.role === "doctor") {
    const doctor = await base44.entities.Doctor.get(actor.doctorId);
    if (doctor.status !== "verified") {
      return { allowed: false, categories: [], reason: `doctor-${doctor.status}`, patient, doctor };
    }
    const consents = await base44.entities.Consent.filter({
      patientId,
      doctorId: actor.doctorId,
      status: "active",
    });
    const live = consents.filter((c) => !c.expiresAt || new Date(c.expiresAt) > new Date());
    if (!live.length) return { allowed: false, categories: [], reason: "no-consent", patient, doctor };
    const set = new Set();
    const hospSet = new Set();
    let allHospitals = false;
    live.forEach((c) => {
      (c.scope || []).forEach((s) => set.add(s));
      const cHosps = Array.isArray(c.hospitalIds) && c.hospitalIds.length ? c.hospitalIds : null;
      if (!cHosps) allHospitals = true;
      else cHosps.forEach((hid) => hospSet.add(hid));
    });
    return {
      allowed: true,
      categories: Array.from(set),
      hospitalIds: allHospitals ? null : Array.from(hospSet),
      reason: "consent",
      patient,
      doctor,
      consent: live[0],
    };
  }

  return { allowed: false, categories: [], reason: "role", patient };
}

/** Evaluate, audit either way, and throw when denied. */
export async function assertAccess(actor, patientId, category) {
  const result = await evaluateAccess(actor, patientId);
  const ok = result.allowed && (!category || result.categories.includes(category));
  await appendAudit({
    actorRole: actor?.role || "unknown",
    actorId: actor?.patientId || actor?.doctorId || actor?.adminId || "",
    actorLabel: actorLabel(actor),
    action: ok ? "view-record" : "access-denied",
    patientId,
    resource: category || "clinical-summary",
    details: ok
      ? `Access via ${result.reason}`
      : `Denied: ${DENY_COPY[result.reason] || result.reason}`,
    outcome: ok ? "allowed" : "denied",
  });
  if (!ok) {
    throw new AccessDenied(
      DENY_COPY[result.reason] || "You do not have access to this record.",
      result.reason,
    );
  }
  return result;
}