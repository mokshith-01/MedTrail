import { base44 } from "@/api/base44Client";

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const FIELDS = [
  "ts",
  "actorRole",
  "actorId",
  "actorLabel",
  "action",
  "patientId",
  "resource",
  "details",
  "outcome",
];

function normalise(e) {
  const out = {};
  FIELDS.forEach((k) => {
    out[k] = e[k] || "";
  });
  return out;
}

let chain = Promise.resolve();

/** Append one tamper-evident entry. Serialised so the chain never forks. */
export function appendAudit(entry) {
  const run = async () => {
    let prevHash = "GENESIS";
    try {
      const page = await base44.entities.AuditEntry.list({ sort: "-created_date", limit: 1 });
      const last = (page.items || page)[0];
      if (last && last.hash) prevHash = last.hash;
    } catch {
      /* first entry in the chain */
    }
    const fields = normalise({ ts: new Date().toISOString(), outcome: "info", ...entry });
    const hash = await sha256Hex(prevHash + JSON.stringify(fields));
    return base44.entities.AuditEntry.create({ ...fields, prevHash, hash });
  };
  chain = chain.then(run, run);
  return chain;
}

/** Recompute every hash from GENESIS forward. */
export async function verifyAuditChain() {
  const page = await base44.entities.AuditEntry.list({ sort: "created_date", limit: 500 });
  const entries = page.items || page;
  let prevHash = "GENESIS";
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    const expected = await sha256Hex(prevHash + JSON.stringify(normalise(e)));
    if (e.prevHash !== prevHash || e.hash !== expected) {
      return { ok: false, brokenAt: i + 1, total: entries.length, entries };
    }
    prevHash = e.hash;
  }
  return { ok: true, total: entries.length, entries };
}

export { sha256Hex };