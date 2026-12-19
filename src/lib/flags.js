export function labSeries(labs, testName) {
  const points = [];
  (labs || []).forEach((report) => {
    (report.tests || []).forEach((t) => {
      if (
        t.name &&
        t.name.toLowerCase().includes(testName.toLowerCase()) &&
        t.value !== "" &&
        t.value !== undefined
      ) {
        const num = Number(String(t.value).replace(/[^0-9.]/g, ""));
        if (!Number.isNaN(num)) {
          points.push({
            date: report.date,
            value: num,
            reportId: report.id,
            reportTitle: report.title,
            hospitalId: report.hospitalId,
            refLow: t.refLow,
            refHigh: t.refHigh,
            unit: t.unit,
          });
        }
      }
    });
  });
  return points.sort((a, b) => new Date(a.date) - new Date(b.date));
}

export function vitalSeries(vitals, type, context) {
  return (vitals || [])
    .filter((v) => v.type === type && (!context || v.context === context))
    .slice()
    .sort((a, b) => new Date(a.ts) - new Date(b.ts));
}

export function deriveFlags({ patient, labs, vitals }) {
  const flags = [];
  (patient?.allergies || []).forEach((a) =>
    flags.push({
      tone: "critical",
      label: `Allergy: ${a.substance}`,
      detail: `${a.reaction} · ${a.severity}`,
    }),
  );

  const a1c = labSeries(labs, "hba1c");
  if (a1c.length >= 2) {
    const first = a1c[0];
    const last = a1c[a1c.length - 1];
    if (last.value > first.value) {
      flags.push({
        tone: "orange",
        label: `Rising HbA1c over ${a1c.length} readings`,
        detail: `${first.value}% → ${last.value}% since ${new Date(first.date).toLocaleDateString("en-IN")}`,
      });
    } else if (last.value < first.value) {
      flags.push({
        tone: "aqua",
        label: "HbA1c improving",
        detail: `${first.value}% → ${last.value}%`,
      });
    }
  }

  const creat = labSeries(labs, "creatinine");
  if (creat.length >= 2) {
    const first = creat[0];
    const last = creat[creat.length - 1];
    const pct = ((last.value - first.value) / first.value) * 100;
    if (pct > 15) {
      flags.push({
        tone: "orange",
        label: `Creatinine up ${Math.round(pct)}%`,
        detail: `${first.value} → ${last.value} mg/dL`,
      });
    }
  }

  const bp = vitalSeries(vitals, "bp").slice(-7);
  if (bp.length) {
    const avgSys = Math.round(bp.reduce((s, v) => s + (v.systolic || 0), 0) / bp.length);
    const avgDia = Math.round(bp.reduce((s, v) => s + (v.diastolic || 0), 0) / bp.length);
    if (avgSys >= 140 || avgDia >= 90) {
      flags.push({
        tone: "critical",
        label: `Average BP ${avgSys}/${avgDia} this week`,
        detail: "Above the usual home target of 135/85",
      });
    }
  }
  return flags;
}

export function buildChartData(labs, testName) {
  return labSeries(labs, testName).map((p) => ({
    label: new Date(p.date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
    value: p.value,
    full: p,
  }));
}