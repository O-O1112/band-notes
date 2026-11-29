import {
  NOTE_CATEGORIES,
  EDITABLE_CATEGORIES,
  CATEGORY_LABELS,
  MAX_NOTE_TITLE_CHARS,
  MAX_NOTE_BODY_CHARS,
  filterNotes,
  makeNotePreview,
  formatTimeStamp,
  parseReaderLines,
  normalizeCategory,
} from './notesStore.js';
import { getThemePalette } from './themePalette.js';

export function formatClockNow(dateObj = new Date()) {
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function applyPaletteToVm(vm, themeKey) {
  const p = getThemePalette(themeKey);
  vm.themeKey = p.key;
  vm.themeLabel = p.label;
  vm.bgCol = p.bgCol;
  vm.cardCol = p.cardCol;
  vm.cardBorderCol = p.cardBorderCol;
  vm.pinCardCol = p.pinCardCol;
  vm.pinBorderCol = p.pinBorderCol;
  vm.textCol = p.textCol;
  vm.subCol = p.subCol;
  vm.mutedCol = p.mutedCol;
  vm.accentCol = p.accentCol;
  vm.accentTextCol = p.accentTextCol;
  vm.chipBgCol = p.chipBgCol;
  vm.chipTextCol = p.chipTextCol;
  vm.chipActiveBgCol = p.chipActiveBgCol;
  vm.chipActiveTextCol = p.chipActiveTextCol;
  vm.todoOpenCol = p.todoOpenCol;
  vm.todoDoneCol = p.todoDoneCol;
  vm.dangerBgCol = p.dangerBgCol;
  vm.dangerTextCol = p.dangerTextCol;
  vm.swatchCol = p.swatchCol;
  return p;
}

export function buildCategoryChips(notes, activeCategory, palette) {
  const list = Array.isArray(notes) ? notes : [];
  return NOTE_CATEGORIES.map((key) => {
    let count = list.length;
    if (key === 'pin') count = list.filter((n) => n.pinned).length;
    else if (key !== 'all') count = list.filter((n) => n.category === key).length;
    const isActive = key === activeCategory;
    return {
      key,
      label: CATEGORY_LABELS[key] || key,
      count,
      bgCol: isActive ? palette.chipActiveBgCol : palette.chipBgCol,
      textCol: isActive ? palette.chipActiveTextCol : palette.chipTextCol,
    };
  });
}

export function buildHomeNoteCards(notes, activeCategory, palette, nowMs = Date.now()) {
  const filtered = filterNotes(notes, activeCategory);
  return filtered.map((n) => {
    let tagBgCol = palette.catNoteBg;
    let tagTextCol = palette.catNoteFg;
    if (n.category === 'todo') {
      tagBgCol = palette.catTodoBg;
      tagTextCol = palette.catTodoFg;
    } else if (n.category === 'code') {
      tagBgCol = palette.catCodeBg;
      tagTextCol = palette.catCodeFg;
    }
    return {
      id: n.id,
      title: n.title,
      preview: makeNotePreview(n.body),
      catLabel: CATEGORY_LABELS[n.category] || '随记',
      pinned: Boolean(n.pinned),
      timeLabel: formatTimeStamp(n.updatedAt, nowMs),
      bgCol: n.pinned ? palette.pinCardCol : palette.cardCol,
      borderCol: n.pinned ? palette.pinBorderCol : palette.cardBorderCol,
      spineCol: n.pinned ? palette.accentCol : tagTextCol,
      tagBgCol,
      tagTextCol,
    };
  });
}

export function buildDetailViewData(note, palette, fontSizePx = 26, nowMs = Date.now()) {
  const safeSize = Number(fontSizePx) || 26;
  const lineHeightPx = Math.round(safeSize * 1.42);
  if (!note) {
    return {
      title: '便签不存在',
      catLabel: '随记',
      pinned: false,
      metaText: '',
      readerLines: [],
      fontSizePx: safeSize,
      lineHeightPx,
    };
  }
  const parsed = parseReaderLines(note.body);
  const readerLines = parsed.map((ln) => {
    const isOpen = ln.kind === 'todo-open';
    const isDone = ln.kind === 'todo-done';
    const isTodo = isOpen || isDone;
    return {
      idx: ln.idx,
      kind: ln.kind,
      isTodo,
      isDone,
      prefix: isOpen ? '[ ] ' : isDone ? '[x] ' : '',
      text: ln.text,
      color: isDone ? palette.todoDoneCol : palette.todoOpenCol,
      rowBgCol: isDone ? palette.doneRowBg : 'transparent',
      lineHeightPx,
      boxBorder: isOpen ? palette.accentCol : isDone ? palette.todoDoneCol : 'transparent',
      boxBg: isDone ? palette.todoDoneCol : 'transparent',
      dotCol: isDone ? palette.cardCol : 'transparent',
    };
  });
  const catLabel = CATEGORY_LABELS[note.category] || '随记';
  const timeStr = formatTimeStamp(note.updatedAt, nowMs);
  const len = String(note.body || '').replace(/\s+/g, '').length;
  return {
    title: note.title,
    catLabel,
    pinned: Boolean(note.pinned),
    metaText: `${catLabel} · ${timeStr} · ${len}字`,
    readerLines,
    fontSizePx: safeSize,
    lineHeightPx,
  };
}

export function buildCursorPreview(text, cursor, maxChars = 22) {
  const raw = String(text || '');
  const pos = Math.max(0, Math.min(raw.length, Number(cursor) || 0));
  const combined = `${raw.slice(0, pos)}|${raw.slice(pos)}`.replace(/\r?\n/g, ' / ');
  if (combined.length <= maxChars) return combined;
  return `...${combined.slice(-(maxChars - 2))}`;
}

export function nextEditableCategory(current) {
  const norm = normalizeCategory(current);
  const idx = EDITABLE_CATEGORIES.indexOf(norm);
  return EDITABLE_CATEGORIES[(idx + 1) % EDITABLE_CATEGORIES.length];
}

export function insertTextAtCursor(currentText, cursor, chunk, maxLen) {
  const raw = String(currentText || '');
  const str = String(chunk || '');
  if (!str) return { text: raw, cursor, inserted: false };
  if (raw.length + str.length > maxLen) {
    return { text: raw, cursor, inserted: false };
  }
  const pos = Math.max(0, Math.min(raw.length, Number(cursor) || 0));
  return {
    text: raw.slice(0, pos) + str + raw.slice(pos),
    cursor: pos + str.length,
    inserted: true,
  };
}

export function deleteCharBeforeCursor(currentText, cursor) {
  const raw = String(currentText || '');
  const pos = Math.max(0, Math.min(raw.length, Number(cursor) || 0));
  if (pos <= 0) return { text: raw, cursor: 0, deleted: false };
  return {
    text: raw.slice(0, pos - 1) + raw.slice(pos),
    cursor: pos - 1,
    deleted: true,
  };
}

export function getFieldMaxLen(activeField) {
  return activeField === 'title' ? MAX_NOTE_TITLE_CHARS : MAX_NOTE_BODY_CHARS;
}
