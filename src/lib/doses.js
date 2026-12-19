const FREQ_TIMES = {
  0: [],
  1: ["09:00"],
  2: ["08:00", "20:00"],
  3: ["08:00", "14:00", "20:00"],
  4: ["06:00", "12:00", "18:00", "22:00"],
};

export function buildTodayDoses(medications, day = new Date()) {
  const items = [];
  (medications || [])
    .filter((m) => m.status === "active")
    .forEach((m) => {
      const times =
        m.times && m.times.length ? m.times : FREQ_TIMES[m.timesPerDay || 0] || [];
      times.forEach((t) => {
        const [h, mi] = t.split(":").map(Number);
        const at = new Date(day);
        at.setHours(h || 9, mi || 0, 0, 0);
        const scheduledFor = `${m.id}|${at.toISOString().slice(0, 10)}|${t}`;
        const entry = (m.log || []).find((l) => l.scheduledFor === scheduledFor);
        items.push({
          medication: m,
          at,
          time: t,
          scheduledFor,
          status: entry?.status || "pending",
          takenAt: entry?.takenAt,
        });
      });
    });
  return items.sort((a, b) => a.at - b.at);
}

export function adherence(medications, days = 7) {
  const since = Date.now() - days * 864e5;
  let taken = 0;
  let total = 0;
  (medications || []).forEach((m) =>
    (m.log || []).forEach((l) => {
      const when = new Date(l.scheduledFor.split("|")[1] || l.takenAt || 0).getTime();
      if (when >= since) {
        total += 1;
        if (l.status === "taken") taken += 1;
      }
    }),
  );
  if (!total) return null;
  return Math.round((taken / total) * 100);
}

export function nextDoses(doses, count = 3) {
  const now = Date.now();
  return doses.filter((d) => d.status === "pending" && d.at.getTime() > now - 30 * 60000).slice(0, count);
}