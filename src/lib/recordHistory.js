// Stores prior versions of edited records locally so users can inspect or restore previous states
// without adding unexpected columns to backend entity schemas.

const STORAGE_KEY = "meditrail.recordHistory.v1";

function readAll() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAll(map) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota errors */
  }
}

function keyFor(entity, id) {
  return `${entity}:${id}`;
}

export function saveRevision(entity, id, previousRecord, editorLabel = "User") {
  if (!entity || !id || !previousRecord) return;
  const all = readAll();
  const k = keyFor(entity, id);
  const list = Array.isArray(all[k]) ? all[k] : [];
  list.unshift({
    at: new Date().toISOString(),
    editor: editorLabel,
    snapshot: JSON.parse(JSON.stringify(previousRecord)),
  });
  all[k] = list.slice(0, 10);
  writeAll(all);
}

export function getRevisions(entity, id) {
  if (!entity || !id) return [];
  const all = readAll();
  return Array.isArray(all[keyFor(entity, id)]) ? all[keyFor(entity, id)] : [];
}

export function isRecordEdited(entity, id) {
  return getRevisions(entity, id).length > 0;
}

export function clearRevisions(entity, id) {
  const all = readAll();
  if (entity && id) {
    delete all[keyFor(entity, id)];
    writeAll(all);
  } else {
    writeAll({});
  }
}

export function getAllEditedKeys() {
  return Object.keys(readAll());
}
