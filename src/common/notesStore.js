import { READER_FONT_SIZES, THEME_PALETTES } from './themePalette.js';

export const NOTES_STORAGE_KEY = 'band_notes_items_v1';
export const PREFS_STORAGE_KEY = 'band_notes_prefs_v1';
export const MAX_NOTES_COUNT = 60;
export const MAX_NOTE_TITLE_CHARS = 36;
export const MAX_NOTE_BODY_CHARS = 8000;

export const NOTE_CATEGORIES = ['all', 'note', 'todo', 'code', 'pin'];
export const EDITABLE_CATEGORIES = ['note', 'todo', 'code'];

export const CATEGORY_LABELS = {
  all: '全部',
  note: '随记',
  todo: '待办',
  code: '取件',
  pin: '置顶',
};

export const DEFAULT_PREFS = {
  theme: 'dark',
  fontSizePx: 26,
  seeded: true,
};

export function normalizePrefs(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const theme = THEME_PALETTES[obj.theme] ? obj.theme : DEFAULT_PREFS.theme;
  const parsedFont = Number(obj.fontSizePx);
  const fontSizePx = READER_FONT_SIZES.includes(parsedFont) ? parsedFont : DEFAULT_PREFS.fontSizePx;
  return {
    theme,
    fontSizePx,
    seeded: obj.seeded === true,
  };
}

export function deriveTitle(rawTitle, rawBody) {
  const cleanTitle = String(rawTitle || '').replace(/\r?\n/g, ' ').trim();
  if (cleanTitle) {
    return cleanTitle.slice(0, MAX_NOTE_TITLE_CHARS);
  }
  const lines = String(rawBody || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const first = lines[0] ? lines[0].replace(/^(-\s*\[[xX ]\]\s*|\[[xX ]\]\s*|[☐☑]\s*)/, '') : '';
  return (first || '未命名便签').slice(0, MAX_NOTE_TITLE_CHARS);
}

export function normalizeCategory(cat) {
  return EDITABLE_CATEGORIES.includes(cat) ? cat : 'note';
}

export function normalizeNote(raw, nowMs = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const body = String(raw.body || '').slice(0, MAX_NOTE_BODY_CHARS);
  const title = deriveTitle(raw.title, body);
  if (!body.trim() && !String(raw.title || '').trim()) {
    return null;
  }
  const id = String(raw.id || `note_${nowMs}_${Math.random().toString(36).slice(2, 6)}`);
  const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : nowMs;
  const updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : createdAt;
  return {
    id,
    title,
    body,
    category: normalizeCategory(raw.category),
    pinned: Boolean(raw.pinned),
    createdAt,
    updatedAt,
    syncId: raw.syncId ? String(raw.syncId).slice(0, 64) : '',
  };
}

export function sortNotes(notes) {
  return [...(Array.isArray(notes) ? notes : [])].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
  });
}

export function filterNotes(notes, category = 'all') {
  const list = sortNotes(notes);
  if (!category || category === 'all') return list;
  if (category === 'pin') return list.filter((n) => n.pinned);
  return list.filter((n) => n.category === category);
}

export function makeNotePreview(body) {
  const text = String(body || '').replace(/\r?\n+/g, ' · ').trim();
  if (!text) return '(空白内容)';
  return text.length > 44 ? `${text.slice(0, 44)}...` : text;
}

export function formatTimeStamp(ts, nowMs = Date.now()) {
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return '';
  const diff = Math.max(0, nowMs - n);
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)}分钟前`;
  const d = new Date(n);
  const today = new Date(nowMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  ) {
    return `今天 ${hh}:${mm}`;
  }
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseReaderLines(body) {
  const lines = String(body || '').split(/\r?\n/);
  return lines.map((raw, idx) => {
    const trimmed = raw.trimStart();
    if (/^(-\s*\[\s\]\s*|\[\s\]\s*|☐\s*)/.test(trimmed)) {
      const content = trimmed.replace(/^(-\s*\[\s\]\s*|\[\s\]\s*|☐\s*)/, '').trim();
      return { idx, kind: 'todo-open', text: content || '(待办事项)' };
    }
    if (/^(-\s*\[[xX]\]\s*|\[[xX]\]\s*|☑\s*)/.test(trimmed)) {
      const content = trimmed.replace(/^(-\s*\[[xX]\]\s*|\[[xX]\]\s*|☑\s*)/, '').trim();
      return { idx, kind: 'todo-done', text: content || '(已完成)' };
    }
    return { idx, kind: 'text', text: raw.length > 0 ? raw : ' ' };
  });
}

export function toggleTodoLineInText(body, targetIdx) {
  const lines = String(body || '').split(/\r?\n/);
  if (targetIdx < 0 || targetIdx >= lines.length) return { changed: false, body: String(body || '') };
  const line = lines[targetIdx];
  const leadingMatch = line.match(/^(\s*)(.*)$/);
  const indent = leadingMatch ? leadingMatch[1] : '';
  const trimmed = leadingMatch ? leadingMatch[2] : line;

  let nextTrimmed = null;
  if (/^-\s*\[\s\]\s*/.test(trimmed)) {
    nextTrimmed = trimmed.replace(/^-\s*\[\s\]\s*/, '- [x] ');
  } else if (/^-\s*\[[xX]\]\s*/.test(trimmed)) {
    nextTrimmed = trimmed.replace(/^-\s*\[[xX]\]\s*/, '- [ ] ');
  } else if (/^\[\s\]\s*/.test(trimmed)) {
    nextTrimmed = trimmed.replace(/^\[\s\]\s*/, '[x] ');
  } else if (/^\[[xX]\]\s*/.test(trimmed)) {
    nextTrimmed = trimmed.replace(/^\[[xX]\]\s*/, '[ ] ');
  } else if (/^☐\s*/.test(trimmed)) {
    nextTrimmed = trimmed.replace(/^☐\s*/, '☑ ');
  } else if (/^☑\s*/.test(trimmed)) {
    nextTrimmed = trimmed.replace(/^☑\s*/, '☐ ');
  }

  if (nextTrimmed === null) {
    return { changed: false, body: String(body || '') };
  }
  lines[targetIdx] = `${indent}${nextTrimmed}`;
  return { changed: true, body: lines.join('\n') };
}

function readStorageJson(storageApi, key, timeoutMs = 1200) {
  return new Promise((resolve) => {
    if (!storageApi || typeof storageApi.get !== 'function') {
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    try {
      storageApi.get({
        key,
        success: (val) => {
          if (!val) {
            finish(null);
            return;
          }
          if (typeof val === 'string') {
            try {
              finish(JSON.parse(val));
            } catch (_) {
              finish(null);
            }
            return;
          }
          finish(val);
        },
        fail: () => finish(null),
        complete: () => {},
      });
    } catch (_) {
      finish(null);
    }
  });
}

function writeStorageJson(storageApi, key, value, timeoutMs = 1200) {
  return new Promise((resolve) => {
    if (!storageApi || typeof storageApi.set !== 'function') {
      resolve(false);
      return;
    }
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    try {
      storageApi.set({
        key,
        value: JSON.stringify(value),
        success: () => finish(true),
        fail: () => finish(false),
        complete: () => {},
      });
    } catch (_) {
      finish(false);
    }
  });
}

export function createNotesStore(storageApi) {
  let cachedNotes = null;
  let cachedPrefs = null;
  let loadPromise = null;

  async function ensureLoaded() {
    if (cachedNotes && cachedPrefs) {
      return { notes: cachedNotes, prefs: cachedPrefs };
    }
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      const [rawPrefs, rawNotes] = await Promise.all([
        readStorageJson(storageApi, PREFS_STORAGE_KEY),
        readStorageJson(storageApi, NOTES_STORAGE_KEY),
      ]);
      const prefs = normalizePrefs(rawPrefs);
      let notes = [];

      if (Array.isArray(rawNotes)) {
        const now = Date.now();
        notes = rawNotes.map((n) => normalizeNote(n, now)).filter(Boolean);
      }

      cachedPrefs = prefs;
      cachedNotes = sortNotes(notes).slice(0, MAX_NOTES_COUNT);
      return { notes: cachedNotes, prefs: cachedPrefs };
    })().finally(() => {
      loadPromise = null;
    });

    return loadPromise;
  }

  async function persistNotes() {
    cachedNotes = sortNotes(cachedNotes || []).slice(0, MAX_NOTES_COUNT);
    await writeStorageJson(storageApi, NOTES_STORAGE_KEY, cachedNotes);
    return cachedNotes;
  }

  async function getState() {
    const res = await ensureLoaded();
    return { notes: [...res.notes], prefs: { ...res.prefs } };
  }

  async function getNoteById(id) {
    const { notes } = await ensureLoaded();
    return notes.find((n) => n.id === id) || null;
  }

  async function saveNote(draft) {
    await ensureLoaded();
    const now = Date.now();
    const existingIdx = draft && draft.id ? cachedNotes.findIndex((n) => n.id === draft.id) : -1;
    const prev = existingIdx >= 0 ? cachedNotes[existingIdx] : null;
    const normalized = normalizeNote(
      {
        ...(prev || {}),
        ...draft,
        createdAt: prev ? prev.createdAt : now,
        updatedAt: now,
      },
      now
    );
    if (!normalized) return null;

    if (existingIdx >= 0) {
      cachedNotes[existingIdx] = normalized;
    } else {
      cachedNotes = [normalized, ...cachedNotes];
    }
    await persistNotes();
    return normalized;
  }

  async function deleteNote(id) {
    await ensureLoaded();
    const next = cachedNotes.filter((n) => n.id !== id);
    if (next.length === cachedNotes.length) return false;
    cachedNotes = next;
    await persistNotes();
    return true;
  }

  async function togglePin(id) {
    await ensureLoaded();
    const note = cachedNotes.find((n) => n.id === id);
    if (!note) return null;
    note.pinned = !note.pinned;
    note.updatedAt = Date.now();
    await persistNotes();
    return note;
  }

  async function toggleTodoLine(id, lineIndex) {
    await ensureLoaded();
    const note = cachedNotes.find((n) => n.id === id);
    if (!note) return null;
    const res = toggleTodoLineInText(note.body, lineIndex);
    if (!res.changed) return note;
    note.body = res.body;
    note.updatedAt = Date.now();
    await persistNotes();
    return note;
  }

  async function updatePrefs(patch) {
    await ensureLoaded();
    cachedPrefs = normalizePrefs({ ...cachedPrefs, ...patch, seeded: true });
    await writeStorageJson(storageApi, PREFS_STORAGE_KEY, cachedPrefs);
    return { ...cachedPrefs };
  }

  async function upsertSyncedNotes(incomingList) {
    await ensureLoaded();
    const list = Array.isArray(incomingList) ? incomingList : [];
    const now = Date.now();
    let count = 0;
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const syncId = item.syncId ? String(item.syncId) : item.id ? String(item.id) : `sync_${now}_${i}`;
      const matchIdx = cachedNotes.findIndex((n) => n.syncId === syncId || n.id === syncId);
      const prev = matchIdx >= 0 ? cachedNotes[matchIdx] : null;
      const merged = normalizeNote(
        {
          ...(prev || {}),
          ...item,
          id: prev ? prev.id : `sync_${syncId}`,
          syncId,
          createdAt: prev ? prev.createdAt : now,
          updatedAt: now,
        },
        now
      );
      if (!merged) continue;
      if (matchIdx >= 0) {
        cachedNotes[matchIdx] = merged;
      } else {
        cachedNotes = [merged, ...cachedNotes];
      }
      count += 1;
    }
    if (count > 0) {
      await persistNotes();
    }
    return { syncedCount: count, totalNotes: cachedNotes.length };
  }

  async function exportSnapshot(maxExportChars = 6000) {
    await ensureLoaded();
    const items = [];
    let used = 0;
    for (const n of cachedNotes) {
      const snippet = {
        id: n.id,
        title: n.title,
        category: n.category,
        pinned: n.pinned,
        updatedAt: n.updatedAt,
        body: n.body,
      };
      const len = n.title.length + n.body.length + 32;
      if (items.length > 0 && used + len > maxExportChars) break;
      items.push(snippet);
      used += len;
    }
    return {
      total: cachedNotes.length,
      exported: items.length,
      notes: items,
    };
  }

  return {
    getState,
    getNoteById,
    saveNote,
    deleteNote,
    togglePin,
    toggleTodoLine,
    updatePrefs,
    upsertSyncedNotes,
    exportSnapshot,
  };
}
