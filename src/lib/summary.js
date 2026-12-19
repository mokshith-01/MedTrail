const now = () => new Date();

export function ageOf(dob) {
  if (!dob) return "";
  const b = new Date(dob);
  const t = now();
  let age = t.getFullYear() - b.getFullYear();
  const m = t.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) age -= 1;
  return age;
}

const fmt = (n, digits = 1) => Number(n).toFixed(digits);

function series(labs, name) {
  const points = [];
  (labs || []).forEach((r) => {
    (r.tests || []).forEach((t) => {
      if (t.name && t.name.toLowerCase().includes(name.toLowerCase()) && t.value !== "") {
        const num = Number(String(t.value).replace(/[^0-9.]/g, ""));
        if (!Number.isNaN(num)) points.push({ date: r.date, value: num, report: r });
      }
    });
  });
  return points.sort((a, b) => new Date(a.date) - new Date(b.date));
}

/**
 * Deterministic, rule-based one-page summary. Same input → same output.
 * Swap this module for an LLM later; the shape stays.
 */
export function generateSummary({ patient, encounters, labs, medications, vaccinations, hospitals, doctors }) {
  const sections = [];
  const sourceMap = [];
  const cite = (code, label) => {
    sourceMap.push({ code, label });
    return code;
  };

  const encs = [...(encounters || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  const hospName = (id) => (hospitals || []).find((h) => h.id === id)?.name || "External";
  const docName = (id) => (doctors || []).find((d) => d.id === id)?.name || "Clinician";
  const age = ageOf(patient?.dob);

  sections.push({
    title: "Snapshot",
    lines: [
      {
        text: `${patient?.name}, ${age} year${age === 1 ? "" : "s"}, ${patient?.sex}, blood group ${patient?.bloodGroup || "unknown"}. ${encs.length} recorded encounters across ${new Set(encs.map((e) => e.hospitalId)).size} hospitals.`,
        cites: [],
      },
    ],
  });

  const alerts = [];
  (patient?.allergies || []).forEach((a) =>
    alerts.push({
      text: `Allergy: ${a.substance} — ${a.reaction} (${a.severity}).`,
      cites: [cite("P1", "Patient profile · allergies")],
      critical: a.severity === "moderate" || a.severity === "severe",
    }),
  );
  (labs || []).forEach((r, i) => {
    (r.tests || []).forEach((t) => {
      if (t.flag === "critical")
        alerts.push({
          text: `Critical result: ${t.name} ${t.value} ${t.unit || ""} (${new Date(r.date).toLocaleDateString("en-IN")}).`,
          cites: [cite(`L${i + 1}`, `${r.title} · ${new Date(r.date).toLocaleDateString("en-IN")}`)],
          critical: true,
        });
    });
  });
  sections.push({
    title: "Alerts",
    lines: alerts.length
      ? alerts
      : [{ text: "No recorded allergies or critical flags.", cites: [] }],
  });

  const conditions = patient?.conditions || [];
  sections.push({
    title: "Active conditions",
    lines: conditions.length
      ? conditions.map((c) => ({ text: `${c.name} (since ${c.since}, ${c.status}).`, cites: [] }))
      : [{ text: "No chronic conditions recorded.", cites: [] }],
  });

  const active = (medications || []).filter((m) => m.status === "active");
  sections.push({
    title: "Current medications",
    lines: active.length
      ? active.map((m) => ({
          text: `${m.name} ${m.dose || ""} — ${(m.times || []).length || m.timesPerDay || 1}× daily${m.instructions ? `, ${m.instructions}` : ""}.`,
          cites: [],
        }))
      : [{ text: "No active medications.", cites: [] }],
  });

  const trends = [];
  const a1c = series(labs, "hba1c");
  if (a1c.length >= 2) {
    const first = a1c[0];
    const last = a1c[a1c.length - 1];
    const rising = last.value > first.value;
    trends.push({
      text: `HbA1c ${rising ? "rising" : "falling"} from ${fmt(first.value)}% (${new Date(first.date).toLocaleDateString("en-IN")}) to ${fmt(last.value)}% (${new Date(last.date).toLocaleDateString("en-IN")}). Target for most adults with diabetes is below 7%.`,
      cites: [
        cite("L1", "Earliest HbA1c"),
        cite("L2", "Latest HbA1c"),
      ],
      critical: last.value >= 8,
    });
  }
  const creat = series(labs, "creatinine");
  if (creat.length >= 2) {
    const first = creat[0];
    const last = creat[creat.length - 1];
    const pct = ((last.value - first.value) / first.value) * 100;
    trends.push({
      text: `Creatinine ${last.value > first.value ? "up" : "down"} ${Math.abs(Math.round(pct))}% over ${Math.max(1, Math.round((new Date(last.date) - new Date(first.date)) / (30 * 864e5)))} months (${fmt(first.value, 2)} → ${fmt(last.value, 2)} mg/dL).`,
      cites: [cite("L3", "Renal function series")],
      critical: last.value > 1.2,
    });
  }
  const ldl = series(labs, "ldl");
  if (ldl.length >= 2) {
    const first = ldl[0];
    const last = ldl[ldl.length - 1];
    trends.push({
      text: `LDL cholesterol ${last.value < first.value ? "improved" : "worsened"} from ${fmt(first.value, 0)} to ${fmt(last.value, 0)} mg/dL${last.value < first.value ? " after statin therapy" : ""}.`,
      cites: [cite("L4", "Lipid profile series")],
    });
  }
  sections.push({
    title: "Key trends",
    lines: trends.length ? trends : [{ text: "Not enough repeat results to show a trend.", cites: [] }],
  });

  sections.push({
    title: "Recent encounters",
    lines: encs.slice(0, 4).map((e, i) => ({
      text: `${new Date(e.date).toLocaleDateString("en-IN")} · ${hospName(e.hospitalId)} · ${docName(e.doctorId)} — ${e.chiefComplaint || "Consultation"}${(e.notes?.diagnosis || []).length ? ` (${(e.notes.diagnosis || []).join(", ")})` : ""}.`,
      cites: [cite(`E${i + 1}`, `${hospName(e.hospitalId)} encounter`)],
    })),
  });

  const gaps = [];
  (vaccinations || []).forEach((v) => {
    if (!v.givenDate && v.dueDate && new Date(v.dueDate) < new Date()) {
      gaps.push({
        text: `${v.vaccine} dose ${v.doseNo} is overdue since ${new Date(v.dueDate).toLocaleDateString("en-IN")}.`,
        cites: [],
        critical: false,
      });
    }
  });
  if (a1c.length && a1c[a1c.length - 1].value >= 8) {
    gaps.push({
      text: "Latest HbA1c is above 8% — intensification of therapy should be reviewed.",
      cites: [cite("L2", "Latest HbA1c")],
    });
  }
  const eyeCheck = encs.find((e) =>
    (e.notes?.plan || "").toLowerCase().includes("retina") ||
    (e.notes?.diagnosis || []).join(" ").toLowerCase().includes("retinopathy"),
  );
  if (!eyeCheck) {
    gaps.push({
      text: "No retinal screening recorded in the available history.",
      cites: [],
    });
  }
  sections.push({
    title: "Gaps & follow-up",
    lines: gaps.length ? gaps : [{ text: "No outstanding gaps detected by the rules.", cites: [] }],
  });

  return {
    sections,
    sourceMap,
    meta: {
      recordCount:
        (encounters?.length || 0) +
        (labs?.length || 0) +
        (medications?.length || 0) +
        (vaccinations?.length || 0),
      hospitalCount: new Set(encs.map((e) => e.hospitalId)).size,
      generatedAt: new Date(),
    },
  };
}