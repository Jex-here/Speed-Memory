(() => {
  const CASILLERO_VERSION = 3;
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
  const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

  const STANDARD_DECIMAL_LETTERS = {
    '0': 'r',
    '1': 't, d',
    '2': 'n, ñ',
    '3': 'm',
    '4': 'c, k, q',
    '5': 'l',
    '6': 's, z',
    '7': 'f',
    '8': 'ch, g, j',
    '9': 'p, b, v'
  };
  const DECIMAL_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const HEX_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F'];
  const CARD_SUITS = [
    { id: 'S', symbol: '\u2660', name: 'Picas' },
    { id: 'H', symbol: '\u2665', name: 'Corazones' },
    { id: 'D', symbol: '\u2666', name: 'Diamantes' },
    { id: 'C', symbol: '\u2663', name: 'Tréboles' }
  ];
  const CARD_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const ALL_CARDS_52 = [];
  CARD_SUITS.forEach((s) => CARD_RANKS.forEach((r) => ALL_CARDS_52.push(r + s.id)));
  const ALL_CARD_RANK_PAIRS = [];
  CARD_RANKS.forEach((r1) => CARD_RANKS.forEach((r2) => ALL_CARD_RANK_PAIRS.push(`${r1}|${r2}`)));
  const ALL_CARD_SUIT_PAIRS = [];
  CARD_SUITS.forEach((a) => CARD_SUITS.forEach((b) => ALL_CARD_SUIT_PAIRS.push(a.id + b.id)));
  const ALL_CARD_SUIT_TRIPLES = [];
  CARD_SUITS.forEach((a) =>
    CARD_SUITS.forEach((b) =>
      CARD_SUITS.forEach((c) => ALL_CARD_SUIT_TRIPLES.push(a.id + b.id + c.id))
    )
  );
  const ALL_CARD_SUIT_QUADS = [];
  CARD_SUITS.forEach((a) =>
    CARD_SUITS.forEach((b) =>
      CARD_SUITS.forEach((c) => CARD_SUITS.forEach((d) => ALL_CARD_SUIT_QUADS.push(a.id + b.id + c.id + d.id)))
    )
  );
  const DEFAULT_CARD_RANK_MAP = {
    A: '1',
    '2': '2',
    '3': '3',
    '4': '4',
    '5': '5',
    '6': '6',
    '7': '7',
    '8': '8',
    '9': '9',
    '10': '0',
    J: '10',
    Q: '11',
    K: '12'
  };
  const CARD_RANK_MAP_PRESETS = {
    ten0: { ...DEFAULT_CARD_RANK_MAP },
    ten0_11: {
      A: '1',
      '2': '2',
      '3': '3',
      '4': '4',
      '5': '5',
      '6': '6',
      '7': '7',
      '8': '8',
      '9': '9',
      '10': '0',
      J: '11',
      Q: '12',
      K: '13'
    },
    oneBased: {
      A: '1',
      '2': '2',
      '3': '3',
      '4': '4',
      '5': '5',
      '6': '6',
      '7': '7',
      '8': '8',
      '9': '9',
      '10': '10',
      J: '11',
      Q: '12',
      K: '13'
    },
    zeroBased: {
      A: '0',
      '2': '1',
      '3': '2',
      '4': '3',
      '5': '4',
      '6': '5',
      '7': '6',
      '8': '7',
      '9': '8',
      '10': '9',
      J: '10',
      Q: '11',
      K: '12'
    }
  };

  function isPlainObject(val) {
    if (val === null || typeof val !== 'object' || Array.isArray(val)) return false;
    if (Object.prototype.toString.call(val) !== '[object Object]') return false;
    const proto = Object.getPrototypeOf(val);
    if (proto === null) return true;
    const ctor = Object.prototype.hasOwnProperty.call(proto, 'constructor') && proto.constructor;
    return (
      typeof ctor === 'function' &&
      Function.prototype.toString.call(ctor) === Function.prototype.toString.call(Object)
    );
  }

  function hasDangerousKeys(obj, depth = 0) {
    if (obj === null || typeof obj !== 'object') return false;
    if (depth > 12) return true;
    if (Array.isArray(obj)) {
      return obj.some((item) => hasDangerousKeys(item, depth + 1));
    }
    if (!isPlainObject(obj)) return true;
    const keys = Object.getOwnPropertyNames(obj);
    for (let i = 0; i < keys.length; i++) {
      if (DANGEROUS_KEYS.has(keys[i])) return true;
      if (hasDangerousKeys(obj[keys[i]], depth + 1)) return true;
    }
    return false;
  }

  function generateBinaryCodes(bits) {
    const total = 1 << bits;
    const list = [];
    for (let i = 0; i < total; i++) {
      list.push(i.toString(2).padStart(bits, '0'));
    }
    return list;
  }

  function createEmptyCharSimpleMap(keys) {
    const map = {};
    keys.forEach((k) => {
      map[k] = '';
    });
    return map;
  }

  function createEmptyDecimalSimpleMap() {
    return createEmptyCharSimpleMap(DECIMAL_DIGITS);
  }

  function createEmptyHexSimpleMap() {
    return createEmptyCharSimpleMap(HEX_DIGITS);
  }

  function createDefaultDecimals() {
    return {
      mode: 'simple', // 'simple' | 'advanced'
      simpleLetters: createEmptyDecimalSimpleMap(),
      advancedOverrides: {}, // { '8': ['ch', 'j'] }
      words: {} // { '0': '...', '10': 'Toro', '85': 'chili', ... }
    };
  }

  function createDefaultHex() {
    return {
      mode: 'simple',
      simpleLetters: createEmptyHexSimpleMap(),
      advancedOverrides: {},
      words: {} // { '0': '...', '0A': '...', 'FFF': '...' }
    };
  }

  function createDefaultBinaries() {
    return {
      mode: 'simple',
      simpleNumbersByBits: { 2: {}, 3: {}, 4: {} },
      simpleLettersByBits: { 2: {}, 3: {}, 4: {} },
      wordsByBits: { 2: {}, 3: {}, 4: {} }
    };
  }

  function createDefaultCards() {
    return {
      words: {},
      pao: {},
      rankWords: {},
      rankPairWords: {},
      rankMap: { ...DEFAULT_CARD_RANK_MAP },
      suitBits: { S: '00', H: '01', D: '10', C: '11' },
      suitPairConsonants: {},
      suitTripleWords: {},
      suitQuadWords: {}
    };
  }

  function createDefaultData() {
    return {
      version: CASILLERO_VERSION,
      decimals: createDefaultDecimals(),
      binaries: createDefaultBinaries(),
      hex: createDefaultHex(),
      cards: createDefaultCards()
    };
  }

  // Normaliza texto conservando la ñ y eliminando tildes
  function normalizeLettersRaw(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/ñ/g, '__enie__')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/__enie__/g, 'ñ');
  }

  // Parsea atajos separados por comas (ej. "ch, j" -> ['ch', 'j'])
  function parseTokenList(str) {
    if (!str || typeof str !== 'string') return [];
    const seen = new Set();
    const out = [];
    str.split(',').forEach((part) => {
      const clean = normalizeLettersRaw(part).replace(/[^a-zñ]/g, '').slice(0, 6);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
      }
    });
    return out;
  }

  function formatTokenList(str) {
    return parseTokenList(str).join(', ');
  }

  function parseBinaryNumberList(str) {
    if (!str || typeof str !== 'string') return [];
    const seen = new Set();
    const out = [];
    str.split(',').forEach((part) => {
      const clean = part.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 4);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
      }
    });
    return out;
  }

  function formatBinaryNumberList(str) {
    return parseBinaryNumberList(str).join(', ');
  }

  function migrateSpaceSeparatedToCommas(str) {
    if (!str || typeof str !== 'string') return '';
    if (str.includes(',')) return formatTokenList(str);
    return parseTokenList(str.trim().split(/\s+/).join(',')).join(', ');
  }

  // Extrae consonantes fonéticas en español respetando 'ch', 'll' y dígrafos personalizados
  function extractPhoneticConsonants(word, customMultiTokens = []) {
    if (!word || typeof word !== 'string') return [];
    const normalized = normalizeLettersRaw(word);

    const multiSet = new Set(['ch', 'll']);
    customMultiTokens.forEach((tok) => {
      if (typeof tok === 'string' && tok.length >= 2) {
        multiSet.add(tok);
      }
    });
    const sortedMulti = Array.from(multiSet).sort((a, b) => b.length - a.length);

    const out = [];
    let i = 0;
    while (i < normalized.length) {
      let matched = null;
      for (let m = 0; m < sortedMulti.length; m++) {
        const tok = sortedMulti[m];
        if (normalized.startsWith(tok, i)) {
          matched = tok;
          break;
        }
      }
      if (matched) {
        out.push(matched);
        i += matched.length;
        continue;
      }

      if (normalized.startsWith('rr', i)) {
        out.push('r');
        i += 2;
        continue;
      }

      const ch = normalized[i];
      if (/^[a-zñ]$/.test(ch) && !/^[aeiouh]$/.test(ch)) {
        out.push(ch);
      }
      i += 1;
    }

    return out;
  }

  // --- VALIDACIÓN ESTRICTA PARA IMPORTACIONES (ADMITE FORMATO COMPACTO Y COMPLETO) ---
  function validateDecimalsPayload(raw) {
    if (!isPlainObject(raw) || hasDangerousKeys(raw)) return null;

    const mode = raw.mode === undefined ? 'simple' : raw.mode;
    if (mode !== 'simple' && mode !== 'advanced') return null;

    const cleanSimple = createEmptyDecimalSimpleMap();
    if (raw.simpleLetters !== undefined) {
      if (!isPlainObject(raw.simpleLetters)) return null;
      const simpleKeys = Object.keys(raw.simpleLetters);
      for (let i = 0; i < simpleKeys.length; i++) {
        const k = simpleKeys[i];
        if (!/^[0-9]$/.test(k)) return null;
        const val = raw.simpleLetters[k];
        if (typeof val !== 'string' || val.length > 60) return null;
        cleanSimple[k] = formatTokenList(val);
      }
    }

    const cleanOverrides = {};
    if (raw.advancedOverrides !== undefined) {
      if (!isPlainObject(raw.advancedOverrides)) return null;
      const ovKeys = Object.keys(raw.advancedOverrides);
      for (let i = 0; i < ovKeys.length; i++) {
        const k = ovKeys[i];
        if (!/^[0-9]$/.test(k)) return null;
        const arr = raw.advancedOverrides[k];
        if (!Array.isArray(arr) || arr.length > 12) return null;
        const tokens = [];
        const seen = new Set();
        for (let j = 0; j < arr.length; j++) {
          if (typeof arr[j] !== 'string' || arr[j].length > 12) return null;
          const parsed = parseTokenList(arr[j]);
          parsed.forEach((tok) => {
            if (!seen.has(tok)) {
              seen.add(tok);
              tokens.push(tok);
            }
          });
        }
        if (tokens.length > 0) cleanOverrides[k] = tokens;
      }
    }

    const cleanWords = {};
    if (raw.words !== undefined) {
      if (!isPlainObject(raw.words)) return null;
      const wordKeys = Object.keys(raw.words);
      if (wordKeys.length > 1110) return null;
      for (let i = 0; i < wordKeys.length; i++) {
        const code = wordKeys[i];
        if (!/^\d{1,3}$/.test(code)) return null;
        const w = raw.words[code];
        if (typeof w !== 'string' || w.length > 60) return null;
        if (w.trim()) cleanWords[code] = w.trim();
      }
    }

    return {
      mode,
      simpleLetters: cleanSimple,
      advancedOverrides: cleanOverrides,
      words: cleanWords
    };
  }

  function validateBinariesPayload(raw) {
    if (!isPlainObject(raw) || hasDangerousKeys(raw)) return null;

    const mode = raw.mode === undefined ? 'simple' : raw.mode;
    if (mode !== 'simple' && mode !== 'advanced') return null;

    const clean = createDefaultBinaries();
    clean.mode = mode;

    const validBits = ['2', '3', '4'];
    if (raw.simpleNumbersByBits !== undefined) {
      if (!isPlainObject(raw.simpleNumbersByBits)) return null;
      for (const key of Object.keys(raw.simpleNumbersByBits)) {
        if (!validBits.includes(key)) return null;
        const map = raw.simpleNumbersByBits[key];
        if (!isPlainObject(map)) return null;
        const bits = Number(key);
        const binRegex = new RegExp(`^[01]{${bits}}$`);
        for (const [code, val] of Object.entries(map)) {
          if (!binRegex.test(code) || typeof val !== 'string' || val.length > 40) return null;
          const formatted = formatBinaryNumberList(val);
          if (formatted) clean.simpleNumbersByBits[bits][code] = formatted;
        }
      }
    }

    if (raw.simpleLettersByBits !== undefined) {
      if (!isPlainObject(raw.simpleLettersByBits)) return null;
      for (const key of Object.keys(raw.simpleLettersByBits)) {
        if (!validBits.includes(key) && key !== '5') return null;
        if (!validBits.includes(key)) continue;
        const map = raw.simpleLettersByBits[key];
        if (!isPlainObject(map)) return null;
        const bits = Number(key);
        const binRegex = new RegExp(`^[01]{${bits}}$`);
        for (const [code, val] of Object.entries(map)) {
          if (!binRegex.test(code) || typeof val !== 'string' || val.length > 40) return null;
          if (/^[0-9,\s]+$/.test(val) && !clean.simpleNumbersByBits[bits][code]) {
            const numFmt = formatBinaryNumberList(val);
            if (numFmt) clean.simpleNumbersByBits[bits][code] = numFmt;
          } else {
            const formatted = formatTokenList(val);
            if (formatted) clean.simpleLettersByBits[bits][code] = formatted;
          }
        }
      }
    }

    if (raw.wordsByBits !== undefined) {
      if (!isPlainObject(raw.wordsByBits)) return null;
      for (const key of Object.keys(raw.wordsByBits)) {
        if (!validBits.includes(key) && key !== '5') return null;
        if (!validBits.includes(key)) continue;
        const map = raw.wordsByBits[key];
        if (!isPlainObject(map)) return null;
        const bits = Number(key);
        const binWordRegex = new RegExp(`^([01]{${bits}}|[01]{${bits * 2}}|[01]{${bits * 3}})$`);
        for (const [code, val] of Object.entries(map)) {
          if (!binWordRegex.test(code) || typeof val !== 'string' || val.length > 60) return null;
          if (val.trim()) clean.wordsByBits[bits][code] = val.trim();
        }
      }
    }

    return clean;
  }

  function validateHexPayload(raw) {
    if (!isPlainObject(raw) || hasDangerousKeys(raw)) return null;

    const mode = raw.mode === undefined ? 'simple' : raw.mode;
    if (mode !== 'simple' && mode !== 'advanced') return null;

    const cleanSimple = createEmptyHexSimpleMap();
    if (raw.simpleLetters !== undefined) {
      if (!isPlainObject(raw.simpleLetters)) return null;
      const simpleKeys = Object.keys(raw.simpleLetters);
      for (let i = 0; i < simpleKeys.length; i++) {
        const rawKey = simpleKeys[i];
        const k = rawKey.toUpperCase();
        if (!/^[0-9A-F]$/.test(k)) return null;
        const val = raw.simpleLetters[rawKey];
        if (typeof val !== 'string' || val.length > 60) return null;
        cleanSimple[k] = formatTokenList(val);
      }
    }

    const cleanOverrides = {};
    if (raw.advancedOverrides !== undefined) {
      if (!isPlainObject(raw.advancedOverrides)) return null;
      const ovKeys = Object.keys(raw.advancedOverrides);
      for (let i = 0; i < ovKeys.length; i++) {
        const rawKey = ovKeys[i];
        const k = rawKey.toUpperCase();
        if (!/^[0-9A-F]$/.test(k)) return null;
        const arr = raw.advancedOverrides[rawKey];
        if (!Array.isArray(arr) || arr.length > 12) return null;
        const tokens = [];
        const seen = new Set();
        for (let j = 0; j < arr.length; j++) {
          if (typeof arr[j] !== 'string' || arr[j].length > 12) return null;
          const parsed = parseTokenList(arr[j]);
          parsed.forEach((tok) => {
            if (!seen.has(tok)) {
              seen.add(tok);
              tokens.push(tok);
            }
          });
        }
        if (tokens.length > 0) cleanOverrides[k] = tokens;
      }
    }

    const cleanWords = {};
    if (raw.words !== undefined) {
      if (!isPlainObject(raw.words)) return null;
      const wordKeys = Object.keys(raw.words);
      if (wordKeys.length > 4500) return null;
      for (let i = 0; i < wordKeys.length; i++) {
        const rawCode = wordKeys[i];
        const code = rawCode.toUpperCase();
        if (!/^[0-9A-F]{1,3}$/.test(code)) return null;
        const w = raw.words[rawCode];
        if (typeof w !== 'string' || w.length > 60) return null;
        if (w.trim()) cleanWords[code] = w.trim();
      }
    }

    return {
      mode,
      simpleLetters: cleanSimple,
      advancedOverrides: cleanOverrides,
      words: cleanWords
    };
  }

  function sanitizeCardsWordMap(rawMap, validKeySet, maxLen = 60) {
    const out = {};
    if (!isPlainObject(rawMap)) return out;
    Object.entries(rawMap).forEach(([k, v]) => {
      if (validKeySet.has(k) && typeof v === 'string' && v.trim()) {
        out[k] = v.trim().slice(0, maxLen);
      }
    });
    return out;
  }

  const VALID_CARDS_SET = new Set(ALL_CARDS_52);
  const VALID_CARD_RANKS_SET = new Set(CARD_RANKS);
  const VALID_CARD_RANK_PAIRS_SET = new Set(ALL_CARD_RANK_PAIRS);
  const VALID_CARD_SUIT_PAIRS_SET = new Set(ALL_CARD_SUIT_PAIRS);
  const VALID_CARD_SUIT_TRIPLES_SET = new Set(ALL_CARD_SUIT_TRIPLES);
  const VALID_CARD_SUIT_QUADS_SET = new Set(ALL_CARD_SUIT_QUADS);

  function validateCardsPayload(raw) {
    if (!isPlainObject(raw) || hasDangerousKeys(raw)) return null;
    const res = createDefaultCards();
    res.words = sanitizeCardsWordMap(raw.words, VALID_CARDS_SET);
    res.rankWords = sanitizeCardsWordMap(raw.rankWords, VALID_CARD_RANKS_SET);
    res.rankPairWords = sanitizeCardsWordMap(raw.rankPairWords, VALID_CARD_RANK_PAIRS_SET);
    if (isPlainObject(raw.rankMap)) {
      CARD_RANKS.forEach((r) => {
        if (typeof raw.rankMap[r] === 'string') {
          const clean = raw.rankMap[r].trim().toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 4);
          res.rankMap[r] = clean;
        }
      });
    }
    res.suitPairConsonants = sanitizeCardsWordMap(raw.suitPairConsonants, VALID_CARD_SUIT_PAIRS_SET, 12);
    res.suitTripleWords = sanitizeCardsWordMap(raw.suitTripleWords, VALID_CARD_SUIT_TRIPLES_SET);
    res.suitQuadWords = sanitizeCardsWordMap(raw.suitQuadWords, VALID_CARD_SUIT_QUADS_SET);
    if (isPlainObject(raw.suitBits)) {
      CARD_SUITS.forEach((s) => {
        const v = raw.suitBits[s.id];
        if (typeof v === 'string' && /^[01]{2}$/.test(v.trim())) {
          res.suitBits[s.id] = v.trim();
        }
      });
    }
    if (isPlainObject(raw.pao)) {
      Object.entries(raw.pao).forEach(([cid, entry]) => {
        if (!VALID_CARDS_SET.has(cid) || !isPlainObject(entry)) return;
        const p = typeof entry.p === 'string' ? entry.p.trim().slice(0, 40) : '';
        const a = typeof entry.a === 'string' ? entry.a.trim().slice(0, 40) : '';
        const o = typeof entry.o === 'string' ? entry.o.trim().slice(0, 40) : '';
        if (p || a || o) res.pao[cid] = { p, a, o };
      });
    }
    return res;
  }

  // Valida el objeto completo de casillero dentro de una copia de seguridad general
  function validateFullCasillero(raw) {
    if (!isPlainObject(raw) || hasDangerousKeys(raw)) return null;
    if (raw.version !== CASILLERO_VERSION) return null;

    const decimals =
      raw.decimals !== undefined ? validateDecimalsPayload(raw.decimals) : createDefaultDecimals();
    if (!decimals) return null;

    const binaries =
      raw.binaries !== undefined ? validateBinariesPayload(raw.binaries) : createDefaultBinaries();
    if (!binaries) return null;

    const hex = raw.hex !== undefined ? validateHexPayload(raw.hex) : createDefaultHex();
    if (!hex) return null;

    const cards = raw.cards !== undefined ? validateCardsPayload(raw.cards) : createDefaultCards();
    if (!cards) return null;

    return {
      version: CASILLERO_VERSION,
      decimals,
      binaries,
      hex,
      cards
    };
  }

  // --- COMPACTACIÓN PARA EXPORTACIÓN (OMITE VALORES VACÍOS O POR DEFECTO) ---
  function compactDecimalsForExport(dec) {
    if (!dec || typeof dec !== 'object') return null;
    const out = {};
    if (dec.mode === 'advanced') out.mode = 'advanced';

    const nonEmptySimple = {};
    Object.entries(dec.simpleLetters || {}).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) nonEmptySimple[k] = v.trim();
    });
    if (Object.keys(nonEmptySimple).length > 0) out.simpleLetters = nonEmptySimple;

    const nonEmptyOverrides = {};
    Object.entries(dec.advancedOverrides || {}).forEach(([k, arr]) => {
      if (Array.isArray(arr) && arr.length > 0) nonEmptyOverrides[k] = [...arr];
    });
    if (Object.keys(nonEmptyOverrides).length > 0) out.advancedOverrides = nonEmptyOverrides;

    const nonEmptyWords = {};
    Object.entries(dec.words || {}).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) nonEmptyWords[k] = v.trim();
    });
    if (Object.keys(nonEmptyWords).length > 0) out.words = nonEmptyWords;

    return Object.keys(out).length > 0 ? out : null;
  }

  function compactBinariesForExport(bin) {
    if (!bin || typeof bin !== 'object') return null;
    const out = {};
    if (bin.mode === 'advanced') out.mode = 'advanced';

    const nonEmptyNums = {};
    Object.entries(bin.simpleNumbersByBits || {}).forEach(([b, map]) => {
      const cleaned = {};
      Object.entries(map || {}).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) cleaned[k] = v.trim();
      });
      if (Object.keys(cleaned).length > 0) nonEmptyNums[b] = cleaned;
    });
    if (Object.keys(nonEmptyNums).length > 0) out.simpleNumbersByBits = nonEmptyNums;

    const nonEmptySimple = {};
    Object.entries(bin.simpleLettersByBits || {}).forEach(([b, map]) => {
      const cleaned = {};
      Object.entries(map || {}).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) cleaned[k] = v.trim();
      });
      if (Object.keys(cleaned).length > 0) nonEmptySimple[b] = cleaned;
    });
    if (Object.keys(nonEmptySimple).length > 0) out.simpleLettersByBits = nonEmptySimple;

    const nonEmptyWords = {};
    Object.entries(bin.wordsByBits || {}).forEach(([b, map]) => {
      const cleaned = {};
      Object.entries(map || {}).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) cleaned[k] = v.trim();
      });
      if (Object.keys(cleaned).length > 0) nonEmptyWords[b] = cleaned;
    });
    if (Object.keys(nonEmptyWords).length > 0) out.wordsByBits = nonEmptyWords;

    return Object.keys(out).length > 0 ? out : null;
  }

  function compactCardsForExport(cards) {
    if (!cards || typeof cards !== 'object') return null;
    const out = {};
    const copyNonEmpty = (src) => {
      const m = {};
      Object.entries(src || {}).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) m[k] = v.trim();
      });
      return m;
    };
    const words = copyNonEmpty(cards.words);
    if (Object.keys(words).length > 0) out.words = words;
    const rankWords = copyNonEmpty(cards.rankWords);
    if (Object.keys(rankWords).length > 0) out.rankWords = rankWords;
    const rankPairWords = copyNonEmpty(cards.rankPairWords);
    if (Object.keys(rankPairWords).length > 0) out.rankPairWords = rankPairWords;
    const suitPairConsonants = copyNonEmpty(cards.suitPairConsonants);
    if (Object.keys(suitPairConsonants).length > 0) out.suitPairConsonants = suitPairConsonants;
    const suitTripleWords = copyNonEmpty(cards.suitTripleWords);
    if (Object.keys(suitTripleWords).length > 0) out.suitTripleWords = suitTripleWords;
    const suitQuadWords = copyNonEmpty(cards.suitQuadWords);
    if (Object.keys(suitQuadWords).length > 0) out.suitQuadWords = suitQuadWords;

    const rankMapDiff = {};
    CARD_RANKS.forEach((r) => {
      if (cards.rankMap && r in cards.rankMap && cards.rankMap[r] !== DEFAULT_CARD_RANK_MAP[r]) {
        rankMapDiff[r] = cards.rankMap[r];
      }
    });
    if (Object.keys(rankMapDiff).length > 0) out.rankMap = rankMapDiff;

    const defBits = { S: '00', H: '01', D: '10', C: '11' };
    const bitsDiff = {};
    CARD_SUITS.forEach((s) => {
      if (cards.suitBits?.[s.id] && cards.suitBits[s.id] !== defBits[s.id]) {
        bitsDiff[s.id] = cards.suitBits[s.id];
      }
    });
    if (Object.keys(bitsDiff).length > 0) out.suitBits = bitsDiff;

    const paoOut = {};
    Object.entries(cards.pao || {}).forEach(([cid, e]) => {
      if (!e || typeof e !== 'object') return;
      const item = {};
      if (typeof e.p === 'string' && e.p.trim()) item.p = e.p.trim();
      if (typeof e.a === 'string' && e.a.trim()) item.a = e.a.trim();
      if (typeof e.o === 'string' && e.o.trim()) item.o = e.o.trim();
      if (Object.keys(item).length > 0) paoOut[cid] = item;
    });
    if (Object.keys(paoOut).length > 0) out.pao = paoOut;

    return Object.keys(out).length > 0 ? out : null;
  }

  function getExportData() {
    const out = { version: CASILLERO_VERSION };
    const dec = compactDecimalsForExport(data.decimals);
    const bin = compactBinariesForExport(data.binaries);
    const hex = compactDecimalsForExport(data.hex);
    const cards = compactCardsForExport(data.cards);
    if (dec) out.decimals = dec;
    if (bin) out.binaries = bin;
    if (hex) out.hex = hex;
    if (cards) out.cards = cards;
    return dec || bin || hex || cards ? out : null;
  }

  // Migración solo para datos locales propios guardados en IndexedDB
  function loadLocalStorageData(saved) {
    const base = createDefaultData();
    if (!isPlainObject(saved)) return base;

    if (saved.version === 2 || saved.version === 3) {
      const needsCommaMigration = saved.version === 2;
      if (isPlainObject(saved.decimals)) {
        if (saved.decimals.mode === 'simple' || saved.decimals.mode === 'advanced') {
          base.decimals.mode = saved.decimals.mode;
        }
        if (isPlainObject(saved.decimals.simpleLetters)) {
          for (let d = 0; d <= 9; d++) {
            const k = String(d);
            if (typeof saved.decimals.simpleLetters[k] === 'string') {
              base.decimals.simpleLetters[k] = needsCommaMigration
                ? migrateSpaceSeparatedToCommas(saved.decimals.simpleLetters[k])
                : saved.decimals.simpleLetters[k];
            }
          }
        }
        if (isPlainObject(saved.decimals.advancedOverrides)) {
          for (let d = 0; d <= 9; d++) {
            const k = String(d);
            const rawOv = saved.decimals.advancedOverrides[k];
            if (Array.isArray(rawOv)) {
              const cleaned = parseTokenList(rawOv.join(','));
              if (cleaned.length > 0) base.decimals.advancedOverrides[k] = cleaned;
            }
          }
        }
        if (isPlainObject(saved.decimals.words)) {
          Object.entries(saved.decimals.words).forEach(([code, w]) => {
            if (/^\d{1,3}$/.test(code) && typeof w === 'string' && w.trim()) {
              base.decimals.words[code] = w.trim().slice(0, 60);
            }
          });
        }
      }
      if (isPlainObject(saved.binaries)) {
        if (saved.binaries.mode === 'simple' || saved.binaries.mode === 'advanced') {
          base.binaries.mode = saved.binaries.mode;
        }
        [2, 3, 4].forEach((b) => {
          const binRegex = new RegExp(`^[01]{${b}}$`);
          const binWordRegex = new RegExp(`^([01]{${b}}|[01]{${b * 2}}|[01]{${b * 3}})$`);
          if (isPlainObject(saved.binaries.simpleNumbersByBits?.[b])) {
            const dstNums = {};
            Object.entries(saved.binaries.simpleNumbersByBits[b]).forEach(([k, v]) => {
              if (binRegex.test(k) && typeof v === 'string') {
                const formatted = formatBinaryNumberList(v);
                if (formatted) dstNums[k] = formatted;
              }
            });
            base.binaries.simpleNumbersByBits[b] = dstNums;
          }
          if (isPlainObject(saved.binaries.simpleLettersByBits?.[b])) {
            const dst = {};
            Object.entries(saved.binaries.simpleLettersByBits[b]).forEach(([k, v]) => {
              if (binRegex.test(k) && typeof v === 'string') {
                if (/^[0-9,\s]+$/.test(v) && !base.binaries.simpleNumbersByBits[b][k]) {
                  const numFmt = formatBinaryNumberList(v);
                  if (numFmt) base.binaries.simpleNumbersByBits[b][k] = numFmt;
                } else {
                  const formatted = needsCommaMigration
                    ? migrateSpaceSeparatedToCommas(v)
                    : formatTokenList(v);
                  if (formatted) dst[k] = formatted;
                }
              }
            });
            base.binaries.simpleLettersByBits[b] = dst;
          }
          if (isPlainObject(saved.binaries.wordsByBits?.[b])) {
            const dstWords = {};
            Object.entries(saved.binaries.wordsByBits[b]).forEach(([k, v]) => {
              if (binWordRegex.test(k) && typeof v === 'string' && v.trim()) {
                dstWords[k] = v.trim().slice(0, 60);
              }
            });
            base.binaries.wordsByBits[b] = dstWords;
          }
        });
      }
      if (isPlainObject(saved.hex)) {
        if (saved.hex.mode === 'simple' || saved.hex.mode === 'advanced') {
          base.hex.mode = saved.hex.mode;
        }
        if (isPlainObject(saved.hex.simpleLetters)) {
          Object.entries(saved.hex.simpleLetters).forEach(([rawKey, val]) => {
            const k = rawKey.toUpperCase();
            if (/^[0-9A-F]$/.test(k) && typeof val === 'string') {
              base.hex.simpleLetters[k] = formatTokenList(val);
            }
          });
        }
        if (isPlainObject(saved.hex.advancedOverrides)) {
          Object.entries(saved.hex.advancedOverrides).forEach(([rawKey, rawOv]) => {
            const k = rawKey.toUpperCase();
            if (/^[0-9A-F]$/.test(k) && Array.isArray(rawOv)) {
              const cleaned = parseTokenList(rawOv.join(','));
              if (cleaned.length > 0) base.hex.advancedOverrides[k] = cleaned;
            }
          });
        }
        if (isPlainObject(saved.hex.words)) {
          Object.entries(saved.hex.words).forEach(([rawCode, w]) => {
            const code = rawCode.toUpperCase();
            if (/^[0-9A-F]{1,3}$/.test(code) && typeof w === 'string' && w.trim()) {
              base.hex.words[code] = w.trim().slice(0, 60);
            }
          });
        }
      }
      if (isPlainObject(saved.cards)) {
        const validCards = validateCardsPayload(saved.cards);
        if (validCards) base.cards = validCards;
      }
      return base;
    }

    return base;
  }

  let data = createDefaultData();
  let saveTimer = null;
  let clearAllConfirmTimer = null;
  let derivedUpdateTimer = null;

  const ui = {
    open: false,
    discipline: 'decimals',
    binaryBits: 3,
    decimalSubview: '2', // '1' (0-9) | '2' (00-99) | '3' (000-999)
    binarySubview: '2', // '1' (1 fila) | '2' (2 filas) | '3' (3 filas)
    hexSubview: '2', // '1' (0-F) | '2' (00-FF) | '3' (000-FFF)
    binaryRenderLimit: 256,
    hexRenderLimit: 256,
    filter: 'all', // 'all' | 'filled' | 'empty'
    search: '',
    editingChipDigit: null,
    confirmClearAll: false,
    importError: '',
    cardsTab: 'cards', // 'cards' | 'pao' | 'ranks' | 'suits'
    cardsRankMode: '13', // '13' | '169'
    cardsRankFilter: 'A',
    cardsSuitMode: '256', // '4' | '16' | '64' | '256'
    cardsQuadFilter: '',
    cardsSearch: '',
    cardsDeriveOpen: false,
    cardsDeriveSource: 'bin4x2',
    cardsDeriveOverwrite: 'empty',
    cardsDeriveMsg: '',
    cardsConfirmClear: false
  };

  const els = {
    modal: document.getElementById('casillero-modal'),
    btnClose: document.getElementById('btn-close-casillero'),
    discBtns: document.querySelectorAll('.cas-disc-btn'),
    numSysBar: document.getElementById('cas-num-sys-bar'),
    numSysBtns: document.querySelectorAll('.cas-num-sys-btn'),
    modeBtns: document.querySelectorAll('.cas-mode-btn'),
    binBitsBar: document.getElementById('cas-bin-bits-bar'),
    binBitsBtns: document.querySelectorAll('.cas-bits-btn'),

    // Vista Simple
    viewSimple: document.getElementById('cas-view-simple'),
    simpleSubtitle: document.getElementById('cas-simple-subtitle'),
    btnSimpleDefault: document.getElementById('btn-cas-simple-default'),
    btnSimpleClear: document.getElementById('btn-cas-simple-clear'),
    simpleWarning: document.getElementById('cas-simple-warning'),
    simpleGrid: document.getElementById('cas-simple-grid'),

    // Vista Avanzada
    viewAdvanced: document.getElementById('cas-view-advanced'),
    subviewTabs: document.getElementById('cas-subview-tabs'),
    searchInput: document.getElementById('cas-search-input'),
    btnSearchClear: document.getElementById('btn-cas-search-clear'),
    btnCasExport: document.getElementById('btn-cas-export'),
    btnCasImport: document.getElementById('btn-cas-import'),
    btnImportDecimals: document.getElementById('btn-cas-import-decimals'),
    inputCasImport: document.getElementById('input-cas-import'),
    clearSlot: document.getElementById('cas-clear-slot'),
    filterBtns: document.querySelectorAll('.cas-filter-btn'),
    derivedBar: document.getElementById('cas-derived-bar'),
    advWarning: document.getElementById('cas-adv-warning'),
    advancedGrid: document.getElementById('cas-advanced-grid'),

    // Vista Cartas
    cardsSubbar: document.getElementById('cas-cards-subbar'),
    cardsTabBtns: document.querySelectorAll('.cas-cards-tab-btn'),
    cardsSubmode: document.getElementById('cas-cards-submode'),
    viewCards: document.getElementById('cas-view-cards'),
    cardsSearchInput: document.getElementById('cas-cards-search'),
    btnCardsSearchClear: document.getElementById('btn-cas-cards-search-clear'),
    cardsStatus: document.getElementById('cas-cards-status'),
    btnCardsExport: document.getElementById('btn-cas-cards-export'),
    btnCardsImport: document.getElementById('btn-cas-cards-import'),
    inputCardsImport: document.getElementById('input-cas-cards-import'),
    btnCardsClear: document.getElementById('btn-cas-cards-clear'),
    btnCardsDerive: document.getElementById('btn-cas-cards-derive'),
    cardsDeriveDrawer: document.getElementById('cas-cards-derive-drawer'),
    cardsContent: document.getElementById('cas-cards-content')
  };

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      window.SpeedMemoryDB.set('casillero', data);
    }, 180);
  }

  async function saveNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    await window.SpeedMemoryDB.set('casillero', data);
  }

  function scheduleDerivedUpdate() {
    if (derivedUpdateTimer) clearTimeout(derivedUpdateTimer);
    derivedUpdateTimer = setTimeout(() => {
      derivedUpdateTimer = null;
      updateAdvancedDerivedAndConflicts();
    }, 120);
  }

  function resetClearAllConfirm() {
    if (clearAllConfirmTimer) {
      clearTimeout(clearAllConfirmTimer);
      clearAllConfirmTimer = null;
    }
    ui.confirmClearAll = false;
  }

  function getCurrentMode(disc = ui.discipline) {
    return data[disc]?.mode === 'advanced' ? 'advanced' : 'simple';
  }

  function updateSearchClearButton() {
    if (!els.btnSearchClear) return;
    els.btnSearchClear.classList.toggle('hidden', ui.search.length === 0);
  }

  // --- ANÁLISIS DE ATAJOS Y CONFLICTOS ---
  function analyzeTokenMap(source, codes, parserFn) {
    const tokenToTargets = new Map();
    const targetToTokens = new Map();

    codes.forEach((code) => {
      const tokens = parserFn(source[code] || '');
      targetToTokens.set(code, tokens);
      tokens.forEach((tok) => {
        if (!tokenToTargets.has(tok)) tokenToTargets.set(tok, new Set());
        tokenToTargets.get(tok).add(code);
      });
    });

    const lookup = {};
    const conflictTokens = new Map();
    const conflictTargets = new Map();

    tokenToTargets.forEach((targetsSet, tok) => {
      const targets = Array.from(targetsSet);
      if (targets.length === 1) {
        lookup[tok] = targets[0];
      } else if (targets.length > 1) {
        conflictTokens.set(tok, targets);
        targets.forEach((t) => {
          if (!conflictTargets.has(t)) conflictTargets.set(t, []);
          conflictTargets.get(t).push(tok);
        });
      }
    });

    return { lookup, targetToTokens, conflictTokens, conflictTargets };
  }

  function analyzeSimpleMap(disc, bits = 3) {
    if (disc === 'decimals') {
      return analyzeTokenMap(
        data.decimals.simpleLetters,
        DECIMAL_DIGITS,
        parseTokenList
      );
    }
    if (disc === 'hex') {
      return analyzeTokenMap(
        data.hex.simpleLetters,
        HEX_DIGITS,
        parseTokenList
      );
    }
    const codes = generateBinaryCodes(bits);
    const numRes = analyzeTokenMap(
      data.binaries.simpleNumbersByBits?.[bits] || {},
      codes,
      parseBinaryNumberList
    );
    const letRes = analyzeTokenMap(
      data.binaries.simpleLettersByBits?.[bits] || {},
      codes,
      parseTokenList
    );
    const lookup = { ...numRes.lookup, ...letRes.lookup };
    const conflictTokens = new Map([...numRes.conflictTokens, ...letRes.conflictTokens]);
    const conflictTargets = new Map();
    codes.forEach((c) => {
      const nDup = numRes.conflictTargets.get(c) || [];
      const lDup = letRes.conflictTargets.get(c) || [];
      if (nDup.length > 0 || lDup.length > 0) {
        conflictTargets.set(c, [...nDup, ...lDup]);
      }
    });
    return {
      lookup,
      numLookup: numRes.lookup,
      letterLookup: letRes.lookup,
      conflictTokens,
      conflictTargets
    };
  }

  function analyzeAdvancedCharSystem(discData, validCodeRegex, digitKeys) {
    const words = discData?.words || {};
    const overrides = discData?.advancedOverrides || {};

    const customMultiTokens = [];
    Object.values(overrides).forEach((arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((tok) => {
        if (tok.length >= 2) customMultiTokens.push(tok);
      });
    });

    const deducedByDigit = new Map();
    const codeTokenPairs = new Map();

    digitKeys.forEach((k) => deducedByDigit.set(k, new Set()));

    Object.entries(words).forEach(([code, rawWord]) => {
      if (!rawWord || !rawWord.trim()) return;
      if (!validCodeRegex.test(code)) return;

      const tokens = extractPhoneticConsonants(rawWord, customMultiTokens);
      const limit = Math.min(code.length, tokens.length);
      const pairs = [];

      for (let i = 0; i < limit; i++) {
        const digit = code[i];
        const tok = tokens[i];
        pairs.push({ token: tok, digit });
        if (deducedByDigit.has(digit)) {
          deducedByDigit.get(digit).add(tok);
        }
      }

      if (pairs.length > 0) {
        codeTokenPairs.set(code, pairs);
      }
    });

    const digitToTokens = new Map();
    const tokenToDigits = new Map();

    digitKeys.forEach((digit) => {
      const hasOverride = Array.isArray(overrides[digit]) && overrides[digit].length > 0;
      const list = hasOverride
        ? overrides[digit]
        : Array.from(deducedByDigit.get(digit) || []);
      digitToTokens.set(digit, list);

      list.forEach((tok) => {
        if (!tokenToDigits.has(tok)) tokenToDigits.set(tok, new Set());
        tokenToDigits.get(tok).add(digit);
      });
    });

    const lookup = {};
    const conflictTokens = new Map();

    tokenToDigits.forEach((digitsSet, tok) => {
      const digits = Array.from(digitsSet).sort();
      if (digits.length === 1) {
        lookup[tok] = digits[0];
      } else if (digits.length > 1) {
        conflictTokens.set(tok, digits);
      }
    });

    const conflictCodes = new Map();
    codeTokenPairs.forEach((pairs, code) => {
      const seenTokens = new Set();
      const reasons = [];
      pairs.forEach(({ token, digit }) => {
        if (seenTokens.has(token)) return;
        if (conflictTokens.has(token)) {
          seenTokens.add(token);
          reasons.push({ token, digits: conflictTokens.get(token) });
        } else {
          const assignedSet = tokenToDigits.get(token);
          if (assignedSet && !assignedSet.has(digit)) {
            seenTokens.add(token);
            const allDigits = Array.from(new Set([...assignedSet, digit])).sort();
            reasons.push({ token, digits: allDigits });
          }
        }
      });
      if (reasons.length > 0) {
        conflictCodes.set(code, reasons);
      }
    });

    return { lookup, digitToTokens, conflictTokens, conflictCodes };
  }

  function analyzeAdvancedDecimals() {
    return analyzeAdvancedCharSystem(data.decimals, /^\d{1,3}$/, DECIMAL_DIGITS);
  }

  function analyzeAdvancedHex() {
    return analyzeAdvancedCharSystem(data.hex, /^[0-9A-F]{1,3}$/, HEX_DIGITS);
  }

  function analyzeAdvancedBinaries(bits = 3) {
    const words = data.binaries.wordsByBits[bits] || {};
    const baseCodes = generateBinaryCodes(bits);

    const deducedByChunk = new Map();
    const codeTokenPairs = new Map();
    baseCodes.forEach((c) => deducedByChunk.set(c, new Set()));

    Object.entries(words).forEach(([code, rawWord]) => {
      if (!rawWord || !rawWord.trim()) return;
      if (code.length !== bits && code.length !== bits * 2 && code.length !== bits * 3) return;
      if (!/^[01]+$/.test(code)) return;

      const tokens = extractPhoneticConsonants(rawWord);
      const chunks = [];
      for (let i = 0; i < code.length; i += bits) {
        chunks.push(code.slice(i, i + bits));
      }
      const limit = Math.min(chunks.length, tokens.length);
      const pairs = [];

      for (let i = 0; i < limit; i++) {
        const chunk = chunks[i];
        const tok = tokens[i];
        pairs.push({ token: tok, digit: chunk });
        if (deducedByChunk.has(chunk)) {
          deducedByChunk.get(chunk).add(tok);
        }
      }
      if (pairs.length > 0) {
        codeTokenPairs.set(code, pairs);
      }
    });

    const chunkToTokens = new Map();
    const tokenToChunks = new Map();
    baseCodes.forEach((c) => {
      const toks = Array.from(deducedByChunk.get(c) || []);
      chunkToTokens.set(c, toks);
      toks.forEach((tok) => {
        if (!tokenToChunks.has(tok)) tokenToChunks.set(tok, new Set());
        tokenToChunks.get(tok).add(c);
      });
    });

    const lookup = {};
    const conflictTokens = new Map();
    tokenToChunks.forEach((set, tok) => {
      const list = Array.from(set).sort();
      if (list.length === 1) {
        lookup[tok] = list[0];
      } else if (list.length > 1) {
        conflictTokens.set(tok, list);
      }
    });

    const conflictCodes = new Map();
    codeTokenPairs.forEach((pairs, code) => {
      const seen = new Set();
      const reasons = [];
      pairs.forEach(({ token, digit }) => {
        if (seen.has(token)) return;
        if (conflictTokens.has(token)) {
          seen.add(token);
          reasons.push({ token, digits: conflictTokens.get(token) });
        } else {
          const assignedSet = tokenToChunks.get(token);
          if (assignedSet && !assignedSet.has(digit)) {
            seen.add(token);
            reasons.push({ token, digits: Array.from(new Set([...assignedSet, digit])).sort() });
          }
        }
      });
      if (reasons.length > 0) conflictCodes.set(code, reasons);
    });

    return { lookup, chunkToTokens, conflictTokens, conflictCodes };
  }

  // --- RENDERIZADO ---
  function renderTopBar() {
    const mode = getCurrentMode(ui.discipline);
    const isNumbersGroup = ['decimals', 'binaries', 'hex'].includes(ui.discipline);
    const isCards = ui.discipline === 'cards';

    els.discBtns.forEach((btn) => {
      const isActive =
        btn.dataset.discGroup === 'numbers' ? isNumbersGroup : btn.dataset.disc === ui.discipline;
      btn.classList.toggle('active', isActive);
    });
    if (els.numSysBar) {
      els.numSysBar.classList.toggle('hidden', !isNumbersGroup);
    }
    els.numSysBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.disc === ui.discipline);
    });
    const modeTabsEl = els.modeBtns[0]?.closest('.cas-mode-tabs');
    if (modeTabsEl) modeTabsEl.classList.toggle('hidden', isCards);
    els.modeBtns.forEach((btn) => {
      const isActive = btn.dataset.casMode === mode;
      btn.classList.toggle('active', isActive);
      btn.title = isActive
        ? 'Configuración activa'
        : 'Activar esta configuración (solo una está activa a la vez)';
    });

    const isBin = ui.discipline === 'binaries';
    const isHex = ui.discipline === 'hex';
    els.binBitsBar.classList.toggle('hidden', !isBin);
    if (els.btnImportDecimals) {
      els.btnImportDecimals.classList.toggle('hidden', !isBin && !isHex);
      if (isHex) {
        els.btnImportDecimals.title = 'Importar palabras desde Binarios (4 bits)';
        els.btnImportDecimals.setAttribute('aria-label', 'Importar desde Binarios (4 bits)');
      } else {
        els.btnImportDecimals.title = 'Importar casillero decimal';
        els.btnImportDecimals.setAttribute('aria-label', 'Importar casillero decimal');
      }
    }
    els.binBitsBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.bits) === ui.binaryBits);
    });

    if (els.cardsSubbar) els.cardsSubbar.classList.toggle('hidden', !isCards);
    els.viewSimple.classList.toggle('hidden', isCards || mode !== 'simple');
    els.viewAdvanced.classList.toggle('hidden', isCards || mode !== 'advanced');
    if (els.viewCards) els.viewCards.classList.toggle('hidden', !isCards);
    if (els.subviewTabs) {
      els.subviewTabs.classList.toggle('hidden', isCards || mode !== 'advanced');
    }
  }

  function updateSimpleConflictsInPlace() {
    const analysis = analyzeSimpleMap(ui.discipline, ui.binaryBits);

    if (analysis.conflictTokens.size > 0) {
      const parts = [];
      analysis.conflictTokens.forEach((targets, tok) => {
        parts.push(`"${tok}" (${targets.join(', ')})`);
      });
      els.simpleWarning.textContent = `Atajos repetidos en más de un valor: ${parts.join(' · ')}`;
      els.simpleWarning.classList.remove('hidden');
    } else {
      els.simpleWarning.classList.add('hidden');
      els.simpleWarning.textContent = '';
    }

    els.simpleGrid.querySelectorAll('.cas-simple-card').forEach((card) => {
      const code = card.dataset.code;
      const dupTokens = analysis.conflictTargets.get(code);
      if (dupTokens && dupTokens.length > 0) {
        card.classList.add('conflict');
        card.title = `Conflicto con: ${dupTokens
          .map((tok) => `"${tok}" (${analysis.conflictTokens.get(tok).join(', ')})`)
          .join(' · ')}`;
      } else {
        card.classList.remove('conflict');
        card.title = '';
      }
    });
  }

  function getDecimalBorrowInfo(rawNumStr) {
    const nums = parseBinaryNumberList(rawNumStr || '');
    if (nums.length === 0) return null;
    const primary = nums[0];
    const decWord = (data.decimals?.words?.[primary] || '').trim();
    if (decWord) {
      return { num: primary, text: decWord, source: 'word' };
    }
    if (primary.length === 1) {
      const decLetters = (data.decimals?.simpleLetters?.[primary] || '').trim();
      if (decLetters) {
        return { num: primary, text: decLetters, source: 'letters' };
      }
    }
    return { num: primary, text: '', source: null };
  }

  function renderSimpleView() {
    const isDec = ui.discipline === 'decimals';
    const isHex = ui.discipline === 'hex';
    const isCharMap = isDec || isHex;
    const codes = isDec
      ? DECIMAL_DIGITS
      : isHex
        ? HEX_DIGITS
        : generateBinaryCodes(ui.binaryBits);
    const source = isDec ? data.decimals.simpleLetters : isHex ? data.hex.simpleLetters : null;
    const binNumSource = !isCharMap ? data.binaries.simpleNumbersByBits[ui.binaryBits] : null;
    const binLetSource = !isCharMap ? data.binaries.simpleLettersByBits[ui.binaryBits] : null;

    els.simpleSubtitle.textContent = isDec
      ? 'Asocia las consonantes que quieras a cada número separadas por comas (ej: ch, j).'
      : isHex
        ? 'Asocia las consonantes que quieras a cada dígito hexadecimal (0–F) separadas por comas (ej: ch, j).'
        : `Asocia cada cadena de ${ui.binaryBits} bits a su número (referencia visual y teclado móvil) y a sus consonantes para el teclado físico.`;
    els.btnSimpleDefault.classList.remove('hidden');
    els.btnSimpleDefault.textContent = isDec
      ? 'Cargar estándar'
      : isHex
        ? 'Importar 4 bits'
        : 'Auto-numerar';
    els.simpleGrid.classList.toggle('is-binary-4col', !isDec);

    els.simpleGrid.innerHTML = '';
    const frag = document.createDocumentFragment();

    codes.forEach((code) => {
      const card = document.createElement('div');
      card.className = 'cas-simple-card';
      card.dataset.code = code;

      const top = document.createElement('div');
      top.className = 'cas-simple-card-top';

      const digitEl = document.createElement('span');
      digitEl.className = 'cas-simple-digit';
      digitEl.textContent = code;
      top.appendChild(digitEl);

      if (isCharMap) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'cas-simple-input';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.placeholder = '—';
        input.value = source[code] || '';

        input.addEventListener('input', () => {
          source[code] = input.value;
          scheduleSave();
          updateSimpleConflictsInPlace();
        });

        input.addEventListener('blur', () => {
          const formatted = formatTokenList(input.value);
          input.value = formatted;
          source[code] = formatted;
          scheduleSave();
          updateSimpleConflictsInPlace();
        });

        card.append(top, input);
      } else {
        const splitWrap = document.createElement('div');
        splitWrap.className = 'cas-simple-split';

        const numInput = document.createElement('input');
        numInput.type = 'text';
        numInput.className = 'cas-simple-input cas-simple-split-num';
        numInput.inputMode = ui.binaryBits === 4 ? 'text' : 'numeric';
        numInput.autocomplete = 'off';
        numInput.spellcheck = false;
        numInput.placeholder = 'N.º';
        numInput.title = 'Número asociado (referencia visual y teclado táctil móvil)';
        numInput.value = binNumSource[code] || '';

        numInput.addEventListener('input', () => {
          binNumSource[code] = numInput.value;
          scheduleSave();
          updateSimpleConflictsInPlace();
        });

        numInput.addEventListener('blur', () => {
          const formatted = formatBinaryNumberList(numInput.value);
          numInput.value = formatted;
          if (formatted) binNumSource[code] = formatted;
          else delete binNumSource[code];
          scheduleSave();
          updateSimpleConflictsInPlace();
        });

        const letInput = document.createElement('input');
        letInput.type = 'text';
        letInput.className = 'cas-simple-input cas-simple-split-let';
        letInput.autocomplete = 'off';
        letInput.spellcheck = false;
        letInput.placeholder = 'Letras';
        letInput.title = 'Consonantes / atajos de teclado';
        letInput.value = binLetSource[code] || '';

        letInput.addEventListener('input', () => {
          binLetSource[code] = letInput.value;
          scheduleSave();
          updateSimpleConflictsInPlace();
        });

        letInput.addEventListener('blur', () => {
          const formatted = formatTokenList(letInput.value);
          letInput.value = formatted;
          if (formatted) binLetSource[code] = formatted;
          else delete binLetSource[code];
          scheduleSave();
          updateSimpleConflictsInPlace();
        });

        splitWrap.append(numInput, letInput);
        card.append(top, splitWrap);
      }

      frag.appendChild(card);
    });

    els.simpleGrid.appendChild(frag);
    updateSimpleConflictsInPlace();
  }

  function renderAdvancedSubtabs() {
    els.subviewTabs.innerHTML = '';
    els.subviewTabs.classList.remove('hidden');

    const isDec = ui.discipline === 'decimals';
    const isHex = ui.discipline === 'hex';
    const tabs = isDec
      ? [
          { id: '1', label: '0–9' },
          { id: '2', label: '00–99' },
          { id: '3', label: '000–999' }
        ]
      : isHex
        ? [
            { id: '1', label: '0–F' },
            { id: '2', label: '00–FF' },
            { id: '3', label: '000–FFF' }
          ]
        : [
            { id: '1', label: '1 fila' },
            { id: '2', label: '2 filas' },
            { id: '3', label: '3 filas' }
          ];
    const currentId = isDec ? ui.decimalSubview : isHex ? ui.hexSubview : ui.binarySubview;

    tabs.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cas-subview-btn${currentId === t.id ? ' active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        if (isDec) {
          if (ui.decimalSubview === t.id) return;
          ui.decimalSubview = t.id;
        } else if (isHex) {
          if (ui.hexSubview === t.id) return;
          ui.hexSubview = t.id;
          ui.hexRenderLimit = 256;
        } else {
          if (ui.binarySubview === t.id) return;
          ui.binarySubview = t.id;
          ui.binaryRenderLimit = 256;
        }
        ui.editingChipDigit = null;
        resetClearAllConfirm();
        renderAdvancedView();
      });
      els.subviewTabs.appendChild(btn);
    });
  }

  function commitDerivedChipEdit(digit, rawValue) {
    ui.editingChipDigit = null;
    ui.importError = '';
    const targetData = ui.discipline === 'hex' ? data.hex : data.decimals;
    if (!targetData.advancedOverrides) targetData.advancedOverrides = {};

    const tokens = parseTokenList(rawValue);
    if (tokens.length === 0) {
      delete targetData.advancedOverrides[digit];
    } else {
      targetData.advancedOverrides[digit] = tokens;
    }

    scheduleSave();
    updateAdvancedDerivedAndConflicts();
  }

  function hasAnythingToClearInAdvanced() {
    if (ui.discipline === 'decimals') {
      const hasWords = Object.keys(data.decimals.words || {}).length > 0;
      const hasOv = Object.keys(data.decimals.advancedOverrides || {}).length > 0;
      return hasWords || hasOv;
    }
    if (ui.discipline === 'hex') {
      const hasWords = Object.keys(data.hex.words || {}).length > 0;
      const hasOv = Object.keys(data.hex.advancedOverrides || {}).length > 0;
      return hasWords || hasOv;
    }
    return Object.keys(data.binaries.wordsByBits[ui.binaryBits] || {}).length > 0;
  }

  function buildClearAllButton() {
    const hasContent = hasAnythingToClearInAdvanced();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cas-clear-all-btn${ui.confirmClearAll ? ' confirming' : ''}`;
    btn.disabled = !hasContent;
    btn.textContent = ui.confirmClearAll ? '¿Confirmar?' : 'Borrar todo';
    btn.title = ui.confirmClearAll
      ? 'Pulsa de nuevo para vaciar todo el casillero'
      : 'Borrar todas las palabras y atajos manuales de esta disciplina';

    btn.addEventListener('click', async () => {
      if (!hasAnythingToClearInAdvanced()) return;
      if (!ui.confirmClearAll) {
        ui.confirmClearAll = true;
        ui.editingChipDigit = null;
        if (clearAllConfirmTimer) clearTimeout(clearAllConfirmTimer);
        clearAllConfirmTimer = setTimeout(() => {
          ui.confirmClearAll = false;
          clearAllConfirmTimer = null;
          updateAdvancedDerivedAndConflicts();
        }, 3500);
        updateAdvancedDerivedAndConflicts();
        return;
      }

      resetClearAllConfirm();
      ui.importError = '';
      if (ui.discipline === 'decimals') {
        data.decimals.words = {};
        data.decimals.advancedOverrides = {};
      } else if (ui.discipline === 'hex') {
        data.hex.words = {};
        data.hex.advancedOverrides = {};
      } else {
        data.binaries.wordsByBits[ui.binaryBits] = {};
      }
      await saveNow();
      renderAdvancedView();
    });

    return btn;
  }

  function updateAdvancedDerivedAndConflicts() {
    if (ui.discipline === 'decimals' || ui.discipline === 'hex') {
      const isHex = ui.discipline === 'hex';
      const analysis = isHex ? analyzeAdvancedHex() : analyzeAdvancedDecimals();
      const overrides = (isHex ? data.hex : data.decimals).advancedOverrides || {};
      const digitKeys = isHex ? HEX_DIGITS : DECIMAL_DIGITS;

      els.derivedBar.innerHTML = '';
      const chipsWrap = document.createElement('div');
      chipsWrap.className = `cas-derived-chips${isHex ? ' is-bin-4-grid' : ''}`;

      for (let idx = 0; idx < digitKeys.length; idx++) {
        const digit = digitKeys[idx];
        const allForDigit = analysis.digitToTokens.get(digit) || [];
        const hasConflict = allForDigit.some((tok) => analysis.conflictTokens.has(tok));
        const isCustom = Array.isArray(overrides[digit]) && overrides[digit].length > 0;
        const isEditing = ui.editingChipDigit === digit;

        const chip = document.createElement('div');
        chip.className =
          'cas-derived-chip' +
          (allForDigit.length === 0 && !isEditing ? ' empty' : '') +
          (isCustom ? ' is-custom' : '') +
          (hasConflict ? ' conflict' : '') +
          (isEditing ? ' editing' : '');

        if (isEditing) {
          const strong = document.createElement('strong');
          strong.textContent = digit;

          const input = document.createElement('input');
          input.type = 'text';
          input.className = 'cas-chip-input';
          input.autocomplete = 'off';
          input.spellcheck = false;
          input.placeholder = 'ch, j';
          input.value = allForDigit.join(', ');

          let finished = false;
          const finish = (save) => {
            if (finished) return;
            finished = true;
            if (save) {
              commitDerivedChipEdit(digit, input.value);
            } else {
              ui.editingChipDigit = null;
              updateAdvancedDerivedAndConflicts();
            }
          };

          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              finish(true);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              finish(false);
            }
          });
          input.addEventListener('blur', () => finish(true));

          chip.append(strong, input);
          chipsWrap.appendChild(chip);

          requestAnimationFrame(() => {
            input.focus();
            input.select();
          });
          continue;
        }

        chip.title =
          'Clic para editar atajos separados por comas (ej: ch, j). Vacío = deducción automática.';
        const strongEl = document.createElement('strong');
        strongEl.textContent = digit;
        const spanEl = document.createElement('span');
        spanEl.textContent = allForDigit.length > 0 ? allForDigit.join(', ') : '—';
        chip.append(strongEl, spanEl);
        chip.addEventListener('click', () => {
          resetClearAllConfirm();
          ui.editingChipDigit = digit;
          updateAdvancedDerivedAndConflicts();
        });
        chipsWrap.appendChild(chip);
      }

      if (els.clearSlot) {
        els.clearSlot.innerHTML = '';
        els.clearSlot.appendChild(buildClearAllButton());
        els.derivedBar.append(chipsWrap);
      } else {
        els.derivedBar.append(chipsWrap, buildClearAllButton());
      }

      // Banner de aviso (error de importación o conflicto de consonantes)
      if (ui.importError) {
        els.advWarning.textContent = ui.importError;
        els.advWarning.classList.remove('hidden');
      } else if (analysis.conflictTokens.size > 0) {
        const parts = [];
        analysis.conflictTokens.forEach((digits, tok) => {
          parts.push(`"${tok}" (${digits.join(' y ')})`);
        });
        els.advWarning.textContent = `Conflicto de atajo: consonante usada en más de un número → ${parts.join(' · ')}`;
        els.advWarning.classList.remove('hidden');
      } else {
        els.advWarning.classList.add('hidden');
        els.advWarning.textContent = '';
      }

      // Resaltar recuadros en naranja sin perder foco
      els.advancedGrid.querySelectorAll('.cas-tile').forEach((tile) => {
        const code = tile.dataset.code;
        const reasons = analysis.conflictCodes.get(code);
        if (reasons && reasons.length > 0) {
          tile.classList.add('conflict');
          tile.title = reasons
            .map((r) => `Conflicto: "${r.token}" usada en los dígitos ${r.digits.join(', ')}`)
            .join(' · ');
        } else {
          tile.classList.remove('conflict');
          tile.title = '';
        }
      });
      return;
    }

    // Binarios
    const analysis = analyzeAdvancedBinaries(ui.binaryBits);
    els.derivedBar.innerHTML = '';
    const chipsWrap = document.createElement('div');
    chipsWrap.className = `cas-derived-chips${
      ui.binaryBits === 4 ? ' is-bin-4-grid' : ui.binaryBits === 3 ? ' is-bin-3-grid' : ''
    }`;

    generateBinaryCodes(ui.binaryBits).forEach((chunk) => {
      const toks = analysis.chunkToTokens.get(chunk) || [];
      const hasConflict = toks.some((t) => analysis.conflictTokens.has(t));
      const chip = document.createElement('span');
      chip.className = `cas-derived-chip${hasConflict ? ' conflict' : ''}`;
      const strongEl = document.createElement('strong');
      strongEl.textContent = chunk;
      const spanEl = document.createElement('span');
      spanEl.textContent = toks.length > 0 ? toks.join(', ') : '—';
      chip.append(strongEl, spanEl);
      chipsWrap.appendChild(chip);
    });

    if (els.clearSlot) {
      els.clearSlot.innerHTML = '';
      els.clearSlot.appendChild(buildClearAllButton());
      els.derivedBar.append(chipsWrap);
    } else {
      els.derivedBar.append(chipsWrap, buildClearAllButton());
    }

    if (ui.importError) {
      els.advWarning.textContent = ui.importError;
      els.advWarning.classList.remove('hidden');
    } else if (analysis.conflictTokens.size > 0) {
      const parts = [];
      analysis.conflictTokens.forEach((codes, tok) => {
        parts.push(`"${tok}" (${codes.join(', ')})`);
      });
      els.advWarning.textContent = `Conflicto de consonante: ${parts.join(' · ')}`;
      els.advWarning.classList.remove('hidden');
    } else {
      els.advWarning.classList.add('hidden');
      els.advWarning.textContent = '';
    }

    els.advancedGrid.querySelectorAll('.cas-tile').forEach((tile) => {
      const code = tile.dataset.code;
      const reasons = analysis.conflictCodes.get(code);
      if (reasons && reasons.length > 0) {
        tile.classList.add('conflict');
        tile.title = reasons
          .map((r) => `Conflicto: "${r.token}" usada en ${r.digits.join(', ')}`)
          .join(' · ');
      } else {
        tile.classList.remove('conflict');
        tile.title = '';
      }
    });
  }

  function getCodesForAdvancedView() {
    if (ui.discipline === 'binaries') {
      const rows = Number(ui.binarySubview) || 2;
      return generateBinaryCodes(ui.binaryBits * rows);
    }

    if (ui.discipline === 'hex') {
      const len = Number(ui.hexSubview) || 2;
      const total = Math.pow(16, len);
      const list = [];
      for (let i = 0; i < total; i++) {
        list.push(i.toString(16).toUpperCase().padStart(len, '0'));
      }
      return list;
    }

    const len = Number(ui.decimalSubview) || 2;
    const total = Math.pow(10, len);
    const list = [];
    for (let i = 0; i < total; i++) {
      list.push(String(i).padStart(len, '0'));
    }
    return list;
  }

  function parseCasRangeEndpoint(disc, bits, str) {
    const clean = String(str || '').trim().toUpperCase();
    if (!clean) return null;
    if (disc === 'hex' || (disc === 'binaries' && bits === 4)) {
      if (!/^[0-9A-F]+$/.test(clean)) return null;
      return parseInt(clean, 16);
    }
    if (disc === 'decimals') {
      if (!/^\d+$/.test(clean)) return null;
      return parseInt(clean, 10);
    }
    if (!/^\d+$/.test(clean)) return null;
    const radix = 1 << bits;
    let acc = 0;
    for (let i = 0; i < clean.length; i++) {
      const d = Number(clean[i]);
      if (d >= radix) return null;
      acc = acc * radix + d;
    }
    return acc;
  }

  function getBinaryAssociatedForCasSearch(code, bits) {
    const numMap = data.binaries?.simpleNumbersByBits?.[bits] || {};
    const chunks = [];
    for (let i = 0; i < code.length; i += bits) {
      chunks.push(code.slice(i, i + bits));
    }
    const hexCode = chunks
      .map((c) => parseInt(c, 2).toString(bits === 4 ? 16 : 10).toUpperCase())
      .join('');
    const mappedParts = chunks.map((c) => parseBinaryNumberList(numMap[c] || '')[0] || '');
    const numCode = mappedParts.every((p) => p.length > 0) ? mappedParts.join('') : '';
    return { hexCode, numCode };
  }

  function matchesCasilleroSearch(code, word, rawQuery) {
    const query = String(rawQuery || '').trim();
    if (!query) return true;

    const disc = ui.discipline;
    const bits = ui.binaryBits;
    const normWord = normalizeLettersRaw(word);
    const assoc =
      disc === 'binaries'
        ? getBinaryAssociatedForCasSearch(code, bits)
        : { hexCode: code.toUpperCase(), numCode: '' };
    const hexVal = parseCasRangeEndpoint(disc, bits, assoc.hexCode);
    const numVal = assoc.numCode ? parseCasRangeEndpoint(disc, bits, assoc.numCode) : null;

    const parts = query
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return true;

    return parts.some((part) => {
      const rangeMatch = /^([0-9a-fA-F]+)\s*(?:-|\.\.)\s*([0-9a-fA-F]+)$/.exec(part);
      if (rangeMatch) {
        const aHex = parseCasRangeEndpoint(disc, bits, rangeMatch[1]);
        const bHex = parseCasRangeEndpoint(disc, bits, rangeMatch[2]);
        if (aHex !== null && bHex !== null && hexVal !== null) {
          const lo = Math.min(aHex, bHex);
          const hi = Math.max(aHex, bHex);
          if (hexVal >= lo && hexVal <= hi) return true;
        }
        if (
          numVal !== null &&
          /^[0-9a-fA-F]+$/.test(rangeMatch[1]) &&
          /^[0-9a-fA-F]+$/.test(rangeMatch[2])
        ) {
          const aNum = parseCasRangeEndpoint(disc, bits, rangeMatch[1]);
          const bNum = parseCasRangeEndpoint(disc, bits, rangeMatch[2]);
          if (aNum !== null && bNum !== null) {
            const lo = Math.min(aNum, bNum);
            const hi = Math.max(aNum, bNum);
            if (numVal >= lo && numVal <= hi) return true;
          }
        }
        return false;
      }

      const qUp = part.toUpperCase();
      const qNorm = normalizeLettersRaw(part);
      return (
        code.toUpperCase().includes(qUp) ||
        assoc.hexCode.includes(qUp) ||
        (assoc.numCode && assoc.numCode.toUpperCase().includes(qUp)) ||
        (qNorm && normWord.includes(qNorm))
      );
    });
  }

  function renderAdvancedView() {
    renderAdvancedSubtabs();
    updateSearchClearButton();

    els.filterBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === ui.filter);
    });

    const isDec = ui.discipline === 'decimals';
    const isHex = ui.discipline === 'hex';
    const isBin = ui.discipline === 'binaries';
    const wordsMap = isDec
      ? data.decimals.words
      : isHex
        ? data.hex.words
        : data.binaries.wordsByBits[ui.binaryBits];
    const codes = getCodesForAdvancedView();
    const query = normalizeLettersRaw(ui.search).trim();
    const isWideCode = isBin || (isDec && ui.decimalSubview === '3') || (isHex && ui.hexSubview === '3');

    const filtered = codes.filter((code) => {
      const word = (wordsMap[code] || '').trim();
      if (ui.filter === 'filled' && !word) return false;
      if (ui.filter === 'empty' && word) return false;
      if (query && !matchesCasilleroSearch(code, word, ui.search)) return false;
      return true;
    });

    els.advancedGrid.classList.toggle('is-binary-4col', isBin);
    els.advancedGrid.innerHTML = '';

    if (filtered.length === 0) {
      els.advancedGrid.innerHTML =
        '<div class="cas-empty-msg">No hay casillas que coincidan con el filtro actual.</div>';
      updateAdvancedDerivedAndConflicts();
      return;
    }

    const frag = document.createDocumentFragment();
    const binRows = isBin ? Number(ui.binarySubview) || 2 : 1;
    const renderLimit = isHex ? ui.hexRenderLimit : ui.binaryRenderLimit;
    const shouldPage = (isBin || (isHex && ui.hexSubview === '3')) && !query && filtered.length > renderLimit;
    const visibleList = shouldPage ? filtered.slice(0, renderLimit) : filtered;

    visibleList.forEach((code) => {
      const tile = document.createElement('div');
      tile.className = `cas-tile${isBin && binRows > 1 ? ' is-stacked-tile' : ''}`;
      tile.dataset.code = code;

      const codeEl = document.createElement('span');
      codeEl.className = `cas-tile-code${isWideCode ? ' wide' : ''}${binRows > 1 ? ' is-stacked' : ''}`;
      if (isBin && binRows > 1) {
        for (let i = 0; i < code.length; i += ui.binaryBits) {
          const lineEl = document.createElement('span');
          lineEl.className = 'cas-bin-line';
          lineEl.textContent = code.slice(i, i + ui.binaryBits);
          codeEl.appendChild(lineEl);
        }
      } else {
        codeEl.textContent = code;
      }

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'cas-tile-input';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.placeholder = '—';
      input.value = wordsMap[code] || '';

      if (isBin && binRows === 1) {
        const mappedNum = data.binaries.simpleNumbersByBits?.[ui.binaryBits]?.[code] || '';
        const borrowInfo = getDecimalBorrowInfo(mappedNum);
        if (borrowInfo) {
          codeEl.title = `Número asociado: ${borrowInfo.num}`;
          if (!input.value.trim() && borrowInfo.source === 'word') {
            input.placeholder = `Dec (${borrowInfo.num}): ${borrowInfo.text}`;
            tile.classList.add('has-decimal-borrow');
          } else {
            input.placeholder = `N.º ${borrowInfo.num}`;
          }
        }
      }

      input.addEventListener('input', (e) => {
        ui.importError = '';
        resetClearAllConfirm();
        const val = input.value;
        if (val.trim()) {
          wordsMap[code] = val;
        } else {
          delete wordsMap[code];
        }
        scheduleSave();
        if (!e.isComposing) {
          scheduleDerivedUpdate();
        }
      });

      input.addEventListener('blur', () => {
        if (derivedUpdateTimer) {
          clearTimeout(derivedUpdateTimer);
          derivedUpdateTimer = null;
        }
        updateAdvancedDerivedAndConflicts();
      });

      // Al pulsar Enter en una casilla con búsqueda activa, limpia la búsqueda y vuelve a la vista completa
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (ui.search.length > 0) {
            clearSearch(true);
          } else {
            input.blur();
          }
        }
      });

      let numInput = null;
      if (isBin && binRows === 1) {
        const numMap = data.binaries.simpleNumbersByBits[ui.binaryBits];
        numInput = document.createElement('input');
        numInput.type = 'text';
        numInput.className = 'cas-tile-num-input';
        numInput.inputMode = ui.binaryBits === 4 ? 'text' : 'numeric';
        numInput.autocomplete = 'off';
        numInput.spellcheck = false;
        numInput.maxLength = 6;
        numInput.placeholder = 'N.º';
        numInput.title = 'Número asociado a esta cadena';
        numInput.value = numMap[code] || '';

        numInput.addEventListener('input', () => {
          ui.importError = '';
          resetClearAllConfirm();
          numMap[code] = numInput.value;
          scheduleSave();
        });

        numInput.addEventListener('blur', () => {
          const formatted = formatBinaryNumberList(numInput.value);
          numInput.value = formatted;
          if (formatted) numMap[code] = formatted;
          else delete numMap[code];
          scheduleSave();
          const borrow = getDecimalBorrowInfo(formatted);
          if (borrow && !input.value.trim() && borrow.source === 'word') {
            input.placeholder = `Dec (${borrow.num}): ${borrow.text}`;
            tile.classList.add('has-decimal-borrow');
          } else {
            input.placeholder = borrow ? `N.º ${borrow.num}` : '—';
            tile.classList.remove('has-decimal-borrow');
          }
        });
      }

      if (numInput) {
        tile.append(codeEl, numInput, input);
      } else {
        tile.append(codeEl, input);
      }
      frag.appendChild(tile);
    });

    els.advancedGrid.appendChild(frag);
    if (visibleList.length < filtered.length) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'auto-btn cas-load-more-btn';
      moreBtn.textContent = `Mostrar más (${visibleList.length}/${filtered.length})`;
      moreBtn.addEventListener('click', () => {
        if (isHex) {
          ui.hexRenderLimit += 256;
        } else {
          ui.binaryRenderLimit += 256;
        }
        renderAdvancedView();
      });
      els.advancedGrid.appendChild(moreBtn);
    }
    updateAdvancedDerivedAndConflicts();
  }

  function getActiveCardColorMode() {
    if (window.SpeedMemoryApp && typeof window.SpeedMemoryApp.getCardColorMode === 'function') {
      return Number(window.SpeedMemoryApp.getCardColorMode()) === 2 ? 2 : 4;
    }
    try {
      const raw = localStorage.getItem('speed_memory_boot_cache_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Number(parsed?.config?.cardColorMode) === 2) return 2;
      }
    } catch {}
    return 4;
  }

  function getCardSuitColorCls(suitId) {
    if (getActiveCardColorMode() === 4) {
      if (suitId === 'H') return 'card-suit-red';
      if (suitId === 'D') return 'card-suit-blue';
      if (suitId === 'C') return 'card-suit-green';
      return 'card-suit-dark';
    }
    if (suitId === 'H' || suitId === 'D') return 'card-suit-red';
    return 'card-suit-dark';
  }

  const CARD_SUIT_SVG_PATHS = {
    S: 'M12 2.2C9.4 6.1 4.4 9.5 4.4 13.7c0 2.4 1.8 4.1 4 4.1 1.3 0 2.4-.6 3.1-1.5-.2 2.1-.9 3.6-2.6 4.7h6.2c-1.7-1.1-2.4-2.6-2.6-4.7.7.9 1.8 1.5 3.1 1.5 2.2 0 4-1.7 4-4.1 0-4.2-5-7.6-7.6-11.5z',
    H: 'M12 21.3C10.2 18.9 3.5 14.2 3.5 8.5c0-2.8 2-4.8 4.6-4.8 1.8 0 3.2 1.1 3.9 3.6.7-2.5 2.1-3.6 3.9-3.6 2.6 0 4.6 2 4.6 4.8 0 5.7-6.7 10.4-8.5 12.8z',
    D: 'M12 2.2Q15.1 7.6 19.3 12 15.1 16.4 12 21.8 8.9 16.4 4.7 12 8.9 7.6 12 2.2z',
    C: 'M12 2.8c-2 0-3.6 1.6-3.6 3.6 0 .8.3 1.5.7 2.1-.4-.1-.8-.2-1.2-.2-2.1 0-3.8 1.7-3.8 3.8s1.7 3.8 3.8 3.8c1.3 0 2.4-.6 3.1-1.6-.2 2.1-.9 3.6-2.5 4.7h7c-1.6-1.1-2.3-2.6-2.5-4.7.7 1 1.8 1.6 3.1 1.6 2.1 0 3.8-1.7 3.8-3.8s-1.7-3.8-3.8-3.8c-.4 0-.8.1-1.2.2.4-.6.7-1.3.7-2.1 0-2-1.6-3.6-3.6-3.6z'
  };

  const CARD_SUIT_IMG_CACHE = Object.create(null);

  function getCardSuitHexColor(sid, colorMode) {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const isFour = Number(colorMode) === 4;
    if (isFour) {
      if (sid === 'H') return isLight ? '#dc2626' : '#f87171';
      if (sid === 'D') return isLight ? '#0284c7' : '#38bdf8';
      if (sid === 'C') return isLight ? '#059669' : '#34d399';
      return isLight ? '#0f172a' : '#e2e8f0';
    }
    if (sid === 'H' || sid === 'D') return isLight ? '#dc2626' : '#f87171';
    return isLight ? '#0f172a' : '#e2e8f0';
  }

  const CARD_SUIT_BOUNDS_CACHE = Object.create(null);

  function measureSuitPathBounds(sid, path) {
    if (CARD_SUIT_BOUNDS_CACHE[sid]) return CARD_SUIT_BOUNDS_CACHE[sid];
    const mSize = 256;
    const mc = document.createElement('canvas');
    mc.width = mSize;
    mc.height = mSize;
    const mctx = mc.getContext('2d', { willReadFrequently: true });
    if (!mctx) return null;
    mctx.scale(mSize / 24, mSize / 24);
    mctx.fillStyle = '#ffffff';
    mctx.fill(new Path2D(path));
    const data = mctx.getImageData(0, 0, mSize, mSize).data;
    let minX = mSize;
    let minY = mSize;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < mSize; y++) {
      const rowOff = y * mSize * 4;
      for (let x = 0; x < mSize; x++) {
        if (data[rowOff + x * 4 + 3] > 16) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;
    const inv = 24 / mSize;
    const bounds = {
      minX: minX * inv,
      maxX: (maxX + 1) * inv,
      minY: minY * inv,
      maxY: (maxY + 1) * inv
    };
    CARD_SUIT_BOUNDS_CACHE[sid] = bounds;
    return bounds;
  }

  function getOversampledSuitDataUrl(sid, colorMode) {
    const path = CARD_SUIT_SVG_PATHS[sid];
    if (!path) return '';
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const cm = Number(colorMode) === 4 ? 4 : 2;
    const cacheKey = `${isLight ? 'L' : 'D'}:${cm}:${sid}`;
    if (CARD_SUIT_IMG_CACHE[cacheKey]) return CARD_SUIT_IMG_CACHE[cacheKey];
    try {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof Path2D === 'undefined') return '';
      const color = getCardSuitHexColor(sid, cm);
      const bounds = measureSuitPathBounds(sid, path);
      if (bounds) {
        const bw = bounds.maxX - bounds.minX;
        const bh = bounds.maxY - bounds.minY;
        const targetH = 208;
        const targetMaxW = 220;
        const pxScale = Math.min(targetH / bh, targetMaxW / bw);
        const cx = (bounds.minX + bounds.maxX) / 2;
        const cy = (bounds.minY + bounds.maxY) / 2;
        ctx.translate(size / 2, size / 2);
        ctx.scale(pxScale, pxScale);
        ctx.translate(-cx, -cy);
      } else {
        ctx.scale(size / 24, size / 24);
      }
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 1.6;
      ctx.fill(new Path2D(path));
      const url = canvas.toDataURL('image/png');
      CARD_SUIT_IMG_CACHE[cacheKey] = url;
      return url;
    } catch {
      return '';
    }
  }

  function renderSuitIconHTML(sid, colorMode) {
    const cm = Number(colorMode) === 4 ? 4 : 2;
    const url = getOversampledSuitDataUrl(sid, cm);
    if (url) {
      return `<img class="card-suit-svg" src="${url}" data-suit="${sid}" data-cm="${cm}" alt="" aria-hidden="true" draggable="false" />`;
    }
    const path = CARD_SUIT_SVG_PATHS[sid];
    return path
      ? `<svg class="card-suit-svg" viewBox="0 0 24 24" fill="currentColor" shape-rendering="geometricPrecision" aria-hidden="true"><path d="${path}"/></svg>`
      : '';
  }

  function refreshSuitImagesForTheme() {
    document.querySelectorAll('img.card-suit-svg[data-suit]').forEach((img) => {
      const sid = img.getAttribute('data-suit');
      const cm = Number(img.getAttribute('data-cm')) === 4 ? 4 : 2;
      const url = getOversampledSuitDataUrl(sid, cm);
      if (url && img.getAttribute('src') !== url) {
        img.setAttribute('src', url);
      }
    });
  }

  if (!window.SpeedMemoryCardSuits) {
    window.SpeedMemoryCardSuits = {
      PATHS: CARD_SUIT_SVG_PATHS,
      getDataUrl: getOversampledSuitDataUrl,
      renderIconHTML: renderSuitIconHTML,
      refreshTheme: refreshSuitImagesForTheme
    };
  }

  function formatSuitTokenHTML(sid) {
    const sObj = CARD_SUITS.find((s) => s.id === sid);
    const cm = getActiveCardColorMode();
    const inner =
      (window.SpeedMemoryCardSuits?.renderIconHTML || renderSuitIconHTML)(sid, cm) ||
      (sObj ? sObj.symbol : sid);
    return `<span class="card-suit ${getCardSuitColorCls(sid)}">${inner}</span>`;
  }

  function formatCardBadgeHTML(cardId) {
    const sid = cardId.slice(-1);
    const rank = cardId.slice(0, -1);
    return `<span class="card-token"><span class="card-rank">${rank}</span>${formatSuitTokenHTML(sid)}</span>`;
  }

  function formatCardSuitSeqHTML(seqStr) {
    return `<span class="cas-cards-suit-seq">${seqStr
      .split('')
      .map((sid) => formatSuitTokenHTML(sid))
      .join('')}</span>`;
  }

  function getCardsSuitBitsMap() {
    return data.cards?.suitBits || { S: '00', H: '01', D: '10', C: '11' };
  }

  function syncSuitBitsBootCache(bits) {
    if (!bits || typeof bits !== 'object') return;
    try {
      localStorage.setItem('speed_memory_card_suit_bits', JSON.stringify(bits));
    } catch {}
  }

  try {
    const cachedBitsRaw = localStorage.getItem('speed_memory_card_suit_bits');
    if (cachedBitsRaw) {
      const parsedBits = JSON.parse(cachedBitsRaw);
      if (parsedBits && typeof parsedBits === 'object') {
        if (!data.cards) data.cards = createDefaultCards();
        ['S', 'H', 'D', 'C'].forEach((sid) => {
          if (typeof parsedBits[sid] === 'string' && /^[01]{2}$/.test(parsedBits[sid])) {
            data.cards.suitBits[sid] = parsedBits[sid];
          }
        });
      }
    }
  } catch {}

  function getCardSuitBitConflicts(suitBits = getCardsSuitBitsMap()) {
    const byBits = new Map();
    getOrderedCardSuits().forEach((s) => {
      const b = suitBits[s.id] || '00';
      if (!byBits.has(b)) byBits.set(b, []);
      byBits.get(b).push(s);
    });
    const conflictCodes = new Set();
    const parts = [];
    byBits.forEach((suits, b) => {
      if (suits.length > 1) {
        conflictCodes.add(b);
        const names = suits.map((s) => s.symbol).join(' y ');
        parts.push(`${names} comparten «${b}»`);
      }
    });
    return {
      conflictCodes,
      hasConflict: conflictCodes.size > 0,
      message:
        parts.length > 0
          ? `Código repetido: ${parts.join(' · ')}. Cada palo debe tener un valor distinto (00, 01, 10, 11) para no colisionar al agrupar.`
          : ''
    };
  }

  function getOrderedCardSuits() {
    const bits = getCardsSuitBitsMap();
    return [...CARD_SUITS].sort((a, b) => {
      const va = parseInt(bits[a.id] || '00', 2);
      const vb = parseInt(bits[b.id] || '00', 2);
      if (va !== vb) return va - vb;
      return CARD_SUITS.indexOf(a) - CARD_SUITS.indexOf(b);
    });
  }

  function getOrderedSuitPairs() {
    const suits = getOrderedCardSuits();
    const out = [];
    suits.forEach((a) => suits.forEach((b) => out.push(a.id + b.id)));
    return out;
  }

  function getOrderedSuitTriples() {
    const suits = getOrderedCardSuits();
    const out = [];
    suits.forEach((a) => suits.forEach((b) => suits.forEach((c) => out.push(a.id + b.id + c.id))));
    return out;
  }

  function getOrderedSuitQuads() {
    const suits = getOrderedCardSuits();
    const out = [];
    suits.forEach((a) =>
      suits.forEach((b) => suits.forEach((c) => suits.forEach((d) => out.push(a.id + b.id + c.id + d.id))))
    );
    return out;
  }

  function getOrderedCards52() {
    const suits = getOrderedCardSuits();
    const out = [];
    suits.forEach((s) => CARD_RANKS.forEach((r) => out.push(r + s.id)));
    return out;
  }

  function getCardQuadBits(seq) {
    const bits = getCardsSuitBitsMap();
    return seq
      .split('')
      .map((sid) => bits[sid] || '00')
      .join('');
  }

  function getCardsRankMap() {
    const saved = data.cards?.rankMap || {};
    const out = {};
    CARD_RANKS.forEach((r) => {
      out[r] = typeof saved[r] === 'string' ? saved[r] : DEFAULT_CARD_RANK_MAP[r];
    });
    return out;
  }

  function detectRankMapPreset(rankMap) {
    for (const [presetKey, presetObj] of Object.entries(CARD_RANK_MAP_PRESETS)) {
      if (CARD_RANKS.every((r) => String(rankMap[r] ?? '') === String(presetObj[r] ?? ''))) {
        return presetKey;
      }
    }
    return 'custom';
  }

  function resolveBinaryCodeForRankVal(rawVal) {
    const clean = String(rawVal || '').trim().toUpperCase();
    if (!clean) return '';
    if (/^[01]{4}$/.test(clean)) return clean;
    let n = -1;
    if (/^\d+$/.test(clean)) n = parseInt(clean, 10);
    else if (/^[A-F]$/.test(clean)) n = parseInt(clean, 16);
    if (n < 0 || n > 15) return '';
    const map4 = data.binaries?.simpleNumbersByBits?.[4] || {};
    const candidates = [String(n), n.toString(16).toUpperCase()];
    for (const [binCode, numStr] of Object.entries(map4)) {
      const tokens = String(numStr || '')
        .split(',')
        .map((t) => t.trim().toUpperCase())
        .filter(Boolean);
      if (tokens.some((t) => candidates.includes(t))) {
        return binCode;
      }
    }
    return n.toString(2).padStart(4, '0');
  }

  function resolveRankToSourceCode(rank, src, rankMap) {
    const raw = String(rankMap[rank] ?? '').trim().toUpperCase();
    if (!raw) return '';
    if (src === 'bin4x1_words' || src === 'bin4x2') {
      return resolveBinaryCodeForRankVal(raw);
    }
    if (src === 'hex1' || src === 'hex2') {
      if (/^[0-9A-F]$/.test(raw)) return raw;
      if (/^\d+$/.test(raw)) {
        const n = parseInt(raw, 10);
        if (n >= 0 && n <= 15) return n.toString(16).toUpperCase();
      }
      return '';
    }
    if (src === 'dec1' || src === 'dec2') {
      if (/^\d$/.test(raw)) return raw;
      return '';
    }
    return '';
  }

  function getCardsDeriveSources() {
    if (ui.cardsTab === 'suits') {
      if (ui.cardsSuitMode === '16') {
        return [
          { id: 'bin4x1_cons', label: 'Binario 4 bits · Consonantes (16)' },
          { id: 'bin4x1_words', label: 'Binario 4 bits · Palabras (16)' },
          { id: 'hex1', label: 'Hex 1 dígito (16)' }
        ];
      }
      if (ui.cardsSuitMode === '64') {
        return [
          { id: 'bin3x2', label: 'Binario 3×2 (64)' },
          { id: 'bin2x3', label: 'Binario 2×3 (64)' },
          { id: 'dec2_64', label: 'Decimal 2 dígitos (00–63)' }
        ];
      }
      if (ui.cardsSuitMode === '256') {
        return [
          { id: 'bin4x2', label: 'Binario 4×2 (256)' },
          { id: 'hex2', label: 'Hex 2 dígitos (256)' }
        ];
      }
      return [];
    }
    if (ui.cardsTab === 'ranks') {
      if (ui.cardsRankMode === '13') {
        return [
          { id: 'bin4x1_words', label: 'Binario 4 bits (16)' },
          { id: 'hex1', label: 'Hex 1 dígito (16)' },
          { id: 'dec1', label: 'Decimal 1 dígito (0–9)' }
        ];
      }
      return [
        { id: 'bin4x2', label: 'Binario 4×2 (256)' },
        { id: 'hex2', label: 'Hex 2 dígitos (256)' },
        { id: 'dec2', label: 'Decimal 2 dígitos (00–99)' }
      ];
    }
    if (ui.cardsTab === 'cards') {
      return [
        { id: 'bin4x2', label: 'Binario 4×2 (primeras 52)' },
        { id: 'dec2', label: 'Decimal 2 dígitos (01–52)' }
      ];
    }
    return [];
  }

  function getSourceWordForCardsDerive(sourceId, codeKey) {
    if (sourceId === 'bin4x2') return (data.binaries?.wordsByBits?.[4]?.[codeKey] || '').trim();
    if (sourceId === 'bin3x2') return (data.binaries?.wordsByBits?.[3]?.[codeKey] || '').trim();
    if (sourceId === 'bin2x3') return (data.binaries?.wordsByBits?.[2]?.[codeKey] || '').trim();
    if (sourceId === 'hex2' || sourceId === 'hex1') return (data.hex?.words?.[codeKey] || '').trim();
    if (sourceId === 'dec2' || sourceId === 'dec1' || sourceId === 'dec2_64') {
      return (data.decimals?.words?.[codeKey] || '').trim();
    }
    if (sourceId === 'bin4x1_words') return (data.binaries?.wordsByBits?.[4]?.[codeKey] || '').trim();
    if (sourceId === 'bin4x1_cons') {
      return (data.binaries?.simpleLettersByBits?.[4]?.[codeKey] || '').trim();
    }
    return '';
  }

  function computeCardsDerivationEntries() {
    const entries = [];
    const src = ui.cardsDeriveSource;
    const rankMap = getCardsRankMap();
    const cardsData = data.cards || createDefaultCards();

    if (ui.cardsTab === 'suits' && ui.cardsSuitMode === '16') {
      getOrderedSuitPairs().forEach((pid) => {
        const b4 = getCardQuadBits(pid);
        const hx = parseInt(b4, 2).toString(16).toUpperCase();
        const codeKey = src === 'hex1' ? hx : b4;
        entries.push({
          key: pid,
          labelHtml: formatCardSuitSeqHTML(pid),
          srcCode: codeKey,
          val: getSourceWordForCardsDerive(src, codeKey),
          current: cardsData.suitPairConsonants[pid] || ''
        });
      });
    } else if (ui.cardsTab === 'suits' && ui.cardsSuitMode === '64') {
      getOrderedSuitTriples().forEach((tr) => {
        const b6 = getCardQuadBits(tr);
        const dec2 = String(parseInt(b6, 2)).padStart(2, '0');
        const codeKey = src === 'dec2_64' ? dec2 : b6;
        entries.push({
          key: tr,
          labelHtml: formatCardSuitSeqHTML(tr),
          srcCode:
            src === 'bin3x2'
              ? `${b6.slice(0, 3)}/${b6.slice(3)}`
              : src === 'bin2x3'
                ? `${b6.slice(0, 2)}/${b6.slice(2, 4)}/${b6.slice(4)}`
                : dec2,
          val: getSourceWordForCardsDerive(src, codeKey),
          current: cardsData.suitTripleWords[tr] || ''
        });
      });
    } else if (ui.cardsTab === 'suits' && ui.cardsSuitMode === '256') {
      getOrderedSuitQuads().forEach((q) => {
        const b8 = getCardQuadBits(q);
        const h2 = parseInt(b8, 2).toString(16).toUpperCase().padStart(2, '0');
        const codeKey = src === 'hex2' ? h2 : b8;
        entries.push({
          key: q,
          labelHtml: formatCardSuitSeqHTML(q),
          srcCode: src === 'hex2' ? h2 : `${b8.slice(0, 4)}/${b8.slice(4)}`,
          val: getSourceWordForCardsDerive(src, codeKey),
          current: cardsData.suitQuadWords[q] || ''
        });
      });
    } else if (ui.cardsTab === 'ranks' && ui.cardsRankMode === '13') {
      CARD_RANKS.forEach((r) => {
        const codeKey = resolveRankToSourceCode(r, src, rankMap);
        entries.push({
          key: r,
          labelHtml: `<strong>${r}</strong>`,
          srcCode: codeKey || '—',
          val: codeKey ? getSourceWordForCardsDerive(src, codeKey) : '',
          current: cardsData.rankWords[r] || ''
        });
      });
    } else if (ui.cardsTab === 'ranks' && ui.cardsRankMode === '169') {
      ALL_CARD_RANK_PAIRS.forEach((key) => {
        const [r1, r2] = key.split('|');
        const c1 = resolveRankToSourceCode(r1, src, rankMap);
        const c2 = resolveRankToSourceCode(r2, src, rankMap);
        let codeKey = '';
        let dispCode = '—';
        if (c1 && c2) {
          codeKey = c1 + c2;
          dispCode = src === 'bin4x2' ? `${c1}/${c2}` : codeKey;
        }
        entries.push({
          key,
          labelHtml: `<strong>${r1}·${r2}</strong>`,
          srcCode: dispCode,
          val: codeKey ? getSourceWordForCardsDerive(src, codeKey) : '',
          current: cardsData.rankPairWords[key] || ''
        });
      });
    } else if (ui.cardsTab === 'cards') {
      getOrderedCards52().forEach((cid, idx) => {
        const codeKey =
          src === 'bin4x2' ? idx.toString(2).padStart(8, '0') : String(idx + 1).padStart(2, '0');
        entries.push({
          key: cid,
          labelHtml: formatCardBadgeHTML(cid),
          srcCode: src === 'bin4x2' ? `${codeKey.slice(0, 4)}/${codeKey.slice(4)}` : codeKey,
          val: getSourceWordForCardsDerive(src, codeKey),
          current: cardsData.words[cid] || ''
        });
      });
    }
    return entries;
  }

  function renderCardsDeriveDrawer(canDerive) {
    if (!els.cardsDeriveDrawer) return;
    if (!canDerive || !ui.cardsDeriveOpen) {
      els.cardsDeriveDrawer.classList.add('hidden');
      els.cardsDeriveDrawer.innerHTML = '';
      return;
    }
    const opts = getCardsDeriveSources();
    if (!opts.some((o) => o.id === ui.cardsDeriveSource)) {
      ui.cardsDeriveSource = opts[0]?.id || '';
    }
    const allEntries = computeCardsDerivationEntries();
    const availableCount = allEntries.filter((e) => e.val).length;
    const preview = allEntries.filter((e) => e.val).slice(0, 3);
    const suitBits = getCardsSuitBitsMap();
    const orderedSuits = getOrderedCardSuits();
    const bitConflicts = getCardSuitBitConflicts(suitBits);
    const rankMap = getCardsRankMap();
    const activePreset = detectRankMapPreset(rankMap);
    const showRankRule = ui.cardsTab === 'ranks';
    const showSuitBits = ui.cardsTab === 'suits';

    const renderDeriveFootHtml = (entries) => {
      const avail = entries.filter((e) => e.val).length;
      const prev = entries.filter((e) => e.val).slice(0, 3);
      return `
        <div class="cas-derive-examples">
          ${prev.length > 0
            ? prev.map((p) => `<span class="cas-derive-ex">${p.labelHtml} → ${p.srcCode} → <strong>${p.val.replace(/</g, '&lt;')}</strong></span>`).join('')
            : '<span class="subtle">No hay palabras rellenas todavía en el casillero de origen elegido.</span>'}
        </div>
        <button type="button" id="btn-cas-derive-apply" class="primary-btn compact-btn"${avail === 0 ? ' disabled' : ''}>Aplicar (${avail})</button>
      `;
    };

    els.cardsDeriveDrawer.classList.remove('hidden');
    els.cardsDeriveDrawer.innerHTML = `
      <div class="cas-derive-head">
        <span class="cas-derive-title">Traer palabras desde otro casillero</span>
        <button type="button" id="btn-cas-derive-close" class="zoom-mini-btn" title="Cerrar">✕</button>
      </div>
      <div class="cas-derive-grid">
        <label class="cas-derive-field">
          <span class="sub-label">Origen</span>
          <select id="sel-cas-derive-src" class="select-input compact-select">
            ${opts.map((o) => `<option value="${o.id}"${ui.cardsDeriveSource === o.id ? ' selected' : ''}>${o.label}</option>`).join('')}
          </select>
        </label>
        ${showRankRule ? `<label class="cas-derive-field">
          <span class="sub-label">Correspondencia rápida</span>
          <select id="sel-cas-derive-rule" class="select-input compact-select">
            <option value="custom"${activePreset === 'custom' ? ' selected' : ''}>Personalizada</option>
            <option value="ten0"${activePreset === 'ten0' ? ' selected' : ''}>10=0, A-9=1-9, J/Q/K=10-12</option>
            <option value="ten0_11"${activePreset === 'ten0_11' ? ' selected' : ''}>10=0, A-9=1-9, J/Q/K=11-13</option>
            <option value="oneBased"${activePreset === 'oneBased' ? ' selected' : ''}>A-K = 1-13</option>
            <option value="zeroBased"${activePreset === 'zeroBased' ? ' selected' : ''}>A-K = 0-12</option>
          </select>
        </label>` : ''}
        ${showSuitBits ? `<div class="cas-derive-field">
          <span class="sub-label">Bits por palo</span>
          <div class="cas-derive-bits-row">
            ${orderedSuits.map((s) => `<label class="cas-derive-bit-chip${bitConflicts.conflictCodes.has(suitBits[s.id]) ? ' conflict' : ''}">
              ${formatSuitTokenHTML(s.id)}
              <input type="text" maxlength="2" data-dbit="${s.id}" value="${suitBits[s.id]}" />
            </label>`).join('')}
          </div>
        </div>` : ''}
        <div class="cas-derive-field">
          <span class="sub-label">Si ya hay palabra</span>
          <div class="segmented compact-seg">
            <button type="button" class="cas-dow-btn${ui.cardsDeriveOverwrite === 'empty' ? ' active' : ''}" data-dow="empty">Solo vacíos</button>
            <button type="button" class="cas-dow-btn${ui.cardsDeriveOverwrite === 'all' ? ' active' : ''}" data-dow="all">Sobrescribir</button>
          </div>
        </div>
      </div>
      ${showRankRule ? `<div class="cas-derive-ranks-wrap">
        <span class="sub-label">Correspondencia por número (número, hex 0-F o 4 bits; vacío = omitir)</span>
        <div class="cas-derive-ranks-row">
          ${CARD_RANKS.map((r) => `<label class="cas-derive-rank-chip">
            <span>${r}</span>
            <input type="text" maxlength="4" data-drank="${r}" value="${rankMap[r] ?? ''}" placeholder="—" />
          </label>`).join('')}
        </div>
      </div>` : ''}
      <div class="cas-derive-foot" id="cas-derive-foot">
        ${renderDeriveFootHtml(allEntries)}
      </div>
    `;

    const bindApplyButton = () => {
      els.cardsDeriveDrawer.querySelector('#btn-cas-derive-apply')?.addEventListener('click', () => {
        if (!data.cards) data.cards = createDefaultCards();
        const latestEntries = computeCardsDerivationEntries();
        const overwrite = ui.cardsDeriveOverwrite === 'all';
        let applied = 0;
        latestEntries.forEach((item) => {
          if (!item.val) return;
          if (!overwrite && item.current && item.current.trim()) return;
          if (ui.cardsTab === 'suits' && ui.cardsSuitMode === '16') {
            data.cards.suitPairConsonants[item.key] = item.val;
          } else if (ui.cardsTab === 'suits' && ui.cardsSuitMode === '64') {
            data.cards.suitTripleWords[item.key] = item.val;
          } else if (ui.cardsTab === 'suits' && ui.cardsSuitMode === '256') {
            data.cards.suitQuadWords[item.key] = item.val;
          } else if (ui.cardsTab === 'ranks' && ui.cardsRankMode === '13') {
            data.cards.rankWords[item.key] = item.val;
          } else if (ui.cardsTab === 'ranks' && ui.cardsRankMode === '169') {
            data.cards.rankPairWords[item.key] = item.val;
          } else if (ui.cardsTab === 'cards') {
            data.cards.words[item.key] = item.val;
          }
          applied++;
        });
        ui.cardsDeriveMsg = `${applied} aplicadas`;
        scheduleSave();
        renderCardsCasilleroView();
      });
    };

    bindApplyButton();

    els.cardsDeriveDrawer.querySelector('#btn-cas-derive-close')?.addEventListener('click', () => {
      ui.cardsDeriveOpen = false;
      renderCardsCasilleroView();
    });
    els.cardsDeriveDrawer.querySelector('#sel-cas-derive-src')?.addEventListener('change', (e) => {
      ui.cardsDeriveSource = e.target.value;
      renderCardsDeriveDrawer(true);
    });
    els.cardsDeriveDrawer.querySelector('#sel-cas-derive-rule')?.addEventListener('change', (e) => {
      const preset = CARD_RANK_MAP_PRESETS[e.target.value];
      if (preset) {
        if (!data.cards) data.cards = createDefaultCards();
        data.cards.rankMap = { ...preset };
        scheduleSave();
        renderCardsDeriveDrawer(true);
      }
    });
    els.cardsDeriveDrawer.querySelectorAll('.cas-derive-rank-chip input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const clean = inp.value.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 4);
        if (inp.value !== clean) inp.value = clean;
        if (!data.cards) data.cards = createDefaultCards();
        if (!data.cards.rankMap) data.cards.rankMap = { ...DEFAULT_CARD_RANK_MAP };
        data.cards.rankMap[inp.dataset.drank] = clean;
        scheduleSave();
        const ruleSel = els.cardsDeriveDrawer.querySelector('#sel-cas-derive-rule');
        if (ruleSel) ruleSel.value = detectRankMapPreset(data.cards.rankMap);
        const foot = els.cardsDeriveDrawer.querySelector('#cas-derive-foot');
        if (foot) {
          foot.innerHTML = renderDeriveFootHtml(computeCardsDerivationEntries());
          bindApplyButton();
        }
      });
    });
    els.cardsDeriveDrawer.querySelectorAll('.cas-dow-btn').forEach((b) => {
      b.addEventListener('click', () => {
        ui.cardsDeriveOverwrite = b.dataset.dow;
        renderCardsDeriveDrawer(true);
      });
    });
    els.cardsDeriveDrawer.querySelectorAll('.cas-derive-bit-chip input').forEach((inp) => {
      inp.addEventListener('change', () => {
        const clean = inp.value.replace(/[^01]/g, '').slice(0, 2);
        if (clean.length === 2) {
          if (!data.cards) data.cards = createDefaultCards();
          data.cards.suitBits[inp.dataset.dbit] = clean;
          syncSuitBitsBootCache(data.cards.suitBits);
          ui.cardsQuadFilter = '';
          scheduleSave();
        }
        renderCardsCasilleroView();
      });
    });
  }

  function renderCardsCasilleroView() {
    if (!els.cardsContent) return;
    if (!data.cards) data.cards = createDefaultCards();
    const cardsData = data.cards;

    els.cardsTabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cardsTab === ui.cardsTab);
    });

    if (els.cardsSubmode) {
      if (ui.cardsTab === 'ranks') {
        els.cardsSubmode.classList.remove('hidden');
        els.cardsSubmode.innerHTML = `
          <button type="button" class="cas-subview-btn${ui.cardsRankMode === '13' ? ' active' : ''}" data-crankmode="13">1 núm.</button>
          <button type="button" class="cas-subview-btn${ui.cardsRankMode === '169' ? ' active' : ''}" data-crankmode="169">Pares</button>
        `;
        els.cardsSubmode.querySelectorAll('[data-crankmode]').forEach((b) => {
          b.addEventListener('click', () => {
            ui.cardsRankMode = b.dataset.crankmode;
            ui.cardsDeriveMsg = '';
            ui.cardsConfirmClear = false;
            renderCardsCasilleroView();
          });
        });
      } else if (ui.cardsTab === 'suits') {
        els.cardsSubmode.classList.remove('hidden');
        els.cardsSubmode.innerHTML = `
          <button type="button" class="cas-subview-btn${ui.cardsSuitMode === '4' ? ' active' : ''}" data-csuitmode="4">1 palo</button>
          <button type="button" class="cas-subview-btn${ui.cardsSuitMode === '16' ? ' active' : ''}" data-csuitmode="16">Pares</button>
          <button type="button" class="cas-subview-btn${ui.cardsSuitMode === '64' ? ' active' : ''}" data-csuitmode="64">Tríos</button>
          <button type="button" class="cas-subview-btn${ui.cardsSuitMode === '256' ? ' active' : ''}" data-csuitmode="256">Cuartetos</button>
        `;
        els.cardsSubmode.querySelectorAll('[data-csuitmode]').forEach((b) => {
          b.addEventListener('click', () => {
            ui.cardsSuitMode = b.dataset.csuitmode;
            ui.cardsDeriveMsg = '';
            ui.cardsConfirmClear = false;
            renderCardsCasilleroView();
          });
        });
      } else {
        els.cardsSubmode.classList.add('hidden');
        els.cardsSubmode.innerHTML = '';
      }
    }

    const canDerive =
      ui.cardsTab === 'cards' ||
      ui.cardsTab === 'ranks' ||
      (ui.cardsTab === 'suits' && ['16', '64', '256'].includes(ui.cardsSuitMode));
    const canClear = ui.cardsTab !== 'suits' || ui.cardsSuitMode !== '4';

    if (els.btnCardsDerive) {
      els.btnCardsDerive.classList.toggle('hidden', !canDerive);
      els.btnCardsDerive.classList.toggle('active', canDerive && ui.cardsDeriveOpen);
    }
    if (els.btnCardsClear) {
      els.btnCardsClear.classList.toggle('hidden', !canClear);
      els.btnCardsClear.classList.toggle('confirming', ui.cardsConfirmClear);
      els.btnCardsClear.textContent = ui.cardsConfirmClear ? '¿Confirmar?' : 'Vaciar';
    }
    if (els.cardsStatus) {
      els.cardsStatus.textContent = ui.cardsDeriveMsg || '';
      els.cardsStatus.classList.toggle('hidden', !ui.cardsDeriveMsg);
    }
    if (els.btnCardsExport) {
      const scope = getCardsExportScopeInfo();
      els.btnCardsExport.title = `Exportar ${scope.label} (.json)`;
      els.btnCardsExport.setAttribute('aria-label', `Exportar ${scope.label}`);
    }
    if (els.btnCardsImport) {
      els.btnCardsImport.title = 'Importar un casillero de cartas (.json); se combinan sus asociaciones';
      els.btnCardsImport.setAttribute('aria-label', 'Importar casillero de cartas');
    }
    if (els.btnCardsSearchClear) {
      els.btnCardsSearchClear.classList.toggle('hidden', !ui.cardsSearch);
    }

    renderCardsDeriveDrawer(canDerive);

    const q = normalizeLettersRaw(ui.cardsSearch).trim();
    els.cardsContent.innerHTML = '';
    const frag = document.createDocumentFragment();

    const makeTileInput = (value, placeholder, onInput) => {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'cas-tile-input';
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      inp.placeholder = placeholder || '—';
      inp.value = value || '';
      inp.addEventListener('input', () => {
        ui.cardsDeriveMsg = '';
        ui.cardsConfirmClear = false;
        onInput(inp.value);
        scheduleSave();
      });
      return inp;
    };

    const orderedSuits = getOrderedCardSuits();
    const orderedPairs = getOrderedSuitPairs();
    const orderedTriples = getOrderedSuitTriples();

    if (ui.cardsTab === 'cards') {
      orderedSuits.forEach((s) => {
        const list = CARD_RANKS.map((r) => r + s.id).filter((cid) => {
          if (!q) return true;
          const w = normalizeLettersRaw(cardsData.words[cid] || '');
          const codeTxt = normalizeLettersRaw(`${cid} ${cid.slice(0, -1)}${s.symbol} ${s.name}`);
          return w.includes(q) || codeTxt.includes(q);
        });
        if (list.length === 0) return;

        const sec = document.createElement('div');
        sec.className = 'cas-cards-section';
        const head = document.createElement('div');
        head.className = 'cas-cards-sec-head';
        head.innerHTML = `${formatSuitTokenHTML(s.id)}<span>${s.name}</span>`;
        sec.appendChild(head);

        const grid = document.createElement('div');
        grid.className = 'cas-cards-grid';
        list.forEach((cid) => {
          const tile = document.createElement('div');
          tile.className = 'cas-tile';
          const codeEl = document.createElement('span');
          codeEl.className = 'cas-tile-code';
          codeEl.innerHTML = formatCardBadgeHTML(cid);
          const inp = makeTileInput(cardsData.words[cid], '—', (val) => {
            if (val.trim()) cardsData.words[cid] = val.trim().slice(0, 60);
            else delete cardsData.words[cid];
          });
          tile.appendChild(codeEl);
          tile.appendChild(inp);
          grid.appendChild(tile);
        });
        sec.appendChild(grid);
        frag.appendChild(sec);
      });
    } else if (ui.cardsTab === 'pao') {
      orderedSuits.forEach((s) => {
        const list = CARD_RANKS.map((r) => r + s.id).filter((cid) => {
          if (!q) return true;
          const e = cardsData.pao[cid] || {};
          const txt = normalizeLettersRaw(`${cid} ${s.name} ${e.p || ''} ${e.a || ''} ${e.o || ''}`);
          return txt.includes(q);
        });
        if (list.length === 0) return;

        const sec = document.createElement('div');
        sec.className = 'cas-cards-section';
        const head = document.createElement('div');
        head.className = 'cas-cards-sec-head';
        head.innerHTML = `${formatSuitTokenHTML(s.id)}<span>${s.name}</span>`;
        sec.appendChild(head);

        const grid = document.createElement('div');
        grid.className = 'cas-pao-grid';
        list.forEach((cid) => {
          const entry = cardsData.pao[cid] || { p: '', a: '', o: '' };
          const row = document.createElement('div');
          row.className = 'cas-pao-row';
          const badge = document.createElement('span');
          badge.className = 'cas-tile-code';
          badge.innerHTML = formatCardBadgeHTML(cid);
          row.appendChild(badge);
          [
            ['p', 'Persona'],
            ['a', 'Acción'],
            ['o', 'Objeto']
          ].forEach(([field, ph]) => {
            const inp = makeTileInput(entry[field], ph, (val) => {
              if (!cardsData.pao[cid]) cardsData.pao[cid] = { p: '', a: '', o: '' };
              cardsData.pao[cid][field] = val.trim().slice(0, 40);
              const eNow = cardsData.pao[cid];
              if (!eNow.p && !eNow.a && !eNow.o) delete cardsData.pao[cid];
            });
            row.appendChild(inp);
          });
          grid.appendChild(row);
        });
        sec.appendChild(grid);
        frag.appendChild(sec);
      });
    } else if (ui.cardsTab === 'ranks') {
      if (ui.cardsRankMode === '13') {
        const grid = document.createElement('div');
        grid.className = 'cas-cards-grid';
        CARD_RANKS.filter((r) => {
          if (!q) return true;
          return normalizeLettersRaw(`${r} ${cardsData.rankWords[r] || ''}`).includes(q);
        }).forEach((r) => {
          const tile = document.createElement('div');
          tile.className = 'cas-tile';
          const codeEl = document.createElement('span');
          codeEl.className = 'cas-tile-code';
          codeEl.textContent = r;
          const inp = makeTileInput(cardsData.rankWords[r], '—', (val) => {
            if (val.trim()) cardsData.rankWords[r] = val.trim().slice(0, 60);
            else delete cardsData.rankWords[r];
          });
          tile.appendChild(codeEl);
          tile.appendChild(inp);
          grid.appendChild(tile);
        });
        frag.appendChild(grid);
      } else {
        if (!q) {
          const filterBar = document.createElement('div');
          filterBar.className = 'cas-rank-filter-row';
          CARD_RANKS.forEach((r1) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `auto-btn${ui.cardsRankFilter === r1 ? ' active' : ''}`;
            btn.textContent = `${r1}-*`;
            btn.addEventListener('click', () => {
              ui.cardsRankFilter = r1;
              renderCardsCasilleroView();
            });
            filterBar.appendChild(btn);
          });
          frag.appendChild(filterBar);
        }

        const pairKeys = q
          ? ALL_CARD_RANK_PAIRS.filter((k) => {
              const [a, b] = k.split('|');
              return normalizeLettersRaw(`${a}${b} ${a}·${b} ${cardsData.rankPairWords[k] || ''}`).includes(q);
            })
          : CARD_RANKS.map((r2) => `${ui.cardsRankFilter}|${r2}`);

        const grid = document.createElement('div');
        grid.className = 'cas-cards-grid';
        pairKeys.forEach((key) => {
          const [a, b] = key.split('|');
          const tile = document.createElement('div');
          tile.className = 'cas-tile';
          const codeEl = document.createElement('span');
          codeEl.className = 'cas-tile-code';
          codeEl.textContent = `${a}·${b}`;
          const inp = makeTileInput(cardsData.rankPairWords[key], '—', (val) => {
            if (val.trim()) cardsData.rankPairWords[key] = val.trim().slice(0, 60);
            else delete cardsData.rankPairWords[key];
          });
          tile.appendChild(codeEl);
          tile.appendChild(inp);
          grid.appendChild(tile);
        });
        frag.appendChild(grid);
      }
    } else if (ui.cardsTab === 'suits') {
      const suitBits = getCardsSuitBitsMap();
      const bitConflicts = getCardSuitBitConflicts(suitBits);
      if (bitConflicts.hasConflict) {
        const warnEl = document.createElement('div');
        warnEl.className = 'cas-warning';
        warnEl.textContent = bitConflicts.message;
        frag.appendChild(warnEl);
      }
      if (ui.cardsSuitMode === '4') {
        const grid = document.createElement('div');
        grid.className = 'cas-simple-grid';
        orderedSuits.forEach((s) => {
          const curBits = suitBits[s.id] || '00';
          const card = document.createElement('div');
          card.className = `cas-simple-card${bitConflicts.conflictCodes.has(curBits) ? ' conflict' : ''}`;
          const badge = document.createElement('div');
          badge.className = 'cas-digit-badge';
          badge.innerHTML = formatSuitTokenHTML(s.id);
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'cas-simple-input';
          inp.maxLength = 2;
          inp.placeholder = '00–11';
          inp.value = curBits;
          inp.addEventListener('change', () => {
            const clean = inp.value.replace(/[^01]/g, '').slice(0, 2);
            if (clean.length === 2) {
              cardsData.suitBits[s.id] = clean;
              syncSuitBitsBootCache(cardsData.suitBits);
              ui.cardsQuadFilter = '';
              scheduleSave();
            }
            renderCardsCasilleroView();
          });
          card.appendChild(badge);
          card.appendChild(inp);
          grid.appendChild(card);
        });
        frag.appendChild(grid);
      } else if (ui.cardsSuitMode === '16') {
        const grid = document.createElement('div');
        grid.className = 'cas-cards-grid cas-cards-grid-4col';
        orderedPairs.filter((pid) => {
          if (!q) return true;
          const syms = pid.split('').map((id) => CARD_SUITS.find((s) => s.id === id)?.symbol || '').join('');
          const b4 = getCardQuadBits(pid);
          return normalizeLettersRaw(`${pid} ${syms} ${b4} ${cardsData.suitPairConsonants[pid] || ''}`).includes(q);
        }).forEach((pid) => {
          const b4 = getCardQuadBits(pid);
          const tile = document.createElement('div');
          tile.className = 'cas-tile is-stacked-tile';
          const codeEl = document.createElement('span');
          codeEl.className = 'cas-tile-code is-stacked';
          codeEl.innerHTML = `${formatCardSuitSeqHTML(pid)}<span class="cas-bin-line">${b4}</span>`;
          const inp = makeTileInput(cardsData.suitPairConsonants[pid], 'Cons.', (val) => {
            if (val.trim()) cardsData.suitPairConsonants[pid] = val.trim().slice(0, 12);
            else delete cardsData.suitPairConsonants[pid];
          });
          tile.appendChild(codeEl);
          tile.appendChild(inp);
          grid.appendChild(tile);
        });
        frag.appendChild(grid);
      } else if (ui.cardsSuitMode === '64') {
        const grid = document.createElement('div');
        grid.className = 'cas-cards-grid cas-cards-grid-4col';
        orderedTriples.filter((tr) => {
          if (!q) return true;
          const syms = tr.split('').map((id) => CARD_SUITS.find((s) => s.id === id)?.symbol || '').join('');
          const b6 = getCardQuadBits(tr);
          return normalizeLettersRaw(`${tr} ${syms} ${b6} ${cardsData.suitTripleWords[tr] || ''}`).includes(q);
        }).forEach((tr) => {
          const b6 = getCardQuadBits(tr);
          const tile = document.createElement('div');
          tile.className = 'cas-tile is-stacked-tile';
          const codeEl = document.createElement('span');
          codeEl.className = 'cas-tile-code is-stacked';
          codeEl.innerHTML = `${formatCardSuitSeqHTML(tr)}<span class="cas-bin-line">${b6.slice(0, 3)}/${b6.slice(3)}</span>`;
          const inp = makeTileInput(cardsData.suitTripleWords[tr], '—', (val) => {
            if (val.trim()) cardsData.suitTripleWords[tr] = val.trim().slice(0, 60);
            else delete cardsData.suitTripleWords[tr];
          });
          tile.appendChild(codeEl);
          tile.appendChild(inp);
          grid.appendChild(tile);
        });
        frag.appendChild(grid);
      } else {
        if (!ui.cardsQuadFilter || !orderedPairs.includes(ui.cardsQuadFilter)) {
          ui.cardsQuadFilter = orderedPairs[0];
        }
        if (!q) {
          const filterBar = document.createElement('div');
          filterBar.className = 'cas-rank-filter-row';
          orderedPairs.forEach((pid) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `auto-btn${ui.cardsQuadFilter === pid ? ' active' : ''}`;
            btn.innerHTML = formatCardSuitSeqHTML(pid);
            btn.addEventListener('click', () => {
              ui.cardsQuadFilter = pid;
              renderCardsCasilleroView();
            });
            filterBar.appendChild(btn);
          });
          frag.appendChild(filterBar);
        }
        const quads = q
          ? getOrderedSuitQuads().filter((qd) => {
              const syms = qd.split('').map((id) => CARD_SUITS.find((s) => s.id === id)?.symbol || '').join('');
              const b8 = getCardQuadBits(qd);
              return normalizeLettersRaw(`${qd} ${syms} ${b8} ${cardsData.suitQuadWords[qd] || ''}`).includes(q);
            })
          : orderedPairs.map((p2) => ui.cardsQuadFilter + p2);

        const grid = document.createElement('div');
        grid.className = 'cas-cards-grid cas-cards-grid-4col';
        quads.forEach((qd) => {
          const b8 = getCardQuadBits(qd);
          const tile = document.createElement('div');
          tile.className = 'cas-tile is-stacked-tile';
          const codeEl = document.createElement('span');
          codeEl.className = 'cas-tile-code is-stacked';
          codeEl.innerHTML = `${formatCardSuitSeqHTML(qd)}<span class="cas-bin-line">${b8.slice(0, 4)}/${b8.slice(4)}</span>`;
          const inp = makeTileInput(cardsData.suitQuadWords[qd], '—', (val) => {
            if (val.trim()) cardsData.suitQuadWords[qd] = val.trim().slice(0, 60);
            else delete cardsData.suitQuadWords[qd];
          });
          tile.appendChild(codeEl);
          tile.appendChild(inp);
          grid.appendChild(tile);
        });
        frag.appendChild(grid);
      }
    }

    if (frag.childElementCount === 0) {
      els.cardsContent.innerHTML =
        '<div class="cas-empty-msg">No hay casillas que coincidan con el filtro actual.</div>';
      return;
    }
    els.cardsContent.appendChild(frag);
  }

  function renderAll() {
    renderTopBar();
    if (ui.discipline === 'cards') {
      renderCardsCasilleroView();
      return;
    }
    if (getCurrentMode(ui.discipline) === 'simple') {
      renderSimpleView();
    } else {
      renderAdvancedView();
    }
  }

  function clearSearch(focusInput = false) {
    ui.search = '';
    els.searchInput.value = '';
    updateSearchClearButton();
    if (getCurrentMode(ui.discipline) === 'advanced') {
      renderAdvancedView();
      if (focusInput) els.searchInput.focus();
    }
  }

  function mergeCardsPayload(existing, raw) {
    if (!isPlainObject(raw) || hasDangerousKeys(raw)) return null;
    const incoming = validateCardsPayload(raw);
    if (!incoming) return null;
    const next = { ...(existing || createDefaultCards()) };
    const mapFields = [
      'words',
      'rankWords',
      'rankPairWords',
      'suitPairConsonants',
      'suitTripleWords',
      'suitQuadWords'
    ];

    mapFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(raw, field)) {
        next[field] = { ...(next[field] || {}), ...incoming[field] };
      }
    });

    if (Object.prototype.hasOwnProperty.call(raw, 'pao')) {
      next.pao = { ...(next.pao || {}) };
      Object.entries(incoming.pao).forEach(([cardId, entry]) => {
        next.pao[cardId] = { ...(next.pao[cardId] || {}), ...entry };
      });
    }

    if (isPlainObject(raw.rankMap)) {
      next.rankMap = { ...(next.rankMap || DEFAULT_CARD_RANK_MAP) };
      CARD_RANKS.forEach((rank) => {
        if (Object.prototype.hasOwnProperty.call(raw.rankMap, rank)) {
          next.rankMap[rank] = incoming.rankMap[rank];
        }
      });
    }

    if (isPlainObject(raw.suitBits)) {
      next.suitBits = { ...(next.suitBits || createDefaultCards().suitBits) };
      CARD_SUITS.forEach((suit) => {
        if (Object.prototype.hasOwnProperty.call(raw.suitBits, suit.id)) {
          next.suitBits[suit.id] = incoming.suitBits[suit.id];
        }
      });
    }

    return validateCardsPayload(next);
  }

  function mergeBinariesPayload(existing, raw) {
    if (!isPlainObject(raw) || hasDangerousKeys(raw)) return null;
    const incoming = validateBinariesPayload(raw);
    if (!incoming) return null;
    const next = { ...(existing || createDefaultBinaries()) };
    if (raw.mode === 'simple' || raw.mode === 'advanced') next.mode = raw.mode;

    ['simpleNumbersByBits', 'simpleLettersByBits', 'wordsByBits'].forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(raw, field)) return;
      next[field] = { ...(next[field] || {}) };
      ['2', '3', '4'].forEach((bits) => {
        if (!isPlainObject(raw[field]?.[bits])) return;
        next[field][bits] = { ...(next[field][bits] || {}), ...incoming[field][bits] };
      });
    });

    return validateBinariesPayload(next);
  }

  function getCardsExportScopeInfo() {
    const cards = data.cards || createDefaultCards();
    if (ui.cardsTab === 'pao') return { label: 'PAO', fileLabel: 'pao', data: { pao: cards.pao } };
    if (ui.cardsTab === 'cards') return { label: '52 cartas', fileLabel: 'cartas-52', data: { words: cards.words } };
    if (ui.cardsTab === 'ranks') {
      return ui.cardsRankMode === '169'
        ? { label: 'pares de números', fileLabel: 'pares-numeros', data: { rankPairWords: cards.rankPairWords } }
        : { label: 'números', fileLabel: 'numeros', data: { rankWords: cards.rankWords } };
    }
    if (ui.cardsSuitMode === '64') {
      return { label: 'tríos de palos', fileLabel: 'palos-trios', data: { suitTripleWords: cards.suitTripleWords } };
    }
    if (ui.cardsSuitMode === '256') {
      return {
        label: 'cuartetos y pares para 4 cartas',
        fileLabel: 'palos-cuartetos-y-pares',
        data: { suitQuadWords: cards.suitQuadWords, rankPairWords: cards.rankPairWords }
      };
    }
    if (ui.cardsSuitMode === '16') {
      return { label: 'pares de palos', fileLabel: 'pares-palos', data: { suitPairConsonants: cards.suitPairConsonants } };
    }
    return { label: 'palos', fileLabel: 'palos', data: { suitBits: cards.suitBits } };
  }

  // --- EXPORTAR / IMPORTAR CASILLERO (SOLO DISCIPLINA ACTIVA + VALIDACIÓN ESTRICTA) ---
  function exportCasilleroFile() {
    saveNow();
    const disc = ui.discipline;
    const cardsScope = disc === 'cards' ? getCardsExportScopeInfo() : null;
    const discLabel = disc === 'decimals'
      ? 'decimales'
      : disc === 'hex'
        ? 'hex'
        : disc === 'cards'
          ? cardsScope.fileLabel
          : 'binarios';
    const compactData =
      disc === 'decimals'
        ? compactDecimalsForExport(data.decimals) || {}
        : disc === 'hex'
          ? compactDecimalsForExport(data.hex) || {}
          : disc === 'cards'
            ? compactCardsForExport(cardsScope.data) || {}
            : compactBinariesForExport(data.binaries) || {};
    const payload = {
      type: 'speed-memory-casillero',
      version: CASILLERO_VERSION,
      discipline: disc,
      exportedAt: new Date().toISOString(),
      data: compactData
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `speed-memory-casillero-${discLabel}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importCasilleroFile(file) {
    if (!file) return;
    ui.importError = '';
    resetClearAllConfirm();

    const showImportError = (msg) => {
      ui.importError = msg;
      if (ui.discipline === 'cards') {
        ui.cardsDeriveMsg = msg;
        renderCardsCasilleroView();
      } else {
        els.advWarning.textContent = msg;
        els.advWarning.classList.remove('hidden');
      }
    };

    if (file.size > MAX_IMPORT_BYTES) {
      showImportError('Archivo rechazado: supera el tamaño máximo permitido (2 MB).');
      return;
    }

    try {
      const parsed = JSON.parse(await file.text());
      if (!isPlainObject(parsed) || hasDangerousKeys(parsed)) {
        showImportError('Archivo incompatible o corrupto: formato no válido.');
        return;
      }

      if (parsed.type !== 'speed-memory-casillero' || parsed.version !== CASILLERO_VERSION) {
        showImportError(
          'Archivo incompatible: solo se admiten archivos de casillero de la versión actual (v3).'
        );
        return;
      }

      if (parsed.discipline !== ui.discipline) {
        const expected =
          ui.discipline === 'decimals'
            ? 'Decimales'
            : ui.discipline === 'hex'
              ? 'Hex'
              : ui.discipline === 'cards'
                ? 'Cartas'
                : 'Binarios';
        showImportError(
          `Archivo incompatible con esta pestaña: este archivo no corresponde a ${expected}.`
        );
        return;
      }

      const validated =
        ui.discipline === 'decimals'
          ? validateDecimalsPayload(parsed.data)
          : ui.discipline === 'hex'
            ? validateHexPayload(parsed.data)
            : ui.discipline === 'cards'
              ? mergeCardsPayload(data.cards, parsed.data)
              : mergeBinariesPayload(data.binaries, parsed.data);

      if (!validated) {
        showImportError(
          'Archivo rechazado: el contenido del casillero está dañado o no es compatible.'
        );
        return;
      }

      data[ui.discipline] = validated;
      ui.editingChipDigit = null;
      if (ui.discipline === 'cards') {
        ui.cardsDeriveMsg = 'Casillero de cartas importado; las asociaciones se combinaron con las actuales.';
      }
      await saveNow();
      renderAll();
    } catch {
      showImportError('No se pudo leer el archivo: no es un JSON válido.');
    }
  }

  async function importBinaryIntoHex() {
    if (ui.discipline !== 'hex') return;
    resetClearAllConfirm();
    const binWords4 = data.binaries?.wordsByBits?.[4] || {};
    const targetWords = data.hex.words;
    let importedCount = 0;

    Object.entries(binWords4).forEach(([binCode, word]) => {
      if (!word || !word.trim()) return;
      if (binCode.length !== 4 && binCode.length !== 8 && binCode.length !== 12) return;
      if (!/^[01]+$/.test(binCode)) return;
      let hexCode = '';
      for (let i = 0; i < binCode.length; i += 4) {
        hexCode += parseInt(binCode.slice(i, i + 4), 2).toString(16).toUpperCase();
      }
      if (!(targetWords[hexCode] || '').trim()) {
        targetWords[hexCode] = word.trim();
        importedCount++;
      }
    });

    if (importedCount === 0) {
      ui.importError =
        'No se encontraron palabras nuevas en tu casillero binario de 4 bits (1–3 filas) para importar.';
      updateAdvancedDerivedAndConflicts();
      return;
    }

    ui.importError = '';
    await saveNow();
    renderAdvancedView();
  }

  async function importDecimalsIntoBinary() {
    if (ui.discipline !== 'binaries') return;
    resetClearAllConfirm();
    const bits = ui.binaryBits;
    const baseCodes = generateBinaryCodes(bits);
    const numMap = data.binaries.simpleNumbersByBits?.[bits] || {};

    const primaryNumByChunk = new Map();
    baseCodes.forEach((c) => {
      const nums = parseBinaryNumberList(numMap[c] || '');
      if (nums.length > 0) primaryNumByChunk.set(c, nums[0]);
    });

    if (primaryNumByChunk.size === 0) {
      ui.importError =
        'Asocia las cadenas de binarios a números en "1 fila" antes de importar el casillero decimal.';
      updateAdvancedDerivedAndConflicts();
      return;
    }

    const decWords = data.decimals?.words || {};
    const targetWords = data.binaries.wordsByBits[bits];
    const codes = getCodesForAdvancedView();
    let importedCount = 0;

    codes.forEach((code) => {
      if ((targetWords[code] || '').trim()) return;
      let combinedNum = '';
      let valid = true;
      for (let i = 0; i < code.length; i += bits) {
        const chunk = code.slice(i, i + bits);
        const num = primaryNumByChunk.get(chunk);
        if (!num) {
          valid = false;
          break;
        }
        combinedNum += num;
      }
      if (!valid || !combinedNum) return;
      const decWord = (decWords[combinedNum] || '').trim();
      if (decWord) {
        targetWords[code] = decWord;
        importedCount++;
      }
    });

    if (importedCount === 0) {
      ui.importError =
        'No se encontraron palabras nuevas en tu casillero decimal para los números asociados.';
      updateAdvancedDerivedAndConflicts();
      return;
    }

    ui.importError = '';
    await saveNow();
    renderAdvancedView();
  }

  // --- EVENTOS DEL MODAL ---
  if (els.btnImportDecimals) {
    els.btnImportDecimals.addEventListener('click', () => {
      if (ui.discipline === 'hex') {
        importBinaryIntoHex();
      } else {
        importDecimalsIntoBinary();
      }
    });
  }

  els.btnClose.addEventListener('click', () => close());

  els.modal.addEventListener('pointerdown', (e) => {
    if (e.target === els.modal && (e.pointerType !== 'mouse' || e.button === 0)) {
      close();
    }
  });

  const switchCasDiscipline = (next) => {
    if (!next || next === ui.discipline) return;
    ui.discipline = next;
    ui.binaryRenderLimit = 256;
    ui.hexRenderLimit = 256;
    ui.editingChipDigit = null;
    ui.importError = '';
    resetClearAllConfirm();
    ui.search = '';
    els.searchInput.value = '';
    updateSearchClearButton();
    renderAll();
  };

  els.discBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      if (btn.dataset.discGroup === 'numbers') {
        if (!['binaries', 'decimals', 'hex'].includes(ui.discipline)) {
          switchCasDiscipline('decimals');
        }
        return;
      }
      switchCasDiscipline(btn.dataset.disc);
    });
  });

  els.numSysBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      switchCasDiscipline(btn.dataset.disc);
    });
  });

  els.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.casMode;
      if (nextMode !== 'simple' && nextMode !== 'advanced') return;
      if (data[ui.discipline].mode === nextMode) return;
      data[ui.discipline].mode = nextMode;
      ui.editingChipDigit = null;
      ui.importError = '';
      resetClearAllConfirm();
      scheduleSave();
      renderAll();
    });
  });

  els.binBitsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextBits = Number(btn.dataset.bits);
      if (nextBits === ui.binaryBits) return;
      ui.binaryBits = nextBits;
      resetClearAllConfirm();
      renderAll();
    });
  });

  els.btnSimpleDefault.addEventListener('click', () => {
    if (ui.discipline === 'decimals') {
      data.decimals.simpleLetters = { ...STANDARD_DECIMAL_LETTERS };
    } else if (ui.discipline === 'hex') {
      const nextMap = createEmptyHexSimpleMap();
      const srcLet = data.binaries?.simpleLettersByBits?.[4] || {};
      const srcNum = data.binaries?.simpleNumbersByBits?.[4] || {};
      HEX_DIGITS.forEach((hexChar) => {
        const bin4 = parseInt(hexChar, 16).toString(2).padStart(4, '0');
        nextMap[hexChar] = srcLet[bin4] || formatTokenList(srcNum[bin4] || '');
      });
      data.hex.simpleLetters = nextMap;
    } else {
      const nextMap = {};
      generateBinaryCodes(ui.binaryBits).forEach((code, idx) => {
        nextMap[code] = String(idx);
      });
      data.binaries.simpleNumbersByBits[ui.binaryBits] = nextMap;
    }
    scheduleSave();
    renderSimpleView();
  });

  els.btnSimpleClear.addEventListener('click', () => {
    if (ui.discipline === 'decimals') {
      data.decimals.simpleLetters = createEmptyDecimalSimpleMap();
    } else if (ui.discipline === 'hex') {
      data.hex.simpleLetters = createEmptyHexSimpleMap();
    } else {
      data.binaries.simpleNumbersByBits[ui.binaryBits] = {};
      data.binaries.simpleLettersByBits[ui.binaryBits] = {};
    }
    scheduleSave();
    renderSimpleView();
  });

  els.searchInput.addEventListener('input', () => {
    ui.importError = '';
    ui.search = els.searchInput.value;
    renderAdvancedView();
  });

  // Pulsar Enter en el buscador salta directamente a escribir en la casilla encontrada
  els.searchInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();

    const qRaw = ui.search.trim();
    const qNorm = normalizeLettersRaw(qRaw);
    const tiles = Array.from(els.advancedGrid.querySelectorAll('.cas-tile'));
    if (tiles.length === 0) return;

    const exactTile = qRaw
      ? tiles.find(
          (t) => t.dataset.code === qNorm || t.dataset.code.toUpperCase() === qRaw.toUpperCase()
        )
      : null;
    const targetTile = exactTile || tiles[0];
    const targetInput = targetTile?.querySelector('.cas-tile-input');
    if (targetInput) {
      targetInput.focus();
      targetInput.select();
    }
  });

  if (els.btnSearchClear) {
    els.btnSearchClear.addEventListener('click', () => {
      clearSearch(true);
    });
  }

  if (els.btnCasExport) {
    els.btnCasExport.addEventListener('click', exportCasilleroFile);
  }

  if (els.btnCasImport && els.inputCasImport) {
    els.btnCasImport.addEventListener('click', () => els.inputCasImport.click());
    els.inputCasImport.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      await importCasilleroFile(file);
      els.inputCasImport.value = '';
    });
  }

  if (els.btnCardsExport) {
    els.btnCardsExport.addEventListener('click', exportCasilleroFile);
  }

  if (els.btnCardsImport && els.inputCardsImport) {
    els.btnCardsImport.addEventListener('click', () => els.inputCardsImport.click());
    els.inputCardsImport.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      await importCasilleroFile(file);
      els.inputCardsImport.value = '';
    });
  }

  els.filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filter = btn.dataset.filter || 'all';
      renderAdvancedView();
    });
  });

  els.cardsTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTab = btn.dataset.cardsTab;
      if (!nextTab || nextTab === ui.cardsTab) return;
      ui.cardsTab = nextTab;
      ui.cardsDeriveMsg = '';
      ui.cardsConfirmClear = false;
      renderCardsCasilleroView();
    });
  });

  if (els.cardsSearchInput) {
    els.cardsSearchInput.addEventListener('input', () => {
      ui.cardsSearch = els.cardsSearchInput.value;
      renderCardsCasilleroView();
    });
  }

  if (els.btnCardsSearchClear) {
    els.btnCardsSearchClear.addEventListener('click', () => {
      ui.cardsSearch = '';
      if (els.cardsSearchInput) {
        els.cardsSearchInput.value = '';
        els.cardsSearchInput.focus();
      }
      renderCardsCasilleroView();
    });
  }

  if (els.btnCardsDerive) {
    els.btnCardsDerive.addEventListener('click', () => {
      ui.cardsDeriveOpen = !ui.cardsDeriveOpen;
      ui.cardsDeriveMsg = '';
      ui.cardsConfirmClear = false;
      renderCardsCasilleroView();
    });
  }

  if (els.btnCardsClear) {
    els.btnCardsClear.addEventListener('click', () => {
      if (!ui.cardsConfirmClear) {
        ui.cardsConfirmClear = true;
        renderCardsCasilleroView();
        return;
      }
      ui.cardsConfirmClear = false;
      if (!data.cards) data.cards = createDefaultCards();
      if (ui.cardsTab === 'cards') data.cards.words = {};
      else if (ui.cardsTab === 'pao') data.cards.pao = {};
      else if (ui.cardsTab === 'ranks') {
        if (ui.cardsRankMode === '13') data.cards.rankWords = {};
        else data.cards.rankPairWords = {};
      } else if (ui.cardsTab === 'suits') {
        if (ui.cardsSuitMode === '16') data.cards.suitPairConsonants = {};
        else if (ui.cardsSuitMode === '64') data.cards.suitTripleWords = {};
        else if (ui.cardsSuitMode === '256') data.cards.suitQuadWords = {};
      }
      ui.cardsDeriveMsg = 'Vaciado';
      scheduleSave();
      renderCardsCasilleroView();
    });
  }

  // --- API PÚBLICA CONSUMIDA POR app.js ---
  async function loadFromDB() {
    const saved = await window.SpeedMemoryDB.get('casillero', null);
    data = loadLocalStorageData(saved);
    syncSuitBitsBootCache(data.cards?.suitBits);
  }

  async function init() {
    await loadFromDB();
  }

  async function reload() {
    await loadFromDB();
    ui.editingChipDigit = null;
    ui.importError = '';
    resetClearAllConfirm();
    if (ui.open) renderAll();
  }

  function getData() {
    return structuredClone(data);
  }

  function open(discipline = 'decimals', binaryBits = 3, opts = {}) {
    ui.discipline = ['binaries', 'decimals', 'hex', 'cards'].includes(discipline)
      ? discipline
      : 'decimals';
    ui.binaryBits = [2, 3, 4].includes(Number(binaryBits)) ? Number(binaryBits) : 3;
    if (opts && typeof opts === 'object') {
      if (ui.discipline === 'decimals' && ['1', '2', '3'].includes(String(opts.subview))) {
        ui.decimalSubview = String(opts.subview);
      } else if (ui.discipline === 'binaries' && ['1', '2', '3'].includes(String(opts.subview))) {
        ui.binarySubview = String(opts.subview);
      } else if (ui.discipline === 'hex' && ['1', '2', '3'].includes(String(opts.subview))) {
        ui.hexSubview = String(opts.subview);
      } else if (ui.discipline === 'cards') {
        if (['cards', 'pao', 'ranks', 'suits'].includes(opts.cardsTab)) {
          ui.cardsTab = opts.cardsTab;
        }
        if (['13', '169'].includes(String(opts.cardsRankMode))) {
          ui.cardsRankMode = String(opts.cardsRankMode);
        }
        if (['4', '16', '64', '256'].includes(String(opts.cardsSuitMode))) {
          ui.cardsSuitMode = String(opts.cardsSuitMode);
        }
      }
    }
    ui.binaryRenderLimit = 256;
    ui.hexRenderLimit = 256;
    ui.editingChipDigit = null;
    ui.importError = '';
    resetClearAllConfirm();
    ui.search = '';
    els.searchInput.value = '';
    ui.cardsSearch = '';
    if (els.cardsSearchInput) els.cardsSearchInput.value = '';
    ui.cardsDeriveMsg = '';
    ui.cardsConfirmClear = false;
    updateSearchClearButton();
    ui.open = true;
    els.modal.classList.remove('hidden');
    renderAll();
    if (
      ui.discipline !== 'cards' &&
      els.searchInput &&
      getCurrentMode(ui.discipline) === 'advanced' &&
      !window.matchMedia('(max-width: 960px)').matches
    ) {
      requestAnimationFrame(() => {
        if (ui.open && ui.discipline !== 'cards' && getCurrentMode(ui.discipline) === 'advanced') {
          els.searchInput.focus();
        }
      });
    }
  }

  function close() {
    if (!ui.open) return;
    ui.open = false;
    ui.editingChipDigit = null;
    ui.importError = '';
    resetClearAllConfirm();
    ui.search = '';
    els.searchInput.value = '';
    updateSearchClearButton();
    els.modal.classList.add('hidden');
    saveNow();
    window.dispatchEvent(new CustomEvent('speed-memory-casillero-updated'));
  }

  function handleEscape() {
    if (!ui.open) return;
    if (ui.discipline === 'cards') {
      if (ui.cardsConfirmClear) {
        ui.cardsConfirmClear = false;
        renderCardsCasilleroView();
        return;
      }
      if (ui.cardsDeriveOpen) {
        ui.cardsDeriveOpen = false;
        renderCardsCasilleroView();
        return;
      }
      if (ui.cardsSearch.length > 0) {
        ui.cardsSearch = '';
        if (els.cardsSearchInput) els.cardsSearchInput.value = '';
        renderCardsCasilleroView();
        return;
      }
      close();
      return;
    }
    if (ui.confirmClearAll) {
      resetClearAllConfirm();
      updateAdvancedDerivedAndConflicts();
      return;
    }
    if (ui.editingChipDigit !== null) {
      ui.editingChipDigit = null;
      updateAdvancedDerivedAndConflicts();
      return;
    }
    if (getCurrentMode(ui.discipline) === 'advanced' && ui.search.length > 0) {
      clearSearch(false);
      return;
    }
    close();
  }

  function isOpen() {
    return ui.open;
  }

  function getHotkeyLookup(discipline = 'decimals', binaryBits = 3) {
    const mode = getCurrentMode(discipline);
    if (discipline === 'binaries') {
      if (mode === 'simple') {
        return analyzeSimpleMap('binaries', binaryBits).letterLookup;
      }
      return analyzeAdvancedBinaries(binaryBits).lookup;
    }
    if (discipline === 'hex') {
      if (mode === 'simple') {
        return analyzeSimpleMap('hex', binaryBits).lookup;
      }
      return analyzeAdvancedHex().lookup;
    }
    if (mode === 'simple') {
      return analyzeSimpleMap(discipline, binaryBits).lookup;
    }
    return analyzeAdvancedDecimals().lookup;
  }

  function getBinaryNumberLookup(binaryBits = 3) {
    return analyzeSimpleMap('binaries', binaryBits).numLookup;
  }

  function hasBinaryNumberMap(binaryBits = 3) {
    return Object.keys(getBinaryNumberLookup(binaryBits)).length > 0;
  }

  function getBinaryPrimaryNumber(code, binaryBits = 3) {
    const nums = parseBinaryNumberList(data.binaries?.simpleNumbersByBits?.[binaryBits]?.[code] || '');
    return nums[0] || '';
  }

  function getBinaryDisplayWord(code, binaryBits = 3) {
    const ownWord = (data.binaries?.wordsByBits?.[binaryBits]?.[code] || '').trim();
    if (ownWord) return ownWord;
    const mappedNum = data.binaries?.simpleNumbersByBits?.[binaryBits]?.[code] || '';
    const borrow = getDecimalBorrowInfo(mappedNum);
    if (borrow && borrow.source === 'word') {
      return `${borrow.text} (${borrow.num})`;
    }
    return borrow ? `#${borrow.num}` : '';
  }

  function getWordForDrill(discipline, code, binaryBits = 3, binaryRows = 1) {
    if (discipline === 'cards') {
      const cData = data.cards || {};
      const key = String(code || '').trim();
      const ctx = String(binaryBits || 'cards52');
      if (ctx === 'ranks13') return (cData.rankWords?.[key] || '').trim();
      if (ctx === 'ranks169') return (cData.rankPairWords?.[key] || '').trim();
      if (ctx === 'suits4') {
        const s = CARD_SUITS.find((x) => x.id === key);
        const bits = cData.suitBits?.[key] || '';
        return s ? `${s.name} (${bits})` : '';
      }
      if (ctx === 'suits16') {
        const cons = (cData.suitPairConsonants?.[key] || '').trim();
        return cons ? cons.toUpperCase() : '';
      }
      if (ctx === 'suits64') {
        return (cData.suitTripleWords?.[key] || '').trim();
      }
      if (ctx === 'suits256') return (cData.suitQuadWords?.[key] || '').trim();
      return (cData.words?.[key] || '').trim();
    }
    if (discipline === 'decimals') {
      const codeStr = String(code || '').trim();
      const word = (data.decimals?.words?.[codeStr] || '').trim();
      if (word) return word;
      if (codeStr.length === 1) return (data.decimals?.simpleLetters?.[codeStr] || '').trim();
      return '';
    }
    if (discipline === 'hex') {
      const norm = String(code || '').trim().toUpperCase();
      const word = (data.hex?.words?.[norm] || '').trim();
      if (word) return word;
      if (norm.length === 1) return (data.hex?.simpleLetters?.[norm] || '').trim();
      return '';
    }
    if (Number(binaryRows) === 1) {
      return getBinaryDisplayWord(code, binaryBits);
    }
    return (data.binaries?.wordsByBits?.[binaryBits]?.[code] || '').trim();
  }

  function getHotkeySummaryText(discipline = 'decimals', binaryBits = 3) {
    const lookup = getHotkeyLookup(discipline, binaryBits);
    const byTarget = new Map();

    Object.entries(lookup).forEach(([tok, target]) => {
      if (!byTarget.has(target)) byTarget.set(target, []);
      byTarget.get(target).push(tok);
    });

    if (byTarget.size === 0) return '';

    const keys = Array.from(byTarget.keys()).sort((a, b) => a.localeCompare(b, 'es'));
    return 'Atajos: ' + keys.map((k) => `${k}→${byTarget.get(k).join(',')}`).join(' · ');
  }

  function getCardsRecallDicts() {
    const cData = data.cards || {};
    const toCons = (w) => extractPhoneticConsonants(w).join('');
    const cards52 = [];
    Object.entries(cData.words || {}).forEach(([code, raw]) => {
      const word = String(raw || '').trim();
      if (word) cards52.push({ code, word, cons: toCons(word) });
    });
    const pao = [];
    Object.entries(cData.pao || {}).forEach(([code, entry]) => {
      if (!entry || typeof entry !== 'object') return;
      const p = String(entry.p || '').trim();
      const a = String(entry.a || '').trim();
      const o = String(entry.o || '').trim();
      if (p || a || o) {
        pao.push({
          code,
          p,
          pCons: p ? toCons(p) : '',
          a,
          aCons: a ? toCons(a) : '',
          o,
          oCons: o ? toCons(o) : ''
        });
      }
    });
    const suitQuads = [];
    Object.entries(cData.suitQuadWords || {}).forEach(([code, raw]) => {
      const word = String(raw || '').trim();
      if (word) suitQuads.push({ code, word, cons: toCons(word) });
    });
    const rankPairs = [];
    Object.entries(cData.rankPairWords || {}).forEach(([code, raw]) => {
      const word = String(raw || '').trim();
      if (word) rankPairs.push({ code, word, cons: toCons(word) });
    });
    return { cards52, pao, suitQuads, rankPairs };
  }

  window.CasilleroManager = {
    init,
    reload,
    refresh: () => {
      if (ui.open) renderAll();
    },
    getData,
    getExportData,
    createDefaultData,
    validateFullCasillero,
    open,
    close,
    handleEscape,
    isOpen,
    getHotkeyLookup,
    getHotkeySummaryText,
    getBinaryNumberLookup,
    hasBinaryNumberMap,
    getBinaryPrimaryNumber,
    getBinaryDisplayWord,
    getWordForDrill,
    getCardSuitBits: getCardsSuitBitsMap,
    getCardPao: (cardId) => data.cards?.pao?.[cardId] || null,
    getCardsRecallDicts
  };
})();
