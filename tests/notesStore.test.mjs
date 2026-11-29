import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createNotesStore,
  filterNotes,
  parseReaderLines,
  toggleTodoLineInText,
} from '../src/common/notesStore.js';
import {
  THEME_PALETTES,
  nextThemeKey,
  nextFontSize,
} from '../src/common/themePalette.js';
import {
  buildCursorPreview,
  insertTextAtCursor,
  deleteCharBeforeCursor,
} from '../src/common/notePages.js';
import {
  parseIncomingSyncNotes,
  createInterconnectSyncClient,
} from '../src/common/syncProtocol.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function makeMemoryStorage() {
  const mem = Object.create(null);
  return {
    get({ key, success }) {
      setTimeout(() => success(mem[key] || ''), 0);
    },
    set({ key, value, success }) {
      mem[key] = value;
      setTimeout(() => success(), 0);
    },
  };
}

test('notesStore starts completely clean with zero canned notes and persists CRUD', async () => {
  const storage = makeMemoryStorage();
  const storeA = createNotesStore(storage);
  const initState = await storeA.getState();
  assert.equal(initState.notes.length, 0);
  assert.equal(initState.prefs.theme, 'dark');
  assert.equal(initState.prefs.fontSizePx, 26);

  await storeA.saveNote({ title: '随手记', body: '内容', category: 'note', pinned: false });
  const storeB = createNotesStore(storage);
  const reloaded = await storeB.getState();
  assert.equal(reloaded.notes.length, 1);
  await storeB.deleteNote(reloaded.notes[0].id);
  const emptyAgain = await storeB.getState();
  assert.equal(emptyAgain.notes.length, 0);
});

test('notesStore CRUD, pinning order, todo line toggle, and category filters work cleanly', async () => {
  const store = createNotesStore(makeMemoryStorage());
  const saved = await store.saveNote({
    title: '',
    body: '- [ ] 买牛奶\n- [ ] 取快递',
    category: 'todo',
    pinned: false,
  });
  assert.equal(saved.title, '买牛奶');

  const lines = parseReaderLines(saved.body);
  assert.equal(lines[0].kind, 'todo-open');
  assert.equal(lines[0].text, '买牛奶');

  const updated = await store.toggleTodoLine(saved.id, 0);
  assert.ok(updated.body.startsWith('- [x] 买牛奶'));

  const toggled = toggleTodoLineInText(updated.body, 0);
  assert.equal(toggled.changed, true);
  assert.ok(toggled.body.startsWith('- [ ] 买牛奶'));

  await store.togglePin(saved.id);
  const state = await store.getState();
  assert.equal(state.notes[0].id, saved.id);
  assert.equal(filterNotes(state.notes, 'todo').length, 1);
});

test('themePalette sepia warm parchment and cursor helpers behave safely', () => {
  assert.equal(THEME_PALETTES.sepia.bgCol, '#f3e7ce');
  assert.equal(THEME_PALETTES.sepia.textCol, '#2d2114');
  assert.equal(nextThemeKey('dark'), 'sepia');
  assert.equal(nextFontSize(26), 30);
  assert.equal(nextFontSize(30), 22);

  const ins = insertTextAtCursor('ab', 1, 'X', 10);
  assert.equal(ins.text, 'aXb');
  assert.equal(ins.cursor, 2);
  const del = deleteCharBeforeCursor(ins.text, ins.cursor);
  assert.equal(del.text, 'ab');
  assert.equal(buildCursorPreview('hello\nworld', 5, 22), 'hello| / world');
});

test('optional AstroBox syncProtocol upserts pushed notes and exports snapshot', async () => {
  const store = createNotesStore(makeMemoryStorage());
  await store.getState();

  const parsed = parseIncomingSyncNotes({ title: '长文小抄', body: '第一段正文内容' });
  assert.equal(parsed.length, 1);

  let sentRaw = null;
  const fakeConn = {
    send({ data, success }) {
      sentRaw = data;
      success();
    },
  };
  let syncedCount = 0;
  const client = createInterconnectSyncClient({
    interconnectApi: { instance: () => fakeConn },
    store,
    onSynced: (res) => {
      syncedCount += res.syncedCount;
    },
  });
  client.ensureStarted();

  client.handleIncoming({
    v: 2,
    type: 'request',
    id: 'req-1',
    action: 'push_note',
    payload: { syncId: 'ext-1', title: '长文同步', body: '来自 AstroBox 的笔记', category: 'note' },
  });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(syncedCount, 1);
  assert.ok(sentRaw && JSON.parse(sentRaw).result.syncedCount === 1);

  client.handleIncoming({
    v: 2,
    type: 'request',
    id: 'req-2',
    action: 'pull_notes',
    payload: {},
  });
  await new Promise((r) => setTimeout(r, 40));
  const pullResp = JSON.parse(sentRaw);
  assert.equal(pullResp.ok, true);
  assert.ok(pullResp.result.notes.some((n) => n.title === '长文同步'));
});

test('all .ux pages and components use strictly static class bindings and zero hardcoded keys', () => {
  const uxDirs = [
    path.join(rootDir, 'src'),
    path.join(rootDir, 'variants'),
  ];
  const uxFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ux')) uxFiles.push(full);
    }
  }
  uxDirs.forEach(walk);
  assert.equal(uxFiles.length, 15, `expected 15 .ux files, got ${uxFiles.length}`);

  for (const file of uxFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      /class\s*=\s*"[^"]*\{\{/.test(content),
      false,
      `${file} contains dynamic class binding`
    );
    assert.equal(
      /\bsk-[A-Za-z0-9]{16,}/.test(content),
      false,
      `${file} contains suspicious secret key`
    );
  }
});
