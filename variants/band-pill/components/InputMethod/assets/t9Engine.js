import { dict } from './dic.js';

export const T9_KEY_LETTERS = {
  '2': 'abc',
  '3': 'def',
  '4': 'ghi',
  '5': 'jkl',
  '6': 'mno',
  '7': 'pqrs',
  '8': 'tuv',
  '9': 'wxyz',
};

export const CN_QUICK_PUNCT = ['，', '。', '？', '！', '、', '：', '；', '（', '）'];
export const EN_KEY1_PUNCT = ['.', ',', '?', '!', '-', '_', ':', '@'];

const CHAR_TO_T9_DIGIT = (() => {
  const map = Object.create(null);
  const entries = Object.entries(T9_KEY_LETTERS);
  for (let i = 0; i < entries.length; i += 1) {
    const [digit, letters] = entries[i];
    for (let j = 0; j < letters.length; j += 1) {
      map[letters[j]] = digit;
    }
  }
  return map;
})();

export function wordToT9Digits(word) {
  const s = String(word || '').toLowerCase();
  let out = '';
  for (let i = 0; i < s.length; i += 1) {
    const d = CHAR_TO_T9_DIGIT[s[i]];
    if (!d) return '';
    out += d;
  }
  return out;
}

export function createT9Engine(pyDict = dict) {
  const entries = [];
  const prefixFallback = Object.create(null);

  const keys = Object.keys(pyDict || {});
  for (let i = 0; i < keys.length; i += 1) {
    const py = keys[i];
    const hz = pyDict[py];
    if (!hz || typeof hz !== 'string') continue;
    const digits = wordToT9Digits(py);
    if (!digits) continue;
    entries.push({ py, digits, score: hz.length });
    const first = py[0];
    if (!prefixFallback[first]) {
      prefixFallback[first] = hz;
    }
  }

  function getHanziForSyllable(syllable) {
    const s = String(syllable || '').toLowerCase();
    if (!s) return [];
    const exact = Object.prototype.hasOwnProperty.call(pyDict, s) ? pyDict[s] : '';
    if (exact) return exact.split('');
    if (s.length === 1 && prefixFallback[s]) {
      return prefixFallback[s].split('');
    }
    return [];
  }

  function matchPinyinDigits(rawDigits, maxSyllables = 6) {
    const digits = String(rawDigits || '').replace(/[^2-9]/g, '');
    if (!digits) {
      return {
        matched: false,
        digits: '',
        activeSyllable: '',
        syllables: [],
        hanziList: [],
      };
    }

    function queryFor(d) {
      const exactMatches = [];
      const prefixMatches = [];
      for (let i = 0; i < entries.length; i += 1) {
        const item = entries[i];
        if (item.digits === d) {
          exactMatches.push(item);
        } else if (item.digits.startsWith(d)) {
          prefixMatches.push(item);
        }
      }
      exactMatches.sort((a, b) => b.score - a.score || a.py.length - b.py.length);
      prefixMatches.sort(
        (a, b) => a.py.length - b.py.length || b.score - a.score
      );
      const merged = [...exactMatches, ...prefixMatches];
      const out = [];
      const seen = Object.create(null);
      for (let i = 0; i < merged.length && out.length < maxSyllables; i += 1) {
        if (!seen[merged[i].py]) {
          seen[merged[i].py] = true;
          out.push(merged[i].py);
        }
      }
      return out;
    }

    let resolvedDigits = digits;
    let syllables = queryFor(digits);

    if (syllables.length === 0) {
      for (let len = digits.length - 1; len >= 1; len -= 1) {
        const sub = digits.slice(0, len);
        const subMatch = queryFor(sub);
        if (subMatch.length > 0) {
          resolvedDigits = sub;
          syllables = subMatch;
          break;
        }
      }
    }

    if (syllables.length === 0 && digits.length === 1) {
      const letters = (T9_KEY_LETTERS[digits[0]] || '').split('');
      const fallbackSyl = letters.filter((ch) => prefixFallback[ch]);
      syllables = fallbackSyl;
    }

    const activeSyllable = syllables[0] || '';
    const hanziList = getHanziForSyllable(activeSyllable);

    return {
      matched: syllables.length > 0,
      digits: resolvedDigits,
      activeSyllable,
      syllables,
      hanziList,
    };
  }

  function getEnCharsForKey(key, uppercase = false) {
    const k = String(key || '');
    if (k === '1') return [...EN_KEY1_PUNCT];
    const letters = T9_KEY_LETTERS[k];
    if (!letters) return [];
    const str = uppercase ? letters.toUpperCase() : letters.toLowerCase();
    return str.split('');
  }

  return {
    matchPinyinDigits,
    getHanziForSyllable,
    getEnCharsForKey,
  };
}

export const defaultT9Engine = createT9Engine(dict);
