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

  function createDefaultData() {
    return {
      version: CASILLERO_VERSION,
      decimals: createDefaultDecimals(),
      binaries: createDefaultBinaries(),
      hex: createDefaultHex()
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

    return {
      version: CASILLERO_VERSION,
      decimals,
      binaries,
      hex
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

  function getExportData() {
    const out = { version: CASILLERO_VERSION };
    const dec = compactDecimalsForExport(data.decimals);
    const bin = compactBinariesForExport(data.binaries);
    const hex = compactDecimalsForExport(data.hex);
    if (dec) out.decimals = dec;
    if (bin) out.binaries = bin;
    if (hex) out.hex = hex;
    return dec || bin || hex ? out : null;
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
    importError: ''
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
    advancedGrid: document.getElementById('cas-advanced-grid')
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

    els.viewSimple.classList.toggle('hidden', mode !== 'simple');
    els.viewAdvanced.classList.toggle('hidden', mode !== 'advanced');
    if (els.subviewTabs) {
      els.subviewTabs.classList.toggle('hidden', mode !== 'advanced');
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

  function renderAll() {
    renderTopBar();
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

  // --- EXPORTAR / IMPORTAR CASILLERO (SOLO DISCIPLINA ACTIVA + VALIDACIÓN ESTRICTA) ---
  function exportCasilleroFile() {
    saveNow();
    const disc = ui.discipline;
    const discLabel =
      disc === 'decimals' ? 'decimales' : disc === 'hex' ? 'hex' : 'binarios';
    const compactData =
      disc === 'decimals'
        ? compactDecimalsForExport(data.decimals) || {}
        : disc === 'hex'
          ? compactDecimalsForExport(data.hex) || {}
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
      els.advWarning.textContent = msg;
      els.advWarning.classList.remove('hidden');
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
            : validateBinariesPayload(parsed.data);

      if (!validated) {
        showImportError(
          'Archivo rechazado: el contenido del casillero está dañado o no es compatible.'
        );
        return;
      }

      data[ui.discipline] = validated;
      ui.editingChipDigit = null;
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

  els.filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filter = btn.dataset.filter || 'all';
      renderAdvancedView();
    });
  });

  // --- API PÚBLICA CONSUMIDA POR app.js ---
  async function loadFromDB() {
    const saved = await window.SpeedMemoryDB.get('casillero', null);
    data = loadLocalStorageData(saved);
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

  function open(discipline = 'decimals', binaryBits = 3) {
    ui.discipline = ['binaries', 'decimals', 'hex'].includes(discipline) ? discipline : 'decimals';
    ui.binaryBits = [2, 3, 4].includes(Number(binaryBits)) ? Number(binaryBits) : 3;
    ui.binaryRenderLimit = 256;
    ui.hexRenderLimit = 256;
    ui.editingChipDigit = null;
    ui.importError = '';
    resetClearAllConfirm();
    ui.search = '';
    els.searchInput.value = '';
    updateSearchClearButton();
    ui.open = true;
    els.modal.classList.remove('hidden');
    renderAll();
    if (
      els.searchInput &&
      getCurrentMode(ui.discipline) === 'advanced' &&
      !window.matchMedia('(max-width: 960px)').matches
    ) {
      requestAnimationFrame(() => {
        if (ui.open && getCurrentMode(ui.discipline) === 'advanced') {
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

  window.CasilleroManager = {
    init,
    reload,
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
    getWordForDrill
  };
})();