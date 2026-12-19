const LOINC = {
  HbA1c: "4548-4",
  Creatinine: "2160-0",
  "Fasting glucose": "1558-6",
};

const num = (v) => {
  const n = Number(String(v).replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? null : n;
};

/**
 * FHIR R4-shaped export. Structure follows the spec; this is not a certified
 * implementation and no terminology server validation is performed.
 */
export function buildFhirBundle({ patient, encounters, labs, medications, vaccinations, vitals, hospitals }) {
  const entry = [];
  const ref = (type, id) => ({ reference: `${type}/${id}` });

  entry.push({
    fullUrl: `urn:uuid:patient-${patient.id}`,
    resource: {
      resourceType: "Patient",
      id: patient.id,
      identifier: [
        { system: "https://meditrail.health/patient-id", value: patient.tesseraId },
        ...(patient.abhaNumber
          ? [{ system: "https://healthid.ndhm.gov.in", value: patient.abhaNumber }]
          : []),
      ],
      name: [{ text: patient.name }],
      gender: patient.sex,
      birthDate: patient.dob,
      telecom: patient.phone ? [{ system: "phone", value: patient.phone }] : [],
    },
  });

  (patient.allergies || []).forEach((a, i) => {
    entry.push({
      fullUrl: `urn:uuid:allergy-${i}`,
      resource: {
        resourceType: "AllergyIntolerance",
        id: `allergy-${i}`,
        patient: ref("Patient", patient.id),
        code: { text: a.substance },
        reaction: [{ manifestation: [{ text: a.reaction }] }],
        criticality: a.severity === "moderate" || a.severity === "severe" ? "high" : "low",
      },
    });
  });

  (patient.conditions || []).forEach((c, i) => {
    entry.push({
      fullUrl: `urn:uuid:condition-${i}`,
      resource: {
        resourceType: "Condition",
        id: `condition-${i}`,
        subject: ref("Patient", patient.id),
        code: { text: c.name },
        clinicalStatus: { text: c.status },
        onsetString: c.since,
      },
    });
  });

  (encounters || []).forEach((e) => {
    entry.push({
      fullUrl: `urn:uuid:encounter-${e.id}`,
      resource: {
        resourceType: "Encounter",
        id: e.id,
        status: e.status === "final" ? "finished" : "in-progress",
        class: { code: e.type },
        subject: ref("Patient", patient.id),
        period: { start: e.date },
        reasonCode: [{ text: e.chiefComplaint || "" }],
        diagnosis: (e.notes?.diagnosis || []).map((d) => ({ condition: { display: d } })),
        serviceProvider: { display: (hospitals || []).find((h) => h.id === e.hospitalId)?.name },
      },
    });
  });

  (labs || []).forEach((r) => {
    (r.tests || []).forEach((t, i) => {
      const value = num(t.value);
      entry.push({
        fullUrl: `urn:uuid:observation-${r.id}-${i}`,
        resource: {
          resourceType: "Observation",
          id: `observation-${r.id}-${i}`,
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory" }] }],
          code: {
            text: t.name,
            coding: t.loincCode || LOINC[t.name] ? [{ system: "http://loinc.org", code: t.loincCode || LOINC[t.name] }] : [],
          },
          subject: ref("Patient", patient.id),
          effectiveDateTime: r.date,
          valueQuantity: value !== null ? { value, unit: t.unit } : undefined,
          valueString: value === null ? String(t.value) : undefined,
          referenceRange: [
            {
              low: t.refLow !== undefined && t.refLow !== null ? { value: t.refLow, unit: t.unit } : undefined,
              high: t.refHigh !== undefined && t.refHigh !== null ? { value: t.refHigh, unit: t.unit } : undefined,
            },
          ],
          interpretation: [{ text: t.flag }],
        },
      });
    });
  });

  (vitals || []).forEach((v) => {
    if (v.type === "bp") {
      entry.push({
        fullUrl: `urn:uuid:observation-bp-${v.id}`,
        resource: {
          resourceType: "Observation",
          id: `observation-bp-${v.id}`,
          status: "final",
          code: { coding: [{ system: "http://loinc.org", code: "85354-9", display: "Blood pressure panel" }] },
          subject: ref("Patient", patient.id),
          effectiveDateTime: v.ts,
          component: [
            { code: { coding: [{ system: "http://loinc.org", code: "8480-6" }] }, valueQuantity: { value: v.systolic, unit: "mmHg" } },
            { code: { coding: [{ system: "http://loinc.org", code: "8462-4" }] }, valueQuantity: { value: v.diastolic, unit: "mmHg" } },
          ],
        },
      });
    } else {
      const codes = { weight: "29463-7", hr: "8867-4", glucose: "1558-6" };
      entry.push({
        fullUrl: `urn:uuid:observation-vital-${v.id}`,
        resource: {
          resourceType: "Observation",
          id: `observation-vital-${v.id}`,
          status: "final",
          code: { coding: [{ system: "http://loinc.org", code: codes[v.type] || "" }] },
          subject: ref("Patient", patient.id),
          effectiveDateTime: v.ts,
          valueQuantity: { value: v.value, unit: v.unit },
        },
      });
    }
  });

  (medications || []).forEach((m) => {
    entry.push({
      fullUrl: `urn:uuid:medication-${m.id}`,
      resource: {
        resourceType: "MedicationStatement",
        id: m.id,
        status: m.status === "active" ? "active" : "stopped",
        medicationCodeableConcept: { text: `${m.name} ${m.dose || ""}`.trim() },
        subject: ref("Patient", patient.id),
        effectiveDateTime: m.startDate,
        dosage: [{ text: (m.times || []).join(", "), timing: { repeat: { frequency: m.timesPerDay || 1, period: 1, periodUnit: "d" } } }],
      },
    });
  });

  (vaccinations || []).forEach((v) => {
    if (!v.givenDate) return;
    entry.push({
      fullUrl: `urn:uuid:immunization-${v.id}`,
      resource: {
        resourceType: "Immunization",
        id: v.id,
        status: "completed",
        vaccineCode: { text: v.vaccine },
        patient: ref("Patient", patient.id),
        occurrenceDateTime: v.givenDate,
        lotNumber: v.batchNo,
        protocolApplied: [{ doseNumberPositiveInt: v.doseNo }],
      },
    });
  });

  return {
    resourceType: "Bundle",
    type: "collection",
    timestamp: new Date().toISOString(),
    entry,
  };
}