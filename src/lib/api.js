import { base44 } from "@/api/base44Client";
import { seedDemoData } from "@/lib/seed";
import { AccessDenied, assertAccess, evaluateAccess } from "@/lib/accessGuard";
import { appendAudit } from "@/lib/audit";

const rows = (r) => (Array.isArray(r) ? r : r?.items || []);
const nowIso = () => new Date().toISOString();

const ALL_ENTITIES = [
  "AuditEntry",
  "Notification",
  "Ticket",
  "EmergencyAccess",
  "EmergencyToken",
  "Consent",
  "Appointment",
  "Vaccination",
  "Prescription",
  "Medication",
  "Vital",
  "LabReport",
  "Encounter",
  "Patient",
  "Doctor",
  "Hospital",
];

let seedPromise = null;

export async function ensureSeeded() {
  const count = await base44.entities.Hospital.count({});
  if (count > 0) return false;
  if (!seedPromise) {
    seedPromise = seedDemoData().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
  return true;
}

export async function resetDemoData() {
  for (const name of ALL_ENTITIES) {
    try {
      await base44.entities[name].deleteMany({});
    } catch {
      /* entity may be empty or restricted */
    }
  }
  await seedDemoData();
  return true;
}

/* ----------------------------- reference data ----------------------------- */

export async function getHospitals() {
  return rows(await base44.entities.Hospital.list({ sort: "created_date", limit: 20 }));
}

export async function getDoctors() {
  return rows(await base44.entities.Doctor.list({ sort: "created_date", limit: 50 }));
}

export async function getPatients() {
  return rows(await base44.entities.Patient.list({ sort: "created_date", limit: 50 }));
}

export async function getPatient(id) {
  return base44.entities.Patient.get(id);
}

export async function getDoctor(id) {
  return base44.entities.Doctor.get(id);
}

/* ------------------------------ access + data ----------------------------- */

export async function getClinicalData(actor, patientId) {
  const access = await assertAccess(actor, patientId, null);
  const want = (c) => access.categories.includes(c);

  const [hospitals, doctors, encounters, prescriptions, labs, vitals, medications, vaccinations, appointments, consents] =
    await Promise.all([
      getHospitals(),
      getDoctors(),
      want("encounters")
        ? rows(await base44.entities.Encounter.filter({ patientId }, { sort: "-date", limit: 100 }))
        : [],
      want("prescriptions")
        ? rows(await base44.entities.Prescription.filter({ patientId }, { sort: "-issuedAt", limit: 100 }))
        : [],
      want("labs") || want("imaging")
        ? rows(await base44.entities.LabReport.filter({ patientId }, { sort: "-date", limit: 100 }))
        : [],
      want("vitals")
        ? rows(await base44.entities.Vital.filter({ patientId }, { sort: "-ts", limit: 300 }))
        : [],
      want("medications")
        ? rows(await base44.entities.Medication.filter({ patientId }, { sort: "-created_date", limit: 100 }))
        : [],
      want("vaccinations")
        ? rows(await base44.entities.Vaccination.filter({ patientId }, { sort: "dueDate", limit: 100 }))
        : [],
      rows(await base44.entities.Appointment.filter({ patientId }, { sort: "-start", limit: 100 })),
      rows(await base44.entities.Consent.filter({ patientId }, { sort: "-createdAt", limit: 50 })),
    ]);

  const labsFiltered = access.categories.includes("imaging")
    ? labs
    : labs.filter((l) => l.category !== "imaging");

  return {
    access,
    patient: access.patient,
    hospitals,
    doctors,
    encounters,
    prescriptions,
    labs: access.categories.includes("labs") ? labsFiltered : labsFiltered.filter((l) => l.category === "imaging"),
    vitals,
    medications,
    vaccinations,
    appointments,
    consents,
  };
}

export async function getTimeline(actor, patientId) {
  const data = await getClinicalData(actor, patientId);
  const items = [];
  const docName = (id) => data.doctors.find((d) => d.id === id)?.name || "Clinician";
  data.encounters.forEach((e) =>
    items.push({
      id: `enc-${e.id}`,
      kind: "encounter",
      date: e.date,
      title: e.chiefComplaint || "Consultation",
      hospitalId: e.hospitalId,
      doctorName: docName(e.doctorId),
      summary: (e.notes?.diagnosis || []).join(", ") || e.notes?.symptoms || "",
      raw: e,
    }),
  );
  data.labs.forEach((l) =>
    items.push({
      id: `lab-${l.id}`,
      kind: l.category === "imaging" ? "imaging" : l.category === "cardiac" ? "cardiac" : "lab",
      date: l.date,
      title: l.title,
      hospitalId: l.hospitalId,
      summary:
        l.findingsText ||
        (l.tests || [])
          .slice(0, 3)
          .map((t) => `${t.name} ${t.value}${t.unit ? ` ${t.unit}` : ""}`)
          .join(" · "),
      verified: l.verified,
      raw: l,
    }),
  );
  data.prescriptions.forEach((p) =>
    items.push({
      id: `rx-${p.id}`,
      kind: "prescription",
      date: p.issuedAt,
      title: `Prescription ${p.number || ""}`.trim(),
      hospitalId: p.hospitalId,
      doctorName: docName(p.doctorId),
      summary: (p.items || []).map((i) => i.drug).join(", "),
      raw: p,
    }),
  );
  data.vaccinations.forEach((v) =>
    items.push({
      id: `vac-${v.id}`,
      kind: "vaccination",
      date: v.givenDate || v.dueDate,
      title: `${v.vaccine} · dose ${v.doseNo}`,
      hospitalId: v.hospitalId,
      summary: v.givenDate ? "Given" : "Due",
      raw: v,
    }),
  );
  return items.sort((a, b) => new Date(b.date) - new Date(a.date));
}

/* -------------------------------- consents -------------------------------- */

export async function getConsents(patientId) {
  return rows(await base44.entities.Consent.filter({ patientId }, { sort: "-createdAt", limit: 50 }));
}

export async function getDoctorConsents(doctorId) {
  return rows(await base44.entities.Consent.filter({ doctorId }, { sort: "-createdAt", limit: 50 }));
}

export async function requestConsent({ patientId, doctorId, hospitalId, scope, reason, doctorName }) {
  const consent = await base44.entities.Consent.create({
    patientId,
    doctorId,
    hospitalId,
    scope,
    reason,
    status: "requested",
    createdAt: nowIso(),
    method: "request",
    requestedBy: doctorName,
  });
  await notify({
    userId: patientId,
    role: "patient",
    type: "consent",
    title: `${doctorName || "A doctor"} requested access`,
    body: reason || "Review the request in Share my records.",
    link: "/p/share",
  });
  await appendAudit({
    actorRole: "doctor",
    actorId: doctorId,
    actorLabel: doctorName || "Doctor",
    action: "consent-requested",
    patientId,
    resource: (scope || []).join(", "),
    details: reason || "",
    outcome: "info",
  });
  return consent;
}

export async function grantConsent({ consent, scope, hours, method = "request" }) {
  const expiresAt = hours ? new Date(Date.now() + hours * 3600 * 1000).toISOString() : null;
  const updated = await base44.entities.Consent.update(consent.id, {
    status: "active",
    scope,
    expiresAt,
    method,
    createdAt: consent.createdAt || nowIso(),
  });
  await notify({
    userId: consent.doctorId,
    role: "doctor",
    type: "consent",
    title: "Consent granted",
    body: `Patient approved access for ${hours ? `${hours} hours` : "until revoked"}.`,
    link: "/d/patients",
  });
  await appendAudit({
    actorRole: "patient",
    actorId: consent.patientId,
    actorLabel: "Patient",
    action: "consent-granted",
    patientId: consent.patientId,
    resource: (scope || []).join(", "),
    details: `Expires: ${expiresAt ? new Date(expiresAt).toLocaleString("en-IN") : "until revoked"}`,
    outcome: "info",
  });
  return updated;
}

export async function createConsentFromOtp({ patientId, doctorId, hospitalId, scope, hours, doctorName }) {
  const consent = await base44.entities.Consent.create({
    patientId,
    doctorId,
    hospitalId,
    scope,
    status: "active",
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + (hours || 24) * 3600 * 1000).toISOString(),
    method: "otp",
    reason: `Verified with patient OTP at ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`,
    requestedBy: doctorName,
  });
  await appendAudit({
    actorRole: "doctor",
    actorId: doctorId,
    actorLabel: doctorName || "Doctor",
    action: "consent-otp",
    patientId,
    resource: (scope || []).join(", "),
    details: "Consent created after patient OTP verification",
    outcome: "allowed",
  });
  return consent;
}

export async function denyConsent(consent) {
  const updated = await base44.entities.Consent.update(consent.id, { status: "denied" });
  await notify({
    userId: consent.doctorId,
    role: "doctor",
    type: "consent",
    title: "Consent denied",
    body: "The patient declined this request.",
    link: "/d/patients",
  });
  await appendAudit({
    actorRole: "patient",
    actorId: consent.patientId,
    actorLabel: "Patient",
    action: "consent-denied",
    patientId: consent.patientId,
    resource: "",
    details: "Request denied by patient",
    outcome: "denied",
  });
  return updated;
}

export async function revokeConsent(consent) {
  const updated = await base44.entities.Consent.update(consent.id, {
    status: "revoked",
    expiresAt: nowIso(),
  });
  await notify({
    userId: consent.doctorId,
    role: "doctor",
    type: "consent",
    title: "Consent revoked",
    body: "Access to this patient's records has ended.",
    link: "/d/patients",
  });
  await appendAudit({
    actorRole: "patient",
    actorId: consent.patientId,
    actorLabel: "Patient",
    action: "consent-revoked",
    patientId: consent.patientId,
    resource: "",
    details: "Patient revoked access",
    outcome: "info",
  });
  return updated;
}

export async function expireConsents() {
  const active = rows(await base44.entities.Consent.filter({ status: "active" }, { limit: 200 }));
  const expired = active.filter((c) => c.expiresAt && new Date(c.expiresAt) < new Date());
  if (!expired.length) return 0;
  await base44.entities.Consent.bulkUpdate(
    expired.map((c) => ({ id: c.id, status: "expired" })),
  );
  return expired.length;
}

/* ----------------------------- notifications ----------------------------- */

export async function notify({ userId, role, type, title, body, link }) {
  return base44.entities.Notification.create({
    userId,
    role,
    type,
    title,
    body,
    link,
    createdAt: nowIso(),
  });
}

export async function getNotifications(userId) {
  return rows(
    await base44.entities.Notification.filter({ userId }, { sort: "-createdAt", limit: 60 }),
  );
}

export async function markNotificationRead(id) {
  return base44.entities.Notification.update(id, { readAt: nowIso() });
}

export async function markAllNotificationsRead(userId) {
  const unread = rows(
    await base44.entities.Notification.filter({ userId }, { sort: "-createdAt", limit: 100 }),
  ).filter((n) => !n.readAt);
  if (!unread.length) return 0;
  await base44.entities.Notification.bulkUpdate(unread.map((n) => ({ id: n.id, readAt: nowIso() })));
  return unread.length;
}

/* ------------------------------- vitals ---------------------------------- */

export async function getVitals(patientId, limit = 300) {
  return rows(await base44.entities.Vital.filter({ patientId }, { sort: "-ts", limit }));
}

export async function addVital(data) {
  const vital = await base44.entities.Vital.create({ ...data, ts: data.ts || nowIso() });
  await appendAudit({
    actorRole: "patient",
    actorId: data.patientId,
    actorLabel: "Patient",
    action: "vital-recorded",
    patientId: data.patientId,
    resource: data.type,
    details: `${data.type} reading added`,
    outcome: "info",
  });
  return vital;
}

export async function deleteVital(id) {
  return base44.entities.Vital.delete(id);
}

/* ------------------------------ medications ------------------------------ */

export async function getMedications(patientId) {
  return rows(
    await base44.entities.Medication.filter({ patientId }, { sort: "-created_date", limit: 100 }),
  );
}

export async function addMedication(data) {
  return base44.entities.Medication.create({
    status: "active",
    startDate: nowIso(),
    log: [],
    times: [],
    ...data,
  });
}

export async function updateMedication(id, patch) {
  return base44.entities.Medication.update(id, patch);
}

export async function logDose(medication, entry) {
  const log = [...(medication.log || []), entry];
  return base44.entities.Medication.update(medication.id, { log });
}

/* ------------------------------ appointments ----------------------------- */

export async function getAppointmentsForPatient(patientId) {
  return rows(
    await base44.entities.Appointment.filter({ patientId }, { sort: "-start", limit: 100 }),
  );
}

export async function getAppointmentsForDoctor(doctorId) {
  return rows(
    await base44.entities.Appointment.filter({ doctorId }, { sort: "start", limit: 200 }),
  );
}

export async function bookAppointment({ patientId, doctorId, hospitalId, start, end, reason, notify: shouldNotify = true }) {
  const appt = await base44.entities.Appointment.create({
    patientId,
    doctorId,
    hospitalId,
    start,
    end,
    reason,
    status: "booked",
  });
  if (shouldNotify) {
    await notify({
      userId: doctorId,
      role: "doctor",
      type: "appointment",
      title: "New appointment booked",
      body: `${new Date(start).toLocaleString("en-IN")} · ${reason || "Consultation"}`,
      link: "/d/appointments",
    });
  }
  await appendAudit({
    actorRole: "patient",
    actorId: patientId,
    actorLabel: "Patient",
    action: "appointment-booked",
    patientId,
    resource: "appointment",
    details: `${new Date(start).toLocaleString("en-IN")}`,
    outcome: "info",
  });
  return appt;
}

export async function rescheduleAppointment(appointment, start, end) {
  const updated = await base44.entities.Appointment.update(appointment.id, {
    start,
    end,
    rescheduledFrom: appointment.start,
    status: "booked",
  });
  await notify({
    userId: appointment.doctorId,
    role: "doctor",
    type: "appointment",
    title: "Appointment rescheduled",
    body: `Moved to ${new Date(start).toLocaleString("en-IN")}`,
    link: "/d/appointments",
  });
  return updated;
}

export async function cancelAppointment(appointment, reason) {
  const updated = await base44.entities.Appointment.update(appointment.id, {
    status: "cancelled",
    cancelReason: reason,
  });
  await notify({
    userId: appointment.doctorId,
    role: "doctor",
    type: "appointment",
    title: "Appointment cancelled",
    body: reason || "Cancelled by the patient.",
    link: "/d/appointments",
  });
  return updated;
}

export async function getBookedSlots(doctorId, dayIso) {
  const day = new Date(dayIso);
  const startOfDay = new Date(day);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(day);
  endOfDay.setHours(23, 59, 59, 999);
  const all = rows(await base44.entities.Appointment.filter({ doctorId }, { limit: 200 }));
  return all
    .filter(
      (a) =>
        a.status !== "cancelled" &&
        new Date(a.start) >= startOfDay &&
        new Date(a.start) <= endOfDay,
    )
    .map((a) => new Date(a.start).toISOString());
}

/* --------------------------------- labs ---------------------------------- */

export async function getLabReports(patientId) {
  return rows(
    await base44.entities.LabReport.filter({ patientId }, { sort: "-date", limit: 100 }),
  );
}

export async function createLabReport(data) {
  const report = await base44.entities.LabReport.create(data);
  await notify({
    userId: data.patientId,
    role: "patient",
    type: "report",
    title: "Report added to your timeline",
    body: `${data.title} · ${new Date(data.date).toLocaleDateString("en-IN")}`,
    link: "/p/timeline",
  });
  await appendAudit({
    actorRole: "patient",
    actorId: data.patientId,
    actorLabel: "Patient",
    action: "record-uploaded",
    patientId: data.patientId,
    resource: "lab report",
    details: `${data.title} (unverified)`,
    outcome: "info",
  });
  return report;
}

export async function markReportReviewed(report, doctorName) {
  return base44.entities.LabReport.update(report.id, {
    verified: true,
    reviewedBy: doctorName,
  });
}

/* ----------------------------- vaccinations ------------------------------ */

export async function getVaccinations(patientId) {
  return rows(
    await base44.entities.Vaccination.filter({ patientId }, { sort: "dueDate", limit: 100 }),
  );
}

export async function recordVaccination(id, patch) {
  return base44.entities.Vaccination.update(id, patch);
}

/* ---------------------------- prescriptions ------------------------------ */

export async function getPrescriptions(patientId) {
  return rows(
    await base44.entities.Prescription.filter({ patientId }, { sort: "-issuedAt", limit: 100 }),
  );
}

export async function getDoctorPrescriptions(doctorId) {
  return rows(
    await base44.entities.Prescription.filter({ doctorId }, { sort: "-issuedAt", limit: 100 }),
  );
}

export async function issuePrescription({ patientId, doctorId, hospitalId, encounterId, items, notes, doctorName, hospitalName }) {
  const count = await base44.entities.Prescription.count({});
  const number = `RX-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
  const prescription = await base44.entities.Prescription.create({
    number,
    patientId,
    doctorId,
    hospitalId,
    encounterId,
    issuedAt: nowIso(),
    items,
    notes,
  });
  await base44.entities.Medication.bulkCreate(
    items.map((item) => ({
      patientId,
      name: item.drug.split(" ").slice(0, -1).join(" ") || item.drug,
      dose: item.dose,
      timesPerDay: { OD: 1, BD: 2, TDS: 3, QID: 4, HS: 1, SOS: 0 }[item.frequency] ?? 1,
      times: { OD: ["09:00"], BD: ["08:00", "20:00"], TDS: ["08:00", "14:00", "20:00"], QID: ["06:00", "12:00", "18:00", "22:00"], HS: ["22:00"], SOS: [] }[item.frequency] || ["09:00"],
      startDate: nowIso(),
      endDate: new Date(Date.now() + (item.durationDays || 7) * 864e5).toISOString(),
      instructions: item.instructions,
      prescribedBy: doctorName,
      hospitalName,
      prescriptionId: prescription.id,
      status: "active",
      log: [],
    })),
  );
  await notify({
    userId: patientId,
    role: "patient",
    type: "prescription",
    title: `New prescription from ${doctorName}`,
    body: items.map((i) => i.drug).join(", "),
    link: "/p/prescriptions",
  });
  await appendAudit({
    actorRole: "doctor",
    actorId: doctorId,
    actorLabel: doctorName || "Doctor",
    action: "prescription-issued",
    patientId,
    resource: number,
    details: items.map((i) => i.drug).join(", "),
    outcome: "info",
  });
  return prescription;
}

/* ------------------------------ encounters ------------------------------- */

export async function saveEncounter(data, actorLabel) {
  const record = await base44.entities.Encounter.create(data);
  await appendAudit({
    actorRole: "doctor",
    actorId: data.doctorId,
    actorLabel: actorLabel || "Doctor",
    action: data.status === "final" ? "consultation-finalised" : "consultation-draft",
    patientId: data.patientId,
    resource: "encounter",
    details: data.chiefComplaint || "",
    outcome: "info",
  });
  return record;
}

/* ---------------------------------- ER ----------------------------------- */

export async function startEmergencySession({ patientId, responderName, responderIdNo, organisation, reason, method }) {
  const startedAt = new Date();
  const endsAt = new Date(startedAt.getTime() + 30 * 60 * 1000);
  const session = await base44.entities.EmergencyAccess.create({
    patientId,
    responderName,
    responderIdNo,
    organisation,
    reason,
    method,
    startedAt: startedAt.toISOString(),
    endsAt: endsAt.toISOString(),
  });
  await appendAudit({
    actorRole: "emergency",
    actorId: session.id,
    actorLabel: `${responderName} · ${organisation}`,
    action:
      method === "break-glass"
        ? "emergency-break-glass"
        : method === "qr"
          ? "emergency-qr-access"
          : "emergency-otp-access",
    patientId,
    resource: "emergency profile",
    details: reason || "Emergency access",
    outcome: "allowed",
  });
  const patient = await base44.entities.Patient.get(patientId);
  await notify({
    userId: patientId,
    role: "patient",
    type: "emergency",
    title: "Your emergency profile was accessed",
    body: `${responderName} (${organisation}) opened your emergency card at ${startedAt.toLocaleString("en-IN")}. Reason: ${reason || "Emergency"}.`,
    link: "/p/access-log",
  });
  return { session, patient };
}

export async function getEmergencySession(id) {
  return base44.entities.EmergencyAccess.get(id);
}

export async function endEmergencySession(id) {
  return base44.entities.EmergencyAccess.update(id, { endedAt: nowIso() });
}

export async function getEmergencyProfile(patientId) {
  const patient = await base44.entities.Patient.get(patientId);
  const medications = rows(
    await base44.entities.Medication.filter({ patientId, status: "active" }, { limit: 50 }),
  );
  return { patient, medications };
}

/* -------------------------------- tickets -------------------------------- */

export async function createTicket(data) {
  const ticket = await base44.entities.Ticket.create({
    status: "open",
    createdAt: nowIso(),
    replies: [],
    ...data,
  });
  await appendAudit({
    actorRole: "patient",
    actorId: data.userId || "",
    actorLabel: data.userName || "Patient",
    action: "ticket-created",
    patientId: data.userId,
    resource: data.kind,
    details: data.subject,
    outcome: "info",
  });
  return ticket;
}

export async function getTickets() {
  return rows(await base44.entities.Ticket.list({ sort: "-createdAt", limit: 100 }));
}

export async function replyToTicket(ticket, reply, status) {
  const replies = [...(ticket.replies || []), reply];
  const updated = await base44.entities.Ticket.update(ticket.id, {
    replies,
    ...(status ? { status } : {}),
  });
  if (ticket.userId) {
    await notify({
      userId: ticket.userId,
      role: "patient",
      type: "ticket",
      title: `Reply on: ${ticket.subject}`,
      body: reply.body,
      link: "/p/settings",
    });
  }
  return updated;
}

export async function setTicketStatus(ticket, status) {
  return base44.entities.Ticket.update(ticket.id, { status });
}

/* -------------------------------- doctors -------------------------------- */

export async function setDoctorStatus(doctor, status, reason) {
  const updated = await base44.entities.Doctor.update(doctor.id, { status, statusReason: reason });
  await notify({
    userId: doctor.id,
    role: "doctor",
    type: "verification",
    title: `Verification ${status}`,
    body: reason || `Your profile status is now ${status}.`,
    link: "/d/profile",
  });
  await appendAudit({
    actorRole: "admin",
    actorId: doctor.hospitalId,
    actorLabel: "Hospital admin",
    action: `doctor-${status}`,
    patientId: "",
    resource: doctor.name,
    details: reason || "",
    outcome: "info",
  });
  return updated;
}

export async function getDoctorPatients(doctorId) {
  const consents = rows(await base44.entities.Consent.filter({ doctorId }, { limit: 100 }));
  const live = consents.filter(
    (c) => c.status === "active" && (!c.expiresAt || new Date(c.expiresAt) > new Date()),
  );
  const ids = Array.from(new Set(live.map((c) => c.patientId)));
  if (!ids.length) return [];
  const patients = await getPatients();
  return patients
    .filter((p) => ids.includes(p.id))
    .map((p) => ({ ...p, consent: live.find((c) => c.patientId === p.id) }));
}

/* -------------------------------- search --------------------------------- */

export async function searchPatients(query) {
  const q = (query || "").trim().toLowerCase();
  const patients = await getPatients();
  if (!q) return patients;
  return patients.filter(
    (p) =>
      (p.name || "").toLowerCase().includes(q) ||
      (p.tesseraId || "").toLowerCase().includes(q) ||
      (p.phone || "").replace(/\s/g, "").includes(q.replace(/\s/g, "")) ||
      (p.abhaNumber || "").includes(q) ||
      (p.abhaAddress || "").toLowerCase().includes(q),
  );
}

export async function findPatient(query) {
  const results = await searchPatients(query);
  return results[0] || null;
}

/* ------------------------------ registration ----------------------------- */

function randomDigits(count) {
  const arr = new Uint32Array(count);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(arr);
  else for (let i = 0; i < count; i += 1) arr[i] = Math.floor(Math.random() * 1e9);
  return Array.from(arr, (v) => v % 10).join("");
}

export async function nextPatientId() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = `MTR-${randomDigits(4)}-${randomDigits(4)}`;
    const existing = rows(
      await base44.entities.Patient.filter({ tesseraId: candidate }, { limit: 1 }),
    );
    if (!existing.length) return candidate;
  }
  return `MTR-${Date.now().toString().slice(-4)}-${randomDigits(4)}`;
}

/** Existing patients that could be the same person (same phone, or same name and date of birth). */
export async function findPatientDuplicates({ name, dob, phone }) {
  const list = await getPatients();
  const phoneKey = (phone || "").replace(/\s/g, "");
  const nameKey = (name || "").trim().toLowerCase();
  return list.filter((p) => {
    const samePhone = phoneKey && (p.phone || "").replace(/\s/g, "") === phoneKey;
    const sameName = nameKey && (p.name || "").trim().toLowerCase() === nameKey;
    const sameNameDob = sameName && (!dob || p.dob === dob);
    return samePhone || sameNameDob;
  });
}

export async function registerPatient(data, meta = {}) {
  const tesseraId = await nextPatientId();
  const patient = await base44.entities.Patient.create({
    relationLabel: "Self",
    language: "en",
    simpleMode: false,
    guardianIds: [],
    dependentIds: [],
    allergies: [],
    conditions: [],
    emergencyContacts: [],
    ...data,
    bloodGroup: (data.bloodGroup || "").trim() || "Not recorded",
    tesseraId,
  });
  await appendAudit({
    actorRole: meta.actorRole || "patient",
    actorId: meta.actorId || patient.id,
    actorLabel: meta.actorLabel || "Patient",
    action: "patient-registered",
    patientId: patient.id,
    resource: "patient identity",
    details: `Meditrail ID ${tesseraId} issued`,
    outcome: "info",
  });
  return patient;
}

export async function registerDoctor(data) {
  const doctor = await base44.entities.Doctor.create({
    status: "pending",
    statusReason: "Awaiting verification by the hospital admin",
    ...data,
  });
  const hospital = await base44.entities.Hospital.get(data.hospitalId).catch(() => null);
  await appendAudit({
    actorRole: "doctor",
    actorId: doctor.id,
    actorLabel: doctor.name,
    action: "doctor-registered",
    patientId: "",
    resource: "doctor profile",
    details: `${doctor.department || "Doctor"} · ${hospital?.name || "Hospital"} · pending verification`,
    outcome: "info",
  });
  await notify({
    userId: doctor.hospitalId,
    role: "admin",
    type: "verification",
    title: "New doctor awaiting verification",
    body: `${doctor.name} (${doctor.department || "Doctor"}) registered and needs review.`,
    link: "/a/doctors",
  });
  return doctor;
}

export async function registerHospital(data) {
  const hospital = await base44.entities.Hospital.create({
    status: "active",
    departments: ["General Medicine"],
    ...data,
  });
  await appendAudit({
    actorRole: "admin",
    actorId: hospital.id,
    actorLabel: `${hospital.name} admin`,
    action: "hospital-registered",
    patientId: "",
    resource: "hospital workspace",
    details: `${hospital.city || ""} · ${hospital.regNo || "no registration number"}`,
    outcome: "info",
  });
  return hospital;
}

export async function updatePatientDemographics(patient, patch, actorLabel = "Hospital admin") {
  const updated = await base44.entities.Patient.update(patient.id, patch);
  await appendAudit({
    actorRole: "admin",
    actorId: patient.id,
    actorLabel,
    action: "patient-demographics-updated",
    patientId: patient.id,
    resource: "patient demographics",
    details: Object.keys(patch).join(", "),
    outcome: "info",
  });
  return updated;
}

/* ------------------------------ emergency QR ----------------------------- */

export async function createEmergencyToken(patientId, hours = 24) {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const record = await base44.entities.EmergencyToken.create({
    patientId,
    token,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + hours * 3600 * 1000).toISOString(),
  });
  await appendAudit({
    actorRole: "patient",
    actorId: patientId,
    actorLabel: "Patient",
    action: "emergency-qr-issued",
    patientId,
    resource: "emergency QR",
    details: `Valid for ${hours} hours`,
    outcome: "info",
  });
  return record;
}

export function emergencyTokenState(record) {
  if (!record) return "invalid";
  if (record.revokedAt) return "revoked";
  if (record.expiresAt && new Date(record.expiresAt).getTime() <= Date.now()) return "expired";
  return "active";
}

export async function getEmergencyTokens(patientId) {
  return rows(
    await base44.entities.EmergencyToken.filter({ patientId }, { sort: "-createdAt", limit: 20 }),
  );
}

export async function revokeEmergencyToken(record) {
  const updated = await base44.entities.EmergencyToken.update(record.id, { revokedAt: nowIso() });
  await appendAudit({
    actorRole: "patient",
    actorId: record.patientId,
    actorLabel: "Patient",
    action: "emergency-qr-revoked",
    patientId: record.patientId,
    resource: "emergency QR",
    details: "Emergency QR link revoked",
    outcome: "info",
  });
  return updated;
}

export async function resolveEmergencyToken(token) {
  const found =
    rows(await base44.entities.EmergencyToken.filter({ token }, { limit: 1 }))[0] || null;
  const state = emergencyTokenState(found);
  if (state !== "active") return { state, record: found, patient: null };
  const patient = await base44.entities.Patient.get(found.patientId).catch(() => null);
  if (!patient) return { state: "invalid", record: found, patient: null };
  return { state: "active", record: found, patient };
}

/* --------------------------------- audit --------------------------------- */

export async function getAuditEntries(patientId) {
  const query = patientId ? { patientId } : {};
  return rows(await base44.entities.AuditEntry.filter(query, { sort: "-ts", limit: 200 }));
}

export { AccessDenied, evaluateAccess };