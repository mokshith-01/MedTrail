// Browser-local entity store used when no remote Base44 backend is configured.
// Mirrors the @base44/sdk entities and file integration interfaces in localStorage.

const PREFIX = "meditrail.db.v1.";
const FILES_KEY = "meditrail.files.v1";

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

// In-memory fallback for SSR / non-browser contexts.
const memoryStore = new Map();

function readTable(entity) {
  if (!isBrowser()) return memoryStore.get(entity) || [];
  try {
    const raw = window.localStorage.getItem(PREFIX + entity);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeTable(entity, rows) {
  if (!isBrowser()) {
    memoryStore.set(entity, rows);
    return;
  }
  try {
    window.localStorage.setItem(PREFIX + entity, JSON.stringify(rows));
  } catch {
    /* ignore quota errors */
  }
}

function makeId(entity) {
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${entity.toLowerCase()}_${Date.now().toString(36)}_${rand}`;
}

function normalizeOpts(sortOrOpts, limitArg) {
  if (sortOrOpts && typeof sortOrOpts === "object") {
    return {
      sort: sortOrOpts.sort || null,
      limit: typeof sortOrOpts.limit === "number" ? sortOrOpts.limit : 500,
    };
  }
  return {
    sort: typeof sortOrOpts === "string" ? sortOrOpts : null,
    limit: typeof limitArg === "number" ? limitArg : 500,
  };
}

function sortRows(list, sort) {
  if (!sort) return list;
  const desc = sort.startsWith("-");
  const field = desc ? sort.slice(1) : sort;
  return list.slice().sort((a, b) => {
    const va = a?.[field];
    const vb = b?.[field];
    if (va === vb) return 0;
    if (va === undefined || va === null) return 1;
    if (vb === undefined || vb === null) return -1;
    const da = typeof va === "string" && /\d{4}-\d{2}-\d{2}/.test(va) ? Date.parse(va) : NaN;
    const db = typeof vb === "string" && /\d{4}-\d{2}-\d{2}/.test(vb) ? Date.parse(vb) : NaN;
    if (!Number.isNaN(da) && !Number.isNaN(db)) return desc ? db - da : da - db;
    if (typeof va === "number" && typeof vb === "number") return desc ? vb - va : va - vb;
    return desc ? String(vb).localeCompare(String(va)) : String(va).localeCompare(String(vb));
  });
}

function matchesQuery(row, query) {
  if (!query || typeof query !== "object") return true;
  return Object.entries(query).every(([k, v]) => {
    if (v === undefined) return true;
    return row?.[k] === v;
  });
}

function makeEntityApi(entity) {
  return {
    async list(sortOrOpts, limitArg) {
      const { sort, limit } = normalizeOpts(sortOrOpts, limitArg);
      return sortRows(readTable(entity), sort).slice(0, limit);
    },

    async filter(query = {}, sortOrOpts, limitArg) {
      const { sort, limit } = normalizeOpts(sortOrOpts, limitArg);
      const matched = readTable(entity).filter((r) => matchesQuery(r, query));
      return sortRows(matched, sort).slice(0, limit);
    },

    async count(query = {}) {
      return readTable(entity).filter((r) => matchesQuery(r, query)).length;
    },

    async get(id) {
      const found = readTable(entity).find((r) => r.id === id);
      if (!found) throw new Error(`${entity} ${id} not found`);
      return found;
    },

    async create(data = {}) {
      const rows = readTable(entity);
      const now = new Date().toISOString();
      const rec = {
        ...data,
        id: data.id || makeId(entity),
        created_date: data.created_date || now,
        updated_date: now,
      };
      rows.push(rec);
      writeTable(entity, rows);
      return rec;
    },

    async bulkCreate(items = []) {
      const rows = readTable(entity);
      const now = new Date().toISOString();
      const created = items.map((data, idx) => ({
        ...data,
        id: data.id || `${makeId(entity)}_${idx}`,
        created_date: data.created_date || now,
        updated_date: now,
      }));
      writeTable(entity, [...rows, ...created]);
      return created;
    },

    async update(id, patch = {}) {
      const rows = readTable(entity);
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error(`${entity} ${id} not found`);
      const next = {
        ...rows[idx],
        ...patch,
        id,
        updated_date: new Date().toISOString(),
      };
      rows[idx] = next;
      writeTable(entity, rows);
      return next;
    },

    async bulkUpdate(patches = []) {
      const rows = readTable(entity);
      const now = new Date().toISOString();
      const out = [];
      for (const p of patches) {
        const idx = rows.findIndex((r) => r.id === p.id);
        if (idx === -1) continue;
        rows[idx] = { ...rows[idx], ...p, id: p.id, updated_date: now };
        out.push(rows[idx]);
      }
      writeTable(entity, rows);
      return out;
    },

    async delete(id) {
      const rows = readTable(entity);
      const next = rows.filter((r) => r.id !== id);
      writeTable(entity, next);
      return { ok: true };
    },

    async deleteMany(query = {}) {
      if (!query || Object.keys(query).length === 0) {
        writeTable(entity, []);
        return { ok: true };
      }
      const next = readTable(entity).filter((r) => !matchesQuery(r, query));
      writeTable(entity, next);
      return { ok: true };
    },
  };
}

function readFiles() {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(FILES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveFile(uri, dataUrl) {
  if (!isBrowser()) return;
  try {
    const files = readFiles();
    files[uri] = dataUrl;
    window.localStorage.setItem(FILES_KEY, JSON.stringify(files));
  } catch {
    /* ignore storage quota limits for large files */
  }
}

export function createLocalClient() {
  const entities = new Proxy(
    {},
    {
      get(target, prop) {
        if (typeof prop !== "string") return undefined;
        if (!target[prop]) target[prop] = makeEntityApi(prop);
        return target[prop];
      },
    },
  );

  return {
    entities,
    integrations: {
      Core: {
        async UploadPrivateFile({ file }) {
          const uri = `local://${Date.now()}-${encodeURIComponent(file?.name || "file")}`;
          if (file && file.size < 1.5 * 1024 * 1024 && isBrowser()) {
            const dataUrl = await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result || ""));
              r.onerror = reject;
              r.readAsDataURL(file);
            });
            saveFile(uri, dataUrl);
          }
          return { file_uri: uri };
        },
        async CreateFileSignedUrl({ file_uri }) {
          if (!file_uri) throw new Error("Missing file_uri");
          if (file_uri.startsWith("data:") || file_uri.startsWith("http") || file_uri.startsWith("blob:")) {
            return { signed_url: file_uri };
          }
          const files = readFiles();
          if (files[file_uri]) return { signed_url: files[file_uri] };
          throw new Error("File not stored locally");
        },
      },
    },
    auth: {
      async me() {
        return null;
      },
      async logout() {},
      redirectToLogin() {
        if (isBrowser()) window.location.href = "/login";
      },
    },
  };
}
