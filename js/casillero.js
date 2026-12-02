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

  function createEmptyDecimalSimpleMap() {
    const map = {};
    for (let d = 0; d <= 9; d++) {
      map[String(d)] = '';
    }
    return map;
  }

  function createDefaultDecimals() {
    return {
      mode: 'simple', // 'simple' | 'advanced'
      simpleLetters: createEmptyDecimalSimpleMap(),
      advancedOverrides: {}, // { '8': ['ch', 'j'] }
      words: {} // { '0': '...', '10': 'Toro', '85': 'chili', ... }
    };
  }

  function createDefaultBinaries() {
    return {
      mode: 'simple',
      simpleLettersByBits: { 2: {}, 3: {}, 4: {}, 5: {} },
      wordsByBits: { 2: {}, 3: {}, 4: {}, 5: {} }
    };
  }

  function createDefaultData() {
    return {
      version: CASILLERO_VERSION,
      decimals: createDefaultDecimals(),
      binaries: createDefaultBinaries()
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

  function migrateSpaceSeparatedToCommas(str) {
    if (!str || typeof str !== 'string') return '';
    if (str.includes(',')) return formatTokenList(str);
    return parseTokenList(str.trim().split(/\s+/).join(',')).join(', ');
  }

  // Extrae consonantes fonéticas en español respetando 'ch' y dígrafos personalizados
  function extractPhoneticConsonants(word, customMultiTokens = []) {
    if (!word || typeof word !== 'string') return [];
    const normalized = normalizeLettersRaw(word);

    const multiSet = new Set(['ch']);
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
      if (normalized.startsWith('ll', i)) {
        out.push('l');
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

    const validBits = ['2', '3', '4', '5'];
    if (raw.simpleLettersByBits !== undefined) {
      if (!isPlainObject(raw.simpleLettersByBits)) return null;
      for (const key of Object.keys(raw.simpleLettersByBits)) {
        if (!validBits.includes(key)) return null;
        const map = raw.simpleLettersByBits[key];
        if (!isPlainObject(map)) return null;
        const bits = Number(key);
        const binRegex = new RegExp(`^[01]{${bits}}$`);
        for (const [code, val] of Object.entries(map)) {
          if (!binRegex.test(code) || typeof val !== 'string' || val.length > 40) return null;
          const formatted = formatTokenList(val);
          if (formatted) clean.simpleLettersByBits[bits][code] = formatted;
        }
      }
    }

    if (raw.wordsByBits !== undefined) {
      if (!isPlainObject(raw.wordsByBits)) return null;
      for (const key of Object.keys(raw.wordsByBits)) {
        if (!validBits.includes(key)) return null;
        const map = raw.wordsByBits[key];
        if (!isPlainObject(map)) return null;
        const bits = Number(key);
        const binRegex = new RegExp(`^[01]{${bits}}$`);
        for (const [code, val] of Object.entries(map)) {
          if (!binRegex.test(code) || typeof val !== 'string' || val.length > 60) return null;
          if (val.trim()) clean.wordsByBits[bits][code] = val.trim();
        }
      }
    }

    return clean;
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

    return {
      version: CASILLERO_VERSION,
      decimals,
      binaries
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
    if (dec) out.decimals = dec;
    if (bin) out.binaries = bin;
    return dec || bin ? out : null;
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
        [2, 3, 4, 5].forEach((b) => {
          const binRegex = new RegExp(`^[01]{${b}}$`);
          if (isPlainObject(saved.binaries.simpleLettersByBits?.[b])) {
            const dst = {};
            Object.entries(saved.binaries.simpleLettersByBits[b]).forEach(([k, v]) => {
              if (binRegex.test(k) && typeof v === 'string') {
                dst[k] = needsCommaMigration
                  ? migrateSpaceSeparatedToCommas(v)
                  : formatTokenList(v);
              }
            });
            base.binaries.simpleLettersByBits[b] = dst;
          }
          if (isPlainObject(saved.binaries.wordsByBits?.[b])) {
            const dstWords = {};
            Object.entries(saved.binaries.wordsByBits[b]).forEach(([k, v]) => {
              if (binRegex.test(k) && typeof v === 'string' && v.trim()) {
                dstWords[k] = v.trim().slice(0, 60);
              }
            });
            base.binaries.wordsByBits[b] = dstWords;
          }
        });
      }
      return base;
    }

    return base;
  }

  let data = createDefaultData();
  let saveTimer = null;
  let clearAllConfirmTimer = null;

  const ui = {
    open: false,
    discipline: 'decimals',
    binaryBits: 3,
    decimalSubview: '2', // '1' (0-9) | '2' (00-99) | '3' (000-999)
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
    inputCasImport: document.getElementById('input-cas-import'),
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
  function analyzeSimpleMap(disc, bits = 3) {
    const source =
      disc === 'decimals'
        ? data.decimals.simpleLetters
        : data.binaries.simpleLettersByBits[bits] || {};
    const codes =
      disc === 'decimals'
        ? ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
        : generateBinaryCodes(bits);

    const tokenToTargets = new Map();
    const targetToTokens = new Map();

    codes.forEach((code) => {
      const tokens = parseTokenList(source[code] || '');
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

  function analyzeAdvancedDecimals() {
    const words = data.decimals.words || {};
    const overrides = data.decimals.advancedOverrides || {};

    const customMultiTokens = [];
    Object.values(overrides).forEach((arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((tok) => {
        if (tok.length >= 2) customMultiTokens.push(tok);
      });
    });

    const deducedByDigit = new Map();
    const codeTokenPairs = new Map();

    for (let d = 0; d <= 9; d++) {
      deducedByDigit.set(String(d), new Set());
    }

    Object.entries(words).forEach(([code, rawWord]) => {
      if (!rawWord || !rawWord.trim()) return;
      if (!/^\d{1,3}$/.test(code)) return;

      const tokens = extractPhoneticConsonants(rawWord, customMultiTokens);
      const limit = Math.min(code.length, tokens.length);
      const pairs = [];

      for (let i = 0; i < limit; i++) {
        const digit = code[i];
        const tok = tokens[i];
        pairs.push({ token: tok, digit });
        deducedByDigit.get(digit).add(tok);
      }

      if (pairs.length > 0) {
        codeTokenPairs.set(code, pairs);
      }
    });

    const digitToTokens = new Map();
    const tokenToDigits = new Map();

    for (let d = 0; d <= 9; d++) {
      const digit = String(d);
      const hasOverride = Array.isArray(overrides[digit]) && overrides[digit].length > 0;
      const list = hasOverride
        ? overrides[digit]
        : Array.from(deducedByDigit.get(digit) || []);
      digitToTokens.set(digit, list);

      list.forEach((tok) => {
        if (!tokenToDigits.has(tok)) tokenToDigits.set(tok, new Set());
        tokenToDigits.get(tok).add(digit);
      });
    }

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

  function analyzeAdvancedBinaries(bits = 3) {
    const words = data.binaries.wordsByBits[bits] || {};
    const codes = generateBinaryCodes(bits);
    const tokenToCodes = new Map();

    codes.forEach((code) => {
      const rawWord = words[code];
      if (!rawWord || !rawWord.trim()) return;
      const tokens = extractPhoneticConsonants(rawWord);
      const tok = tokens[0];
      if (!tok) return;
      if (!tokenToCodes.has(tok)) tokenToCodes.set(tok, new Set());
      tokenToCodes.get(tok).add(code);
    });

    const lookup = {};
    const conflictTokens = new Map();
    const conflictCodes = new Map();

    tokenToCodes.forEach((set, tok) => {
      const list = Array.from(set);
      if (list.length === 1) {
        lookup[tok] = list[0];
      } else if (list.length > 1) {
        conflictTokens.set(tok, list);
        list.forEach((c) => {
          conflictCodes.set(c, [{ token: tok, digits: list }]);
        });
      }
    });

    return { lookup, conflictTokens, conflictCodes };
  }

  // --- RENDERIZADO ---
  function renderTopBar() {
    const mode = getCurrentMode(ui.discipline);

    els.discBtns.forEach((btn) => {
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
    els.binBitsBar.classList.toggle('hidden', !isBin);
    els.binBitsBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.bits) === ui.binaryBits);
    });

    els.viewSimple.classList.toggle('hidden', mode !== 'simple');
    els.viewAdvanced.classList.toggle('hidden', mode !== 'advanced');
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

  function renderSimpleView() {
    const isDec = ui.discipline === 'decimals';
    const codes = isDec
      ? ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
      : generateBinaryCodes(ui.binaryBits);
    const source = isDec
      ? data.decimals.simpleLetters
      : data.binaries.simpleLettersByBits[ui.binaryBits];

    els.simpleSubtitle.textContent = isDec
      ? 'Asocia las consonantes que quieras a cada número separadas por comas (ej: ch, j).'
      : `Asocia los atajos que quieras a cada cadena de ${ui.binaryBits} bits separados por comas.`;
    els.btnSimpleDefault.classList.toggle('hidden', !isDec);

    els.simpleGrid.innerHTML = '';
    const frag = document.createDocumentFragment();

    codes.forEach((code, idx) => {
      const card = document.createElement('div');
      card.className = 'cas-simple-card';
      card.dataset.code = code;

      const top = document.createElement('div');
      top.className = 'cas-simple-card-top';

      const digitEl = document.createElement('span');
      digitEl.className = 'cas-simple-digit';
      digitEl.textContent = code;
      top.appendChild(digitEl);

      if (!isDec) {
        const decSub = document.createElement('span');
        decSub.className = 'cas-simple-sub';
        decSub.textContent = String(idx);
        top.appendChild(decSub);
      }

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
      frag.appendChild(card);
    });

    els.simpleGrid.appendChild(frag);
    updateSimpleConflictsInPlace();
  }

  function renderAdvancedSubtabs() {
    els.subviewTabs.innerHTML = '';
    if (ui.discipline !== 'decimals') {
      els.subviewTabs.classList.add('hidden');
      return;
    }

    els.subviewTabs.classList.remove('hidden');
    const tabs = [
      { id: '1', label: '0–9' },
      { id: '2', label: '00–99' },
      { id: '3', label: '000–999' }
    ];

    tabs.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cas-subview-btn${ui.decimalSubview === t.id ? ' active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        if (ui.decimalSubview === t.id) return;
        ui.decimalSubview = t.id;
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
    if (!data.decimals.advancedOverrides) data.decimals.advancedOverrides = {};

    const tokens = parseTokenList(rawValue);
    if (tokens.length === 0) {
      delete data.decimals.advancedOverrides[digit];
    } else {
      data.decimals.advancedOverrides[digit] = tokens;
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
      } else {
        data.binaries.wordsByBits[ui.binaryBits] = {};
      }
      await saveNow();
      renderAdvancedView();
    });

    return btn;
  }

  function updateAdvancedDerivedAndConflicts() {
    if (ui.discipline === 'decimals') {
      const analysis = analyzeAdvancedDecimals();
      const overrides = data.decimals.advancedOverrides || {};

      els.derivedBar.innerHTML = '';
      const chipsWrap = document.createElement('div');
      chipsWrap.className = 'cas-derived-chips';

      for (let d = 0; d <= 9; d++) {
        const digit = String(d);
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

      els.derivedBar.append(chipsWrap, buildClearAllButton());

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
    chipsWrap.className = 'cas-derived-chips';
    const count = Object.keys(analysis.lookup).length;
    const summary = document.createElement('span');
    summary.textContent =
      count > 0
        ? `Atajos automáticos activos: ${count} cadenas`
        : 'Escribe tus palabras para deducir la consonante inicial de cada cadena.';
    chipsWrap.appendChild(summary);
    els.derivedBar.append(chipsWrap, buildClearAllButton());

    if (ui.importError) {
      els.advWarning.textContent = ui.importError;
      els.advWarning.classList.remove('hidden');
    } else if (analysis.conflictTokens.size > 0) {
      const parts = [];
      analysis.conflictTokens.forEach((codes, tok) => {
        parts.push(`"${tok}" (${codes.join(', ')})`);
      });
      els.advWarning.textContent = `Conflicto de atajo: ${parts.join(' · ')}`;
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
      return generateBinaryCodes(ui.binaryBits);
    }

    const len = Number(ui.decimalSubview) || 2;
    const total = Math.pow(10, len);
    const list = [];
    for (let i = 0; i < total; i++) {
      list.push(String(i).padStart(len, '0'));
    }
    return list;
  }

  function renderAdvancedView() {
    renderAdvancedSubtabs();
    updateSearchClearButton();

    els.filterBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === ui.filter);
    });

    const isDec = ui.discipline === 'decimals';
    const wordsMap = isDec
      ? data.decimals.words
      : data.binaries.wordsByBits[ui.binaryBits];
    const codes = getCodesForAdvancedView();
    const query = normalizeLettersRaw(ui.search).trim();
    const isWideCode = !isDec || ui.decimalSubview === '3';

    const filtered = codes.filter((code) => {
      const word = (wordsMap[code] || '').trim();
      if (ui.filter === 'filled' && !word) return false;
      if (ui.filter === 'empty' && word) return false;
      if (query) {
        const normWord = normalizeLettersRaw(word);
        if (!code.includes(query) && !normWord.includes(query)) return false;
      }
      return true;
    });

    els.advancedGrid.innerHTML = '';

    if (filtered.length === 0) {
      els.advancedGrid.innerHTML =
        '<div class="cas-empty-msg">No hay casillas que coincidan con el filtro actual.</div>';
      updateAdvancedDerivedAndConflicts();
      return;
    }

    const frag = document.createDocumentFragment();

    filtered.forEach((code) => {
      const tile = document.createElement('div');
      tile.className = 'cas-tile';
      tile.dataset.code = code;

      const codeEl = document.createElement('span');
      codeEl.className = `cas-tile-code${isWideCode ? ' wide' : ''}`;
      codeEl.textContent = code;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'cas-tile-input';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.placeholder = '—';
      input.value = wordsMap[code] || '';

      input.addEventListener('input', () => {
        ui.importError = '';
        resetClearAllConfirm();
        const val = input.value;
        if (val.trim()) {
          wordsMap[code] = val;
        } else {
          delete wordsMap[code];
        }
        scheduleSave();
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

      tile.append(codeEl, input);
      frag.appendChild(tile);
    });

    els.advancedGrid.appendChild(frag);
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
    const discLabel = disc === 'decimals' ? 'decimales' : 'binarios';
    const compactData =
      disc === 'decimals'
        ? compactDecimalsForExport(data.decimals) || {}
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
        const expected = ui.discipline === 'decimals' ? 'Decimales' : 'Binarios';
        showImportError(
          `Archivo incompatible con esta pestaña: este archivo no corresponde a ${expected}.`
        );
        return;
      }

      const validated =
        ui.discipline === 'decimals'
          ? validateDecimalsPayload(parsed.data)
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

  // --- EVENTOS DEL MODAL ---
  els.btnClose.addEventListener('click', () => close());

  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) close();
  });

  els.discBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const next = btn.dataset.disc;
      if (!next || next === ui.discipline) return;
      ui.discipline = next;
      ui.editingChipDigit = null;
      ui.importError = '';
      resetClearAllConfirm();
      ui.search = '';
      els.searchInput.value = '';
      updateSearchClearButton();
      renderAll();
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
    if (ui.discipline !== 'decimals') return;
    data.decimals.simpleLetters = { ...STANDARD_DECIMAL_LETTERS };
    scheduleSave();
    renderSimpleView();
  });

  els.btnSimpleClear.addEventListener('click', () => {
    if (ui.discipline === 'decimals') {
      data.decimals.simpleLetters = createEmptyDecimalSimpleMap();
    } else {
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

    const q = normalizeLettersRaw(ui.search).trim();
    const tiles = Array.from(els.advancedGrid.querySelectorAll('.cas-tile'));
    if (tiles.length === 0) return;

    const exactTile = q ? tiles.find((t) => t.dataset.code === q) : null;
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
    ui.discipline = discipline === 'binaries' ? 'binaries' : 'decimals';
    ui.binaryBits = [2, 3, 4, 5].includes(Number(binaryBits)) ? Number(binaryBits) : 3;
    ui.editingChipDigit = null;
    ui.importError = '';
    resetClearAllConfirm();
    ui.search = '';
    els.searchInput.value = '';
    updateSearchClearButton();
    ui.open = true;
    els.modal.classList.remove('hidden');
    renderAll();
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
    if (mode === 'simple') {
      return analyzeSimpleMap(discipline, binaryBits).lookup;
    }
    if (discipline === 'decimals') {
      return analyzeAdvancedDecimals().lookup;
    }
    return analyzeAdvancedBinaries(binaryBits).lookup;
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
    getHotkeySummaryText
  };
})();