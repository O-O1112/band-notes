import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  wordToT9Digits,
  createT9Engine,
  defaultT9Engine,
} from '../variants/band-pill/components/InputMethod/assets/t9Engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('wordToT9Digits converts pinyin letters and rejects invalid chars', () => {
  assert.equal(wordToT9Digits('hao'), '426');
  assert.equal(wordToT9Digits('zhong'), '94664');
  assert.equal(wordToT9Digits('abc123'), '');
});

test('T9 pinyin matches exact syllables and Hanzi from 6763-char dict', () => {
  const res = defaultT9Engine.matchPinyinDigits('426');
  assert.equal(res.matched, true);
  assert.equal(res.digits, '426');
  assert.ok(res.syllables.includes('hao'));
  assert.ok(res.syllables.includes('han'));
  assert.ok(res.syllables.includes('gao'));
  const haoHanzi = defaultT9Engine.getHanziForSyllable('hao');
  assert.ok(haoHanzi.includes('好'));
});

test('T9 pinyin falls back gracefully on partial prefix and invalid trailing digit', () => {
  const partial = defaultT9Engine.matchPinyinDigits('64');
  assert.equal(partial.matched, true);
  assert.ok(partial.syllables.includes('ni') || partial.syllables.includes('mi'));
  assert.ok(partial.hanziList.length > 0);

  const engine = createT9Engine({ ni: '你拟尼', hao: '好号' });
  const trimmed = engine.matchPinyinDigits('649');
  assert.equal(trimmed.digits, '64');
  assert.deepEqual(trimmed.syllables, ['ni']);
  assert.deepEqual(trimmed.hanziList, ['你', '拟', '尼']);
});

test('T9 English returns lowercase/uppercase candidates and key-1 punctuation', () => {
  assert.deepEqual(defaultT9Engine.getEnCharsForKey('2', false), ['a', 'b', 'c']);
  assert.deepEqual(defaultT9Engine.getEnCharsForKey('2', true), ['A', 'B', 'C']);
  assert.deepEqual(defaultT9Engine.getEnCharsForKey('7', false), ['p', 'q', 'r', 's']);
  assert.ok(defaultT9Engine.getEnCharsForKey('1', false).includes('.'));
});

test('keyboard architecture matches device classes (pill=9-key T9, others=classic QWERTY)', () => {
  const pillUx = fs.readFileSync(
    path.join(rootDir, 'variants', 'band-pill', 'components', 'InputMethod', 'InputMethod.ux'),
    'utf8'
  );
  assert.ok(pillUx.includes('t9Engine.js'));
  assert.ok(pillUx.includes('grid-key'));
  assert.equal(/class\s*=\s*"[^"]*\{\{/.test(pillUx), false, 'band-pill InputMethod has dynamic class');

  const proUx = fs.readFileSync(
    path.join(rootDir, 'src', 'components', 'InputMethod', 'InputMethod.ux'),
    'utf8'
  );
  assert.ok(proUx.includes('dicUtil.js'));
  assert.ok(proUx.includes('letterKeyboard'));
  assert.equal(/class\s*=\s*"[^"]*\{\{/.test(proUx), false, 'classic InputMethod has dynamic class');
});
