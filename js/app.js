(() => {
  const DEFAULT_FONT_SIZE = 64;
  const MOBILE_BREAKPOINT_PX = 960;
  const MAX_UNDO_HISTORY = 60;
  const GROUPS_RENDER_BATCH = 300;
  const VALID_GROUP_SIZES = [1, 2, 3];
  const VALID_GRID_STEPS = [1, 1.5, 2, 2.5];
  const CANVAS_ASPECT_RATIO = 16 / 9;

  const NUMBER_SYSTEMS = ['binaries', 'decimals', 'hex'];
  const ALL_DISCIPLINES = ['binaries', 'decimals', 'hex', 'cards'];
  const HEX_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F'];

  const CARD_SUITS = [
    { id: 'S', symbol: '\u2660', name: 'Picas', aliases: ['picas', 'pica', 'spades', '\u2660', 's', 'negras', 'negra'] },
    { id: 'H', symbol: '\u2665', name: 'Corazones', aliases: ['corazones', 'corazon', 'hearts', '\u2665', 'h', 'rojas', 'roja'] },
    { id: 'D', symbol: '\u2666', name: 'Diamantes', aliases: ['diamantes', 'diamante', 'rombos', 'diamonds', '\u2666', 'd', 'rojas', 'roja'] },
    { id: 'C', symbol: '\u2663', name: 'Tréboles', aliases: ['treboles', 'trebol', 'clubs', '\u2663', 'c', 'negras', 'negra'] }
  ];
  const CARD_SUIT_IDS = CARD_SUITS.map((s) => s.id);
  const CARD_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const ALL_CARDS_52 = [];
  CARD_SUITS.forEach((s) => CARD_RANKS.forEach((r) => ALL_CARDS_52.push(r + s.id)));
  const ALL_CARD_RANK_PAIRS = [];
  CARD_RANKS.forEach((r1) => CARD_RANKS.forEach((r2) => ALL_CARD_RANK_PAIRS.push(`${r1}|${r2}`)));
  const ALL_CARD_SUIT_PAIRS = [];
  CARD_SUITS.forEach((a) => CARD_SUITS.forEach((b) => ALL_CARD_SUIT_PAIRS.push(a.id + b.id)));
  const ALL_CARD_SUIT_TRIPLES = [];
  CARD_SUITS.forEach((a) =>
    CARD_SUITS.forEach((b) => CARD_SUITS.forEach((c) => ALL_CARD_SUIT_TRIPLES.push(a.id + b.id + c.id)))
  );
  const ALL_CARD_SUIT_QUADS = [];
  CARD_SUITS.forEach((a) =>
    CARD_SUITS.forEach((b) =>
      CARD_SUITS.forEach((c) => CARD_SUITS.forEach((d) => ALL_CARD_SUIT_QUADS.push(a.id + b.id + c.id + d.id)))
    )
  );

  function getCardSuitColorCls(suitId, colorMode = config?.cardColorMode) {
    if (Number(colorMode) === 4) {
      if (suitId === 'H') return 'card-suit-red';
      if (suitId === 'D') return 'card-suit-blue';
      if (suitId === 'C') return 'card-suit-green';
      return 'card-suit-dark';
    }
    return suitId === 'H' || suitId === 'D' ? 'card-suit-red' : 'card-suit-dark';
  }

  const CARD_SUIT_SVG_PATHS = window.SpeedMemoryCardSuits?.PATHS || {
    S: 'M12 2.2C9.4 6.1 4.4 9.5 4.4 13.7c0 2.4 1.8 4.1 4 4.1 1.3 0 2.4-.6 3.1-1.5-.2 2.1-.9 3.6-2.6 4.7h6.2c-1.7-1.1-2.4-2.6-2.6-4.7.7.9 1.8 1.5 3.1 1.5 2.2 0 4-1.7 4-4.1 0-4.2-5-7.6-7.6-11.5z',
    H: 'M12 21.3C10.2 18.9 3.5 14.2 3.5 8.5c0-2.8 2-4.8 4.6-4.8 1.8 0 3.2 1.1 3.9 3.6.7-2.5 2.1-3.6 3.9-3.6 2.6 0 4.6 2 4.6 4.8 0 5.7-6.7 10.4-8.5 12.8z',
    D: 'M12 2.2Q15.1 7.6 19.3 12 15.1 16.4 12 21.8 8.9 16.4 4.7 12 8.9 7.6 12 2.2z',
    C: 'M12 2.8c-2 0-3.6 1.6-3.6 3.6 0 .8.3 1.5.7 2.1-.4-.1-.8-.2-1.2-.2-2.1 0-3.8 1.7-3.8 3.8s1.7 3.8 3.8 3.8c1.3 0 2.4-.6 3.1-1.6-.2 2.1-.9 3.6-2.5 4.7h7c-1.6-1.1-2.3-2.6-2.5-4.7.7 1 1.8 1.6 3.1 1.6 2.1 0 3.8-1.7 3.8-3.8s-1.7-3.8-3.8-3.8c-.4 0-.8.1-1.2.2.4-.6.7-1.3.7-2.1 0-2-1.6-3.6-3.6-3.6z'
  };

  function formatCardSuitTokenHTML(suitId, colorMode = config?.cardColorMode) {
    const suit = CARD_SUITS.find((s) => s.id === suitId);
    const sharedIcon = window.SpeedMemoryCardSuits?.renderIconHTML?.(suitId, colorMode);
    const path = CARD_SUIT_SVG_PATHS[suitId];
    const icon =
      sharedIcon ||
      (path
        ? `<svg class="card-suit-svg" viewBox="0 0 24 24" fill="currentColor" shape-rendering="geometricPrecision" aria-hidden="true"><path d="${path}"/></svg>`
        : escapeHtml(suit ? suit.symbol : suitId));
    return `<span class="card-suit ${getCardSuitColorCls(suitId, colorMode)}" aria-label="${suit ? suit.name : escapeHtml(suitId)}">${icon}</span>`;
  }

  function formatCardTokenHTML(cardId, colorMode = config?.cardColorMode) {
    const suitId = cardId.slice(-1);
    const rank = cardId.slice(0, -1);
    return `<span class="card-token"><span class="card-rank">${escapeHtml(rank)}</span>${formatCardSuitTokenHTML(suitId, colorMode)}</span>`;
  }

  function formatCardSuitSeqHTML(seqStr, colorMode = config?.cardColorMode) {
    return `<span class="card-suit-seq">${String(seqStr || '')
      .split('')
      .map((sid) => formatCardSuitTokenHTML(sid, colorMode))
      .join('')}</span>`;
  }

  const DISCIPLINE_LABELS = {
    decimals: 'Decimal',
    binaries: 'Binario',
    hex: 'Hexadecimal',
    cards: 'Cartas'
  };

  const DEFAULT_HOTKEYS = {
    start: 'space',
    submit: 'enter',
    review: 'r',
    casFail: 'x',
    panel: 'p',
    groups: 'a',
    zen: 'z',
    casillero: 'c',
    stats: 'e',
    history: 'h',
    time1: '1',
    time4: '4',
    cancel: 'escape'
  };

  const HOTKEY_META = [
    { id: 'start', label: 'Iniciar intento' },
    { id: 'submit', label: 'Comprobar' },
    { id: 'review', label: 'Revisar resultado' },
    { id: 'casFail', label: 'Fallo (Estudio)' },
    { id: 'panel', label: 'Panel' },
    { id: 'groups', label: 'Ajustes de dígitos' },
    { id: 'zen', label: 'Modo Zen' },
    { id: 'casillero', label: 'Casillero' },
    { id: 'stats', label: 'Estadísticas' },
    { id: 'history', label: 'Historial' },
    { id: 'time1', label: 'Tiempo 1 s' },
    { id: 'time4', label: 'Tiempo 4 s' },
    { id: 'cancel', label: 'Cancelar / Volver' }
  ];

  function normalizeEventKey(e) {
    if (e.code === 'Space' || e.key === ' ') return 'space';
    return e.key.toLowerCase();
  }

  function normalizeSearchText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function formatHotkeyLabel(normKey) {
    const labels = {
      space: 'Espacio',
      control: 'Ctrl',
      shift: 'Shift',
      alt: 'Alt',
      altgraph: 'AltGr',
      meta: 'Win',
      escape: 'Esc',
      enter: 'Enter',
      tab: 'Tab',
      backspace: 'Retroceso',
      arrowup: '↑',
      arrowdown: '↓',
      arrowleft: '←',
      arrowright: '→'
    };
    if (labels[normKey]) return labels[normKey];
    return normKey.length === 1 ? normKey.toUpperCase() : normKey;
  }

  function generateAllBinaryStrings(bits) {
    const total = 1 << bits;
    const list = [];
    for (let i = 0; i < total; i++) {
      list.push(i.toString(2).padStart(bits, '0'));
    }
    return list;
  }

  function generateAllDecimalGroups(size) {
    if (size > 3) return [];
    const total = Math.pow(10, size);
    const list = [];
    for (let i = 0; i < total; i++) {
      list.push(String(i).padStart(size, '0'));
    }
    return list;
  }

  function generateAllHexGroups(size) {
    if (size > 3) return [];
    const total = Math.pow(16, size);
    const list = [];
    for (let i = 0; i < total; i++) {
      list.push(i.toString(16).toUpperCase().padStart(size, '0'));
    }
    return list;
  }

  function roundCoord(n) {
    return Math.round(n * 100) / 100;
  }

  function cloneSlots(slots) {
    return (slots || []).map((s) => {
      const out = {
        x: roundCoord(Math.max(0, Math.min(100, Number(s?.x) || 0))),
        y: roundCoord(Math.max(0, Math.min(100, Number(s?.y) || 0)))
      };
      const sz = Number(s?.size);
      if (Number.isInteger(sz) && sz >= 1 && sz <= 504) {
        out.size = sz;
      }
      const cols = Number(s?.cols);
      if (Number.isInteger(cols) && cols >= 1 && cols <= 504) {
        out.cols = cols;
      }
      const rows = Number(s?.rows);
      if (Number.isInteger(rows) && rows >= 1 && rows <= 20) {
        out.rows = rows;
      }
      if (s?.ignoreFilter === true) {
        out.ignoreFilter = true;
      }
      return out;
    });
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isPlainJsonObj(val) {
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

  function hasUnsafeJsonKeys(obj, depth = 0) {
    if (obj === null || typeof obj !== 'object') return false;
    if (depth > 12) return true;
    if (Array.isArray(obj)) {
      return obj.some((item) => hasUnsafeJsonKeys(item, depth + 1));
    }
    if (!isPlainJsonObj(obj)) return true;
    const keys = Object.getOwnPropertyNames(obj);
    for (let i = 0; i < keys.length; i++) {
      if (keys[i] === '__proto__' || keys[i] === 'prototype' || keys[i] === 'constructor') {
        return true;
      }
      if (hasUnsafeJsonKeys(obj[keys[i]], depth + 1)) return true;
    }
    return false;
  }

  function sanitizeSafeId(val) {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return /^[a-zA-Z0-9_.-]{1,64}$/.test(trimmed) ? trimmed : null;
  }

  function sanitizeSlotsArray(rawSlots, maxSlots = 504) {
    if (!Array.isArray(rawSlots) || rawSlots.length === 0) return null;
    const limit = Math.min(rawSlots.length, maxSlots);
    const clean = [];
    for (let i = 0; i < limit; i++) {
      const s = rawSlots[i];
      if (!isPlainJsonObj(s)) return null;
      const x = Number(s.x);
      const y = Number(s.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      const cleanSlot = {
        x: roundCoord(Math.max(0, Math.min(100, x))),
        y: roundCoord(Math.max(0, Math.min(100, y)))
      };
      const sz = Number(s.size);
      if (Number.isInteger(sz) && sz >= 1 && sz <= 504) {
        cleanSlot.size = sz;
      }
      const cols = Number(s.cols);
      if (Number.isInteger(cols) && cols >= 1 && cols <= 504) {
        cleanSlot.cols = cols;
      }
      const rows = Number(s.rows);
      if (Number.isInteger(rows) && rows >= 1 && rows <= 20) {
        cleanSlot.rows = rows;
      }
      if (s.ignoreFilter === true) {
        cleanSlot.ignoreFilter = true;
      }
      clean.push(cleanSlot);
    }
    return clean.length > 0 ? clean : null;
  }

  function sanitizePanelObject(rawPanel, fallbackDisc = 'decimals') {
    if (!isPlainJsonObj(rawPanel) || rawPanel.isDefault) return null;
    const cleanSlots = sanitizeSlotsArray(rawPanel.slots, 504);
    if (!cleanSlots) return null;
    const disc = ALL_DISCIPLINES.includes(rawPanel.discipline) ? rawPanel.discipline : fallbackDisc;
    const id =
      sanitizeSafeId(rawPanel.id) ||
      `panel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const name =
      typeof rawPanel.name === 'string' && rawPanel.name.trim()
        ? rawPanel.name.trim().slice(0, 40)
        : 'Panel';
    const result = {
      id,
      name,
      discipline: disc,
      slots: cleanSlots
    };

    if (disc === 'decimals') {
      const decLen = Number(rawPanel.decimalLength);
      if (Number.isInteger(decLen) && decLen >= 1 && decLen <= 200) {
        result.decimalLength = decLen;
      }
      const blk = Number(rawPanel.decimalFreeBlockSize);
      if ([1, 2, 3].includes(blk)) {
        result.decimalFreeBlockSize = blk;
      }
      const decRows = Number(rawPanel.decimalFreeRows);
      if ([1, 2, 3].includes(decRows)) {
        result.decimalFreeRows = decRows;
      }
    } else if (disc === 'hex') {
      const hexLen = Number(rawPanel.hexLength);
      if (Number.isInteger(hexLen) && hexLen >= 1 && hexLen <= 200) {
        result.hexLength = hexLen;
      }
      const hexBlk = Number(rawPanel.hexFreeBlockSize);
      if ([1, 2, 3].includes(hexBlk)) {
        result.hexFreeBlockSize = hexBlk;
      }
      const hexRows = Number(rawPanel.hexFreeRows);
      if ([1, 2, 3].includes(hexRows)) {
        result.hexFreeRows = hexRows;
      }
    } else if (disc === 'cards') {
      const cardCnt = Number(rawPanel.cardCount);
      if (Number.isInteger(cardCnt) && cardCnt >= 1 && cardCnt <= 208) {
        result.cardCount = cardCnt;
      }
      const cardGrp = Number(rawPanel.cardGrouping);
      if ([1, 2, 3, 4].includes(cardGrp)) {
        result.cardGrouping = cardGrp;
      }
    } else if (disc === 'binaries') {
      const binLen = Number(rawPanel.binaryLength);
      if (Number.isInteger(binLen) && binLen >= 1 && binLen <= 504) {
        result.binaryLength = binLen;
      }
      const binBlk = Number(rawPanel.binaryFreeBlockSize);
      if ([1, 2, 3, 4].includes(binBlk)) {
        result.binaryFreeBlockSize = binBlk;
      }
      const binRows = Number(rawPanel.binaryFreeRows);
      if ([1, 2, 3].includes(binRows)) {
        result.binaryFreeRows = binRows;
      }
      const binCount = Number(rawPanel.binaryChainCount);
      if (Number.isInteger(binCount) && binCount >= 1 && binCount <= 80) {
        result.binaryChainCount = binCount;
      }
    }
    return result;
  }

  function sanitizeAllowedDecimals(rawArr) {
    if (!Array.isArray(rawArr)) return [...DEFAULT_CONFIG.allowedDecimals];
    return Array.from(
      new Set(
        rawArr
          .slice(0, 20)
          .map(Number)
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 9)
      )
    ).sort((a, b) => a - b);
  }

  function sanitizeAllowedHex(rawArr) {
    if (!Array.isArray(rawArr)) return [...HEX_DIGITS];
    const set = new Set(
      rawArr
        .slice(0, 32)
        .map((c) => String(c || '').trim().toUpperCase())
        .filter((c) => HEX_DIGITS.includes(c))
    );
    return HEX_DIGITS.filter((c) => set.has(c));
  }

  function sanitizeDecimalGroupsForSize(rawArr, size) {
    if (!Array.isArray(rawArr) || size > 3) return null;
    const regex = new RegExp(`^\\d{${size}}$`);
    const maxLen = Math.pow(10, size);
    const seen = new Set();
    const limit = Math.min(rawArr.length, maxLen * 2);
    for (let i = 0; i < limit; i++) {
      const item = rawArr[i];
      if (typeof item === 'string' && regex.test(item)) {
        seen.add(item);
      }
    }
    if (seen.size === maxLen) return null;
    return Array.from(seen).sort();
  }

  function sanitizeHexGroupsForSize(rawArr, size) {
    if (!Array.isArray(rawArr) || size > 3) return null;
    const regex = new RegExp(`^[0-9A-F]{${size}}$`);
    const maxLen = Math.pow(16, size);
    const seen = new Set();
    const limit = Math.min(rawArr.length, maxLen * 2);
    for (let i = 0; i < limit; i++) {
      const item = typeof rawArr[i] === 'string' ? rawArr[i].trim().toUpperCase() : '';
      if (regex.test(item)) {
        seen.add(item);
      }
    }
    if (seen.size === maxLen) return null;
    return Array.from(seen).sort();
  }

  function sanitizeBinaryListForBits(rawArr, bits) {
    const all = generateAllBinaryStrings(bits);
    if (!Array.isArray(rawArr)) return all;
    const regex = new RegExp(`^[01]{${bits}}$`);
    const allowedSet = new Set();
    const limit = Math.min(rawArr.length, all.length * 2);
    for (let i = 0; i < limit; i++) {
      const item = rawArr[i];
      if (typeof item === 'string' && regex.test(item)) {
        allowedSet.add(item);
      }
    }
    return all.filter((b) => allowedSet.has(b));
  }

  function sanitizeHotkeys(rawHotkeys) {
    const clean = { ...DEFAULT_HOTKEYS };
    if (!isPlainJsonObj(rawHotkeys)) return clean;
    Object.keys(DEFAULT_HOTKEYS).forEach((hk) => {
      const val = rawHotkeys[hk];
      if (typeof val === 'string') {
        const norm = val.trim().toLowerCase();
        if (norm.length >= 1 && norm.length <= 20 && !/[\u0000-\u001f<>]/.test(norm)) {
          clean[hk] = norm;
        }
      }
    });
    return clean;
  }

  function sanitizeFilename(name) {
    return name
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, ' ')
      .slice(0, 48);
  }

  function getNextAutoName(prefix, existingList) {
    const used = new Set(
      (existingList || []).map((item) => String(item.name || '').trim().toLowerCase())
    );
    let num = (existingList || []).length + 1;
    while (used.has(`${prefix} ${num}`.toLowerCase())) {
      num++;
    }
    return `${prefix} ${num}`;
  }

  const DEFAULT_CONFIG = {
    discipline: 'decimals',
    lastNumberDiscipline: 'decimals',
    mode: 'slow',
    casDrillBlocks: 1,
    duration: 1,
    countdown: 1,
    fontSize: DEFAULT_FONT_SIZE,
    theme: 'dark',
    startTrigger: 'keydown',
    hotkeys: { ...DEFAULT_HOTKEYS },
    showPreview: true,

    // Perfiles automáticos por tiempo (1s / 4s / personalizado) y disciplina
    activeTimeSlotByDiscipline: {
      decimals: '1',
      binaries: '1',
      hex: '1',
      cards: '1'
    },
    activePresetIdByDiscipline: {
      decimals: null,
      binaries: null,
      hex: null,
      cards: null
    },
    timeProfiles: {
      decimals: { '1': null, '4': null, custom: null },
      binaries: { '1': null, '4': null, custom: null },
      hex: { '1': null, '4': null, custom: null },
      cards: { '1': null, '4': null, custom: null }
    },

    // Decimales
    decimalLength: 8,
    decimalCols: 2, // 1 | 2 | 3
    decimalRows: 1, // 1 | 2 | 3
    decimalGrouping: '2', // '1' | '2' | '3' | 'free'
    decimalFreeBlockSize: 2, // 1, 2 o 3
    decimalFreeRows: 1, // 1, 2 o 3
    allowedDecimals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    allowedDecimalGroupsBySize: {
      1: null,
      2: null,
      3: null
    },
    allowedDecimalGroupsByKey: {},
    activeDecimalPanelId: null,

    // Binarios
    binaryLength: 12,
    binaryCols: 3, // 2 | 3 | 4
    binaryRows: 1, // 1 | 2 | 3
    binaryGrouping: 'grid', // 'grid' | 'free'
    binaryFreeBlockSize: 3, // 1, 2, 3 o 4
    binaryFreeRows: 1, // 1, 2 o 3
    allowedBinariesByBits: {
      1: generateAllBinaryStrings(1),
      2: generateAllBinaryStrings(2),
      3: generateAllBinaryStrings(3),
      4: generateAllBinaryStrings(4)
    },
    allowedBinaryGroupsByBits: {
      1: null,
      2: null,
      3: null,
      4: null
    },
    activeBinaryPanelId: null,

    // Hexadecimal
    hexLength: 12,
    hexCols: 2, // 1 | 2 | 3
    hexRows: 1, // 1 | 2 | 3
    hexGrouping: 'grid', // 'grid' | 'free'
    hexFreeBlockSize: 2, // 1, 2 o 3
    hexFreeRows: 1, // 1, 2 o 3
    allowedHex: [...HEX_DIGITS],
    allowedHexGroupsByKey: {},
    activeHexPanelId: null,

    // Cartas (Baraja francesa 52)
    cardColorMode: 4, // 2 | 4
    cardStudyTarget: 'cards', // 'cards' | 'ranks' | 'suits'
    cardRankUnitSize: 1, // 1 (13) | 2 (169)
    cardSuitUnitSize: 1, // 1 (4) | 2 (16) | 3 (64) | 4 (256)
    cardCount: 12,
    cardNoRepeat: true,
    cardGrouping: 2, // 1 | 2 | 3 | 4
    cardRecallMethod: 'keyboard', // 'keyboard' | 'cas52' | 'pao' | 'palos4'
    cardSuitKeys: { S: 'P', H: 'C', D: 'D', C: 'T' },
    cardPanelFree: false,
    activeCardsPanelId: null,
    allowedCards: null,
    allowedCardRanks: null,
    allowedCardRankPairs: null,
    allowedCardSuits: null,
    allowedCardSuitPairs: null,
    allowedCardSuitTriples: null,
    allowedCardSuitQuads: null,

    freeDraftSlotsByDiscipline: {
      decimals: null,
      binaries: null,
      hex: null,
      cards: null
    },

    snapToGrid: false,
    gridSnapStep: 1,
    zenAnchor: { x: 50, y: 50 },
    savedGroupRanges: {},
    groupsShowNumbers: true,
    groupsShowWords: true
  };

  let config = structuredClone(DEFAULT_CONFIG);
  let panels = [];
  let internalPresets = { decimals: [], binaries: [], hex: [], cards: [] };

  const runtime = {
    phase: 'IDLE', // IDLE | GROUPS | EDITOR | HISTORY | PREWAIT | MEMORIZE | RECALL | RESULT | CAS_DRILL
    zenPinned: false,
    zenMarkHidden: false,
    currentItems: [],
    fullSequence: '',
    lastAttempt: null,
    casDrillHistory: [],
    cardRecallEntered: [],
    cardRecallCards: [],
    cardRecallBlockWords: [],
    cardRecallPendingRank: null,
    cardRecallActiveInput: 'keyboard',
    cardRecallKeysOpen: false,
    draftSlots: null,
    selectedSlots: new Set(),
    editorZoom: 1,
    editorTouchMode: 'move',
    editorUndoStack: [],
    editorRedoStack: [],
    editorEnteredFromStandard: false,
    editorDirty: false,
    editorStandardBaseline: null,
    editorClipboard: null,
    editorReorderState: null,
    pasteRepeatCount: 0,
    decGroupsRenderLimit: GROUPS_RENDER_BATCH,
    lastDecGroupAnchor: null,
    binGroupsRenderLimit: GROUPS_RENDER_BATCH,
    lastBinGroupAnchor: null,
    hexGroupsRenderLimit: GROUPS_RENDER_BATCH,
    lastHexGroupAnchor: null,
    groupsViewFilter: 'all', // 'all' | 'active' | 'inactive'
    groupsViewSearch: '',
    groupsViewRenderLimit: 256,
    groupsViewAnchor: null,
    savedCustomGroupsByDigit: {},
    savedCustomBinaryGroupsByChain: {},
    savedCustomHexGroupsByDigit: {},
    presetOverwriteMode: false,
    renamingPresetId: null,
    panelOverwriteMode: false,
    renamingPanelId: null,
    isNewPanelRename: false,
    recallPending: null,
    recallSlotInputs: [],
    recallUsingSlotMode: false,
    recallSparseSnapshot: null,
    mobileActiveSlotIdx: 0,
    mobileSlotReplaceOnNextDigit: false,
    lastSlotMouseFocusAt: 0,
    mobileUseSystemKeyboard: false,
    binaryRecallInputMode: 'bits',
    resultReviewingCorrect: false,
    cardsRecallDisplayLayout: null,
    capturingHotkey: null,
    startKeyArmed: false,
    exitHintTimer: null,
    rafId: null
  };

  const SUN_ICON_SVG =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  const MOON_ICON_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

  // --- REFERENCIAS AL DOM ---
  const els = {
    metaThemeColor: document.getElementById('meta-theme-color'),
    btnToggleTheme: document.getElementById('btn-toggle-theme'),
    configPanel: document.getElementById('config-panel'),
    btnMobileConfig: document.getElementById('btn-mobile-config'),
    btnMobileMenu: document.getElementById('btn-mobile-menu'),
    btnCloseConfigDrawer: document.getElementById('btn-close-config-drawer'),
    btnCloseMenuDrawer: document.getElementById('btn-close-menu-drawer'),
    mobileDrawerBackdrop: document.getElementById('mobile-drawer-backdrop'),
    mobileMenuDrawer: document.getElementById('mobile-menu-drawer'),
    btnMobilePresets: document.getElementById('btn-mobile-presets'),
    btnMobileCasillero: document.getElementById('btn-mobile-casillero'),
    btnMobileStats: document.getElementById('btn-mobile-stats'),
    btnMobileAccount: document.getElementById('btn-mobile-account'),
    btnMobileHistory: document.getElementById('btn-mobile-history'),
    mobileLastAttemptDot: document.getElementById('mobile-last-attempt-dot'),
    btnMobileExportDb: document.getElementById('btn-mobile-export-db'),
    btnMobileImportDb: document.getElementById('btn-mobile-import-db'),
    stage: document.getElementById('stage'),
    tabs: document.querySelectorAll('.tab-btn:not(.disabled)'),
    numSysBtns: document.querySelectorAll('.num-sys-btn'),
    btnToggleZen: document.getElementById('btn-toggle-zen'),
    zenGhostLayer: document.getElementById('zen-ghost-layer'),
    btnDesktopMenu: document.getElementById('btn-desktop-menu'),
    desktopMenuPopover: document.getElementById('desktop-menu-popover'),
    btnOpenAccount: document.getElementById('btn-open-account'),
    btnOpenCasillero: document.getElementById('btn-open-casillero'),
    btnOpenStats: document.getElementById('btn-open-stats'),
    btnLastAttempt: document.getElementById('btn-last-attempt'),
    lastAttemptDot: document.getElementById('last-attempt-dot'),
    btnExportDb: document.getElementById('btn-export-db'),
    btnImportDb: document.getElementById('btn-import-db'),
    inputImportDb: document.getElementById('input-import-db'),

    kbdZen: document.getElementById('kbd-zen'),
    kbdCasillero: document.getElementById('kbd-casillero'),
    kbdStats: document.getElementById('kbd-stats'),
    kbdHistory: document.getElementById('kbd-history'),
    kbdStart: document.getElementById('kbd-start'),
    kbdEditorClose: document.getElementById('kbd-editor-close'),
    kbdHistoryClose: document.getElementById('kbd-history-close'),
    kbdHistoryNext: document.getElementById('kbd-history-next'),
    kbdCancelSlow: document.getElementById('kbd-cancel-slow'),
    kbdSubmitSlow: document.getElementById('kbd-submit-slow'),
    kbdNextRound: document.getElementById('kbd-next-round'),

    modeBtns: document.querySelectorAll('.seg-btn[data-mode]'),
    btnToggleHotkeys: document.getElementById('btn-toggle-hotkeys'),
    hotkeysConfigBody: document.getElementById('hotkeys-config-body'),
    triggerBtns: document.querySelectorAll('.trigger-btn[data-trigger]'),
    hotkeysList: document.getElementById('hotkeys-list'),
    btnResetHotkeys: document.getElementById('btn-reset-hotkeys'),

    presetTimeBtns: document.querySelectorAll('.preset-btn[data-time]'),
    customTimeWrap: document.getElementById('custom-time-wrap'),
    inputTime: document.getElementById('input-time'),
    btnTogglePresets: document.getElementById('btn-toggle-presets'),
    presetsPopover: document.getElementById('presets-popover'),
    presetsPopTitle: document.getElementById('presets-pop-title'),
    presetsPopSubtitle: document.getElementById('presets-pop-subtitle'),
    btnClosePresets: document.getElementById('btn-close-presets'),
    presetsOverwriteBanner: document.getElementById('presets-overwrite-banner'),
    presetsOverwriteText: document.getElementById('presets-overwrite-text'),
    btnCancelOverwrite: document.getElementById('btn-cancel-overwrite'),
    presetsFolderNote: document.getElementById('presets-folder-note'),
    inputPresetName: document.getElementById('input-preset-name'),
    btnSavePreset: document.getElementById('btn-save-preset'),
    presetsList: document.getElementById('presets-list'),
    btnImportSinglePreset: document.getElementById('btn-import-single-preset'),
    inputImportSinglePreset: document.getElementById('input-import-single-preset'),

    delayPresetBtns: document.querySelectorAll('.delay-preset-btn[data-delay]'),
    customDelayWrap: document.getElementById('custom-delay-wrap'),
    inputDelay: document.getElementById('input-delay'),
    fontSizeGroup: document.getElementById('fontsize-control-group'),
    inputFontSize: document.getElementById('input-fontsize'),
    fontSizeVal: document.getElementById('fontsize-val'),
    btnFontSizeDefault: document.getElementById('btn-fontsize-default'),

    // Decimales
    sectionDecimals: document.getElementById('section-decimals'),
    btnDecLenDec: document.getElementById('btn-dec-len-dec'),
    btnDecLenInc: document.getElementById('btn-dec-len-inc'),
    inputDecLength: document.getElementById('input-dec-length'),
    decColsBtns: document.querySelectorAll('.dec-cols-btn'),
    decRowsBtns: document.querySelectorAll('.dec-rows-btn'),
    btnDecFreeToggle: document.getElementById('btn-dec-free-toggle'),
    decFreeOptions: document.getElementById('dec-free-options'),
    btnOpenDecEditor: document.getElementById('btn-open-dec-editor'),
    btnDecPoolAll: document.getElementById('btn-dec-pool-all'),
    btnDecPoolNone: document.getElementById('btn-dec-pool-none'),
    btnDecGroupsSettings: document.getElementById('btn-dec-groups-settings'),
    decPoolContainer: document.getElementById('dec-pool-container'),

    // Visor de agrupaciones permitidas
    decGroupsPopover: document.getElementById('dec-groups-popover'),
    decGroupsTitle: document.getElementById('dec-groups-title'),
    decGroupsCount: document.getElementById('dec-groups-count'),
    btnCloseDecGroups: document.getElementById('btn-close-dec-groups'),
    inputDecGroupsSearch: document.getElementById('input-dec-groups-search'),
    btnDecGroupsAll: document.getElementById('btn-dec-groups-all'),
    btnDecGroupsNone: document.getElementById('btn-dec-groups-none'),
    decGroupsGrid: document.getElementById('dec-groups-grid'),
    btnDecGroupsMore: document.getElementById('btn-dec-groups-more'),

    // Binarios
    sectionBinaries: document.getElementById('section-binaries'),
    btnBinLenDec: document.getElementById('btn-bin-len-dec'),
    btnBinLenInc: document.getElementById('btn-bin-len-inc'),
    inputBinLength: document.getElementById('input-bin-length'),
    binColsBtns: document.querySelectorAll('.bin-cols-btn'),
    binRowsBtns: document.querySelectorAll('.bin-rows-btn'),
    btnBinFreeToggle: document.getElementById('btn-bin-free-toggle'),
    binBlockBtns: document.querySelectorAll('.bin-block-btn'),
    binFreeOptions: document.getElementById('bin-free-options'),
    btnOpenBinEditor: document.getElementById('btn-open-bin-editor'),
    btnBinPoolAll: document.getElementById('btn-bin-pool-all'),
    btnBinPoolNone: document.getElementById('btn-bin-pool-none'),
    btnBinGroupsSettings: document.getElementById('btn-bin-groups-settings'),
    binPoolContainer: document.getElementById('bin-pool-container'),
    binPoolCount: document.getElementById('bin-pool-count'),
    binGroupsPopover: document.getElementById('bin-groups-popover'),
    binGroupsTitle: document.getElementById('bin-groups-title'),
    binGroupsCount: document.getElementById('bin-groups-count'),
    btnCloseBinGroups: document.getElementById('btn-close-bin-groups'),
    inputBinGroupsSearch: document.getElementById('input-bin-groups-search'),
    btnBinGroupsAll: document.getElementById('btn-bin-groups-all'),
    btnBinGroupsNone: document.getElementById('btn-bin-groups-none'),
    binGroupsGrid: document.getElementById('bin-groups-grid'),
    btnBinGroupsMore: document.getElementById('btn-bin-groups-more'),

    // Hexadecimal
    sectionHex: document.getElementById('section-hex'),
    btnHexLenDec: document.getElementById('btn-hex-len-dec'),
    btnHexLenInc: document.getElementById('btn-hex-len-inc'),
    inputHexLength: document.getElementById('input-hex-length'),
    hexColsBtns: document.querySelectorAll('.hex-cols-btn'),
    hexRowsBtns: document.querySelectorAll('.hex-rows-btn'),
    btnOpenHexEditor: document.getElementById('btn-open-hex-editor'),
    btnHexPoolAll: document.getElementById('btn-hex-pool-all'),
    btnHexPoolNone: document.getElementById('btn-hex-pool-none'),
    btnHexGroupsSettings: document.getElementById('btn-hex-groups-settings'),
    hexPoolContainer: document.getElementById('hex-pool-container'),
    hexGroupsPopover: document.getElementById('hex-groups-popover'),
    hexGroupsTitle: document.getElementById('hex-groups-title'),
    hexGroupsCount: document.getElementById('hex-groups-count'),
    btnCloseHexGroups: document.getElementById('btn-close-hex-groups'),
    inputHexGroupsSearch: document.getElementById('input-hex-groups-search'),
    btnHexGroupsAll: document.getElementById('btn-hex-groups-all'),
    btnHexGroupsNone: document.getElementById('btn-hex-groups-none'),
    hexGroupsGrid: document.getElementById('hex-groups-grid'),
    btnHexGroupsMore: document.getElementById('btn-hex-groups-more'),

    // Cartas
    sectionNumberSystem: document.getElementById('section-number-system'),
    sectionCardsTop: document.getElementById('section-cards-top'),
    sectionCards: document.getElementById('section-cards'),
    cardColorBtns: document.querySelectorAll('.card-color-btn'),
    cardStudyBtns: document.querySelectorAll('.card-study-btn'),
    btnCardsLenDec: document.getElementById('btn-cards-len-dec'),
    btnCardsLenInc: document.getElementById('btn-cards-len-inc'),
    inputCardsLength: document.getElementById('input-cards-length'),
    cardsRepeatToggle: document.getElementById('cards-repeat-toggle'),
    cardsRepeatBtns: document.querySelectorAll('.cards-repeat-btn'),
    cardGroupBtns: document.querySelectorAll('.cards-group-btn'),
    btnOpenCardsEditor: document.getElementById('btn-open-cards-editor'),
    cardsPoolTitle: document.getElementById('cards-pool-title'),
    btnCardsAll: document.getElementById('btn-cards-all'),
    btnCardsNone: document.getElementById('btn-cards-none'),
    btnCardsGroupsSettings: document.getElementById('btn-cards-groups-settings'),
    cardsSideSuitsWrap: document.getElementById('cards-side-suits-wrap'),
    cardsSideSuitsLabel: document.getElementById('cards-side-suits-label'),
    cardsSuitsPool: document.getElementById('cards-suits-pool'),
    cardsSideRanksWrap: document.getElementById('cards-side-ranks-wrap'),
    cardsSideRanksLabel: document.getElementById('cards-side-ranks-label'),
    cardsRanksPool: document.getElementById('cards-ranks-pool'),

    // Recall Cartas
    cardsRecallMethodBtns: document.querySelectorAll('.cards-recall-method-btn'),
    cardsRecallWrap: document.getElementById('cards-recall-wrap'),
    cardsRecallStageFit: document.getElementById('cards-recall-stage-fit'),
    cardsRecallSlots: document.getElementById('cards-recall-slots'),
    cardsRecallModeSeg: document.getElementById('cards-recall-mode-seg'),
    btnCardsModeCas: document.getElementById('btn-cards-mode-cas'),
    btnCardsModeKbd: document.getElementById('btn-cards-mode-kbd'),
    cardsRecallPhasePill: document.getElementById('cards-recall-phase-pill'),
    cardsPendingRank: document.getElementById('cards-pending-rank'),
    btnCardsRecallKeys: document.getElementById('btn-cards-recall-keys'),
    btnCardsRecallUndo: document.getElementById('btn-cards-recall-undo'),
    cardsRecallKeysDrawer: document.getElementById('cards-recall-keys-drawer'),
    cardsKeysMap: document.getElementById('cards-keys-map'),
    cardsRecallKbdPad: document.getElementById('cards-recall-kbd-pad'),
    cardsRecallRanks: document.getElementById('cards-recall-ranks'),
    cardsRecallSuits: document.getElementById('cards-recall-suits'),
    cardsRecallCasPad: document.getElementById('cards-recall-cas-pad'),
    cardsCasInlineWrap: document.getElementById('cards-cas-inline-wrap'),
    cardsCasSteps: document.getElementById('cards-cas-steps'),
    cardsCasInput: document.getElementById('cards-cas-input'),
    cardsCasMatches: document.getElementById('cards-cas-matches'),

    // Vistas
    views: {
      IDLE: document.getElementById('view-idle'),
      GROUPS: document.getElementById('view-groups'),
      EDITOR: document.getElementById('view-editor'),
      HISTORY: document.getElementById('view-history'),
      PREWAIT: document.getElementById('view-prewait'),
      MEMORIZE: document.getElementById('view-memorize'),
      RECALL: document.getElementById('view-recall-slow'),
      RESULT: document.getElementById('view-result'),
      CAS_DRILL: document.getElementById('view-cas-drill')
    },

    // Panel derecho unificado de ajustes de agrupaciones
    groupsViewTitle: document.getElementById('groups-view-title'),
    groupsViewBadge: document.getElementById('groups-view-badge'),
    groupsSizeSwitcher: document.getElementById('groups-size-switcher'),
    groupsNumbersToggleWrap: document.getElementById('groups-numbers-toggle-wrap'),
    chkGroupsShowNumbers: document.getElementById('chk-groups-show-numbers'),
    chkGroupsShowWords: document.getElementById('chk-groups-show-words'),
    btnCloseGroupsView: document.getElementById('btn-close-groups-view'),
    inputGroupsSearch: document.getElementById('input-groups-search'),
    btnClearGroupsSearch: document.getElementById('btn-clear-groups-search'),
    groupsFilterBtns: document.querySelectorAll('.groups-filter-btn'),
    btnGroupsAll: document.getElementById('btn-groups-all'),
    btnGroupsNone: document.getElementById('btn-groups-none'),
    btnGroupsInvert: document.getElementById('btn-groups-invert'),
    btnSaveGroupRange: document.getElementById('btn-save-group-range'),
    groupsSavedRangesList: document.getElementById('groups-saved-ranges-list'),
    groupsViewGridWrap: document.getElementById('groups-view-grid-wrap'),
    groupsViewGrid: document.getElementById('groups-view-grid'),
    btnGroupsViewMore: document.getElementById('btn-groups-view-more'),
    groupsViewShown: document.getElementById('groups-view-shown'),

    idlePreviewWrap: document.getElementById('idle-preview-wrap'),
    idlePreviewBox: document.getElementById('idle-preview-box'),
    btnTogglePreview: document.getElementById('btn-toggle-preview'),
    idleWarning: document.getElementById('idle-warning'),
    btnStart: document.getElementById('btn-start'),

    // Editor
    btnTogglePanelsPopover: document.getElementById('btn-toggle-panels-popover'),
    editorActivePanelDot: document.getElementById('editor-active-panel-dot'),
    editorActivePanelLabel: document.getElementById('editor-active-panel-label'),
    editorPanelsCount: document.getElementById('editor-panels-count'),
    panelsPopover: document.getElementById('panels-popover'),
    panelsPopTitle: document.getElementById('panels-pop-title'),
    panelsPopSubtitle: document.getElementById('panels-pop-subtitle'),
    btnClosePanelsPopover: document.getElementById('btn-close-panels-popover'),
    inputNewPanelName: document.getElementById('input-new-panel-name'),
    btnSavePanelAs: document.getElementById('btn-save-panel-as'),
    btnSavePanelPop: document.getElementById('btn-save-panel-pop'),
    panelsOverwriteBanner: document.getElementById('panels-overwrite-banner'),
    panelsOverwriteText: document.getElementById('panels-overwrite-text'),
    btnCancelPanelOverwrite: document.getElementById('btn-cancel-panel-overwrite'),
    panelsFolderNote: document.getElementById('panels-folder-note'),
    panelsList: document.getElementById('panels-list'),
    btnImportSinglePanel: document.getElementById('btn-import-single-panel'),
    inputImportSinglePanel: document.getElementById('input-import-single-panel'),
    btnSnapGrid: document.getElementById('btn-snap-grid'),
    selectGridStep: document.getElementById('select-grid-step'),
    editorAutoActions: document.getElementById('editor-auto-actions'),
    editorReorderBanner: document.getElementById('editor-reorder-banner'),
    editorReorderText: document.getElementById('editor-reorder-text'),
    btnCancelReorder: document.getElementById('btn-cancel-reorder'),
    layoutViewport: document.getElementById('layout-viewport'),
    layoutCanvas: document.getElementById('layout-canvas'),
    editorGridSvg: document.getElementById('editor-grid-svg'),
    editorContextMenu: document.getElementById('editor-context-menu'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    zoomLevelLabel: document.getElementById('zoom-level-label'),
    btnZoomReset: document.getElementById('btn-zoom-reset'),
    mobileCountRailWrap: document.getElementById('mobile-count-rail-wrap'),
    btnMobileEditorCountInc: document.getElementById('btn-mobile-editor-count-inc'),
    inputMobileEditorCount: document.getElementById('input-mobile-editor-count'),
    btnMobileEditorCountDec: document.getElementById('btn-mobile-editor-count-dec'),
    btnMobileEditorUndo: document.getElementById('btn-mobile-editor-undo'),
    btnMobileEditorRedo: document.getElementById('btn-mobile-editor-redo'),
    mobileZoomTrack: document.getElementById('mobile-zoom-track'),
    mobileZoomFill: document.getElementById('mobile-zoom-fill'),
    mobileZoomThumb: document.getElementById('mobile-zoom-thumb'),
    mobileZoomLabel: document.getElementById('mobile-zoom-label'),
    btnCloseEditor: document.getElementById('btn-close-editor'),
    editorTouchModeBtns: document.querySelectorAll('.editor-touch-mode-btn'),
    editorDpadHint: document.getElementById('editor-dpad-hint'),
    btnDpadLeft: document.getElementById('btn-dpad-left'),
    btnDpadUp: document.getElementById('btn-dpad-up'),
    btnDpadDown: document.getElementById('btn-dpad-down'),
    btnDpadRight: document.getElementById('btn-dpad-right'),

    // Historial
    historyMeta: document.getElementById('history-meta'),
    historyDisplay: document.getElementById('history-display'),
    btnCloseHistory: document.getElementById('btn-close-history'),
    btnHistoryNext: document.getElementById('btn-history-next'),

    // Ejecución
    sequenceDisplay: document.getElementById('sequence-display'),
    recallSlotsBoard: document.getElementById('recall-slots-board'),
    hotkeyHintBar: document.getElementById('hotkey-hint-bar'),
    binRecallModeBar: document.getElementById('bin-recall-mode-bar'),
    binInputModeBtns: document.querySelectorAll('.bin-input-mode-btn'),
    answerInput: document.getElementById('answer-input'),
    answerCounter: document.getElementById('answer-counter'),
    mobileNumpad: document.getElementById('mobile-numpad'),
    mobileNumpadDigitBtns: document.querySelectorAll('#mobile-numpad .numpad-btn[data-digit]'),
    btnMobileOpenKeyboard: document.getElementById('btn-mobile-open-keyboard'),
    btnMobileBackspace: document.getElementById('btn-mobile-backspace'),
    btnMobileOpenKeyboardRow: document.getElementById('btn-mobile-open-keyboard-row'),
    btnMobileBackspaceRow: document.getElementById('btn-mobile-backspace-row'),
    recallActionRow: document.querySelector('#view-recall-slow .action-row'),
    btnMobileShowNumpad: document.getElementById('btn-mobile-show-numpad'),
    btnCancelSlow: document.getElementById('btn-cancel-slow'),
    btnSubmitSlow: document.getElementById('btn-submit-slow'),

    // Resultado
    resultBadge: document.getElementById('result-badge'),
    resultStats: document.getElementById('result-stats'),
    resultDiff: document.getElementById('result-diff'),
    btnReviewResult: document.getElementById('btn-review-result'),
    kbdReviewResult: document.getElementById('kbd-review-result'),
    btnNextRound: document.getElementById('btn-next-round'),

    // Reconocimiento Flash de Casillero
    btnCasBlocksDec: document.getElementById('btn-cas-blocks-dec'),
    btnCasBlocksInc: document.getElementById('btn-cas-blocks-inc'),
    inputCasBlocks: document.getElementById('input-cas-blocks'),
    idleCasMeta: document.getElementById('idle-cas-meta'),
    casDrillMeta: document.getElementById('cas-drill-meta'),
    casDrillCard: document.getElementById('cas-drill-card'),
    casDrillCode: document.getElementById('cas-drill-code'),
    casDrillReveal: document.getElementById('cas-drill-reveal'),
    casDrillWord: document.getElementById('cas-drill-word'),
    casDrillRevCode: document.getElementById('cas-drill-rev-code'),
    casDrillTime: document.getElementById('cas-drill-time'),
    casDrillActions: document.getElementById('cas-drill-actions'),
    btnCasDrillFail: document.getElementById('btn-cas-drill-fail'),
    btnCasDrillNext: document.getElementById('btn-cas-drill-next'),
    btnCasDrillExit: document.getElementById('btn-cas-drill-exit'),
    kbdCasDrillFail: document.getElementById('kbd-cas-drill-fail'),
    kbdCasDrillNext: document.getElementById('kbd-cas-drill-next'),
    kbdCasDrillExit: document.getElementById('kbd-cas-drill-exit')
  };

  // --- UTILIDADES MÓVILES Y CAJONES LATERALES (≤ 960px) ---
  function isMobileViewport() {
    return window.innerWidth <= MOBILE_BREAKPOINT_PX;
  }

  function hasOpenMobileDrawer() {
    return (
      document.body.classList.contains('drawer-left-open') ||
      document.body.classList.contains('drawer-right-open')
    );
  }

  function closeMobileDrawers() {
    document.body.classList.remove('drawer-left-open', 'drawer-right-open');
    if (els.btnMobileConfig) els.btnMobileConfig.setAttribute('aria-expanded', 'false');
    if (els.btnMobileMenu) els.btnMobileMenu.setAttribute('aria-expanded', 'false');
    if (els.mobileMenuDrawer) els.mobileMenuDrawer.setAttribute('aria-hidden', 'true');
    if (els.mobileDrawerBackdrop) els.mobileDrawerBackdrop.setAttribute('aria-hidden', 'true');
    hideEditorContextMenu();
  }

  function openLeftDrawer() {
    if (!isMobileViewport()) return;
    document.body.classList.remove('drawer-right-open');
    document.body.classList.add('drawer-left-open');
    if (els.btnMobileConfig) els.btnMobileConfig.setAttribute('aria-expanded', 'true');
    if (els.btnMobileMenu) els.btnMobileMenu.setAttribute('aria-expanded', 'false');
    if (els.mobileMenuDrawer) els.mobileMenuDrawer.setAttribute('aria-hidden', 'true');
    if (els.mobileDrawerBackdrop) els.mobileDrawerBackdrop.setAttribute('aria-hidden', 'false');
  }

  function openRightDrawer() {
    if (!isMobileViewport()) return;
    document.body.classList.remove('drawer-left-open');
    document.body.classList.add('drawer-right-open');
    if (els.btnMobileConfig) els.btnMobileConfig.setAttribute('aria-expanded', 'false');
    if (els.btnMobileMenu) els.btnMobileMenu.setAttribute('aria-expanded', 'true');
    if (els.mobileMenuDrawer) els.mobileMenuDrawer.setAttribute('aria-hidden', 'false');
    if (els.mobileDrawerBackdrop) els.mobileDrawerBackdrop.setAttribute('aria-hidden', 'false');
  }

  const DESKTOP_FREE_REF_W = 1480;
  const DESKTOP_FREE_REF_H = Math.round((DESKTOP_FREE_REF_W / CANVAS_ASPECT_RATIO) * 10) / 10;

  function getDesktopFreeBaseFontSize(baseFontSize = config.fontSize, opts = null) {
    const disc = opts?.disc || config.discipline;
    const count =
      Number.isInteger(opts?.slotCount) && opts.slotCount > 0
        ? opts.slotCount
        : getSlotCountForCurrentConfig();
    const charsPerSlot =
      Number.isInteger(opts?.charsPerSlot) && opts.charsPerSlot > 0
        ? opts.charsPerSlot
        : getCurrentDisciplineCols(disc);
    if (disc === 'cards') {
      return computeCardsStandardLayout(
        count,
        charsPerSlot,
        DESKTOP_FREE_REF_W,
        DESKTOP_FREE_REF_H,
        baseFontSize
      ).fontSize;
    }
    const rows =
      Number.isInteger(opts?.rows) && opts.rows > 0
        ? opts.rows
        : getCurrentDisciplineRows(disc);
    const layout = rows === 2 ? 'stack2' : rows === 3 ? 'stack3' : 'inline';
    return computeStandardDesktopFontSize(
      disc,
      count,
      charsPerSlot,
      layout,
      DESKTOP_FREE_REF_W,
      DESKTOP_FREE_REF_H,
      baseFontSize
    );
  }

  function getDesktopFreeFrameMetrics(availW, availH, baseFontSize = config.fontSize, opts = null) {
    const safeW = Math.max(120, Number(availW) || DESKTOP_FREE_REF_W);
    const safeH = Math.max(80, Number(availH) || DESKTOP_FREE_REF_H);
    const frameW = Math.min(safeW, safeH * CANVAS_ASPECT_RATIO);
    const frameH = frameW / CANVAS_ASPECT_RATIO;
    const scale = frameW / DESKTOP_FREE_REF_W;
    const effectiveBase = getDesktopFreeBaseFontSize(baseFontSize, opts);
    const fontSize = Math.max(7, Math.round(effectiveBase * scale * 10) / 10);
    return {
      frameW: Math.round(frameW * 10) / 10,
      frameH: Math.round(frameH * 10) / 10,
      scale,
      fontSize
    };
  }

  function getEditorStandardRefDims(slotCount = null) {
    if (isMobileViewport()) return null;
    return {
      refW: DESKTOP_FREE_REF_W,
      refH: DESKTOP_FREE_REF_H,
      fontSize: getDesktopFreeBaseFontSize(
        config.fontSize,
        Number.isInteger(slotCount) && slotCount > 0 ? { slotCount } : null
      )
    };
  }

  function resetBoxFrameStyles(el) {
    if (!el) return;
    el.style.width = '';
    el.style.height = '';
    el.style.minHeight = '';
    el.style.flex = '';
    el.style.margin = '';
    el.style.left = '';
    el.style.top = '';
    el.style.right = '';
    el.style.bottom = '';
    el.style.transform = '';
  }

  function applyMemorizeFreeFrame(el, enabled, baseFontSize = config.fontSize) {
    if (!el) return null;
    resetBoxFrameStyles(el);
    if (!enabled || isMobileViewport()) return null;
    const stageW = els.stage?.clientWidth || getStageReferenceDimensions().refW;
    const stageH = els.stage?.clientHeight || getStageReferenceDimensions().refH;
    const metrics = getDesktopFreeFrameMetrics(stageW, stageH, baseFontSize);
    el.style.left = '50%';
    el.style.top = '50%';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.width = `${metrics.frameW}px`;
    el.style.height = `${metrics.frameH}px`;
    el.style.transform = 'translate(-50%, -50%)';
    el.style.fontSize = `${metrics.fontSize}px`;
    return metrics;
  }

  function applyFlexBoardFreeFrame(el, availW, availH, baseFontSize = config.fontSize) {
    const metrics = getDesktopFreeFrameMetrics(availW, availH, baseFontSize);
    if (el) {
      el.style.width = `${metrics.frameW}px`;
      el.style.height = `${metrics.frameH}px`;
      el.style.minHeight = '0';
      el.style.flex = '0 0 auto';
      el.style.margin = 'auto';
    }
    return metrics;
  }

  function getEditorPreviewFontSize(baseFontSize = config.fontSize) {
    const canvasWidth = els.layoutCanvas?.clientWidth || 720;
    const canvasHeight =
      els.layoutCanvas?.clientHeight || Math.round(canvasWidth / CANVAS_ASPECT_RATIO);
    if (!isMobileViewport()) {
      return Math.max(6, getDesktopFreeFrameMetrics(canvasWidth, canvasHeight, baseFontSize).fontSize);
    }
    const baseSize = getEffectiveFontSize(baseFontSize, true);
    return Math.max(6, Math.round(baseSize * getCanvasFontScale() * 10) / 10);
  }

  function getEffectiveFontSize(baseFontSize = config.fontSize, isFree = false) {
    if (!isMobileViewport()) {
      if (isFree) {
        const stageW = els.stage?.clientWidth || Math.max(400, window.innerWidth - 390);
        const stageH = els.stage?.clientHeight || Math.max(360, window.innerHeight - 90);
        return getDesktopFreeFrameMetrics(stageW, stageH, baseFontSize).fontSize;
      }
      const stageW = els.stage?.clientWidth || Math.max(400, window.innerWidth - 390);
      if (stageW >= 760) return baseFontSize;
      const scale = Math.max(0.45, stageW / 760);
      return Math.max(14, Math.round(baseFontSize * scale * 10) / 10);
    }
    const stageW = els.stage?.clientWidth || Math.max(280, window.innerWidth - 24);
    const refDesktopW = isFree ? 960 : 760;
    const minScale = isFree ? 0.32 : 0.42;
    const scale = Math.max(minScale, Math.min(1, stageW / refDesktopW));
    return Math.max(14, Math.round(baseFontSize * scale * 10) / 10);
  }

  // --- PERFILES AUTOMÁTICOS POR TIEMPO Y DETECCIÓN DE COINCIDENCIA ---
  function getActiveTimeSlot(disc = config.discipline) {
    const slot = config.activeTimeSlotByDiscipline?.[disc];
    if (slot === '1' || slot === '4' || slot === 'custom') return slot;
    if (config.duration === 1) return '1';
    if (config.duration === 4) return '4';
    return 'custom';
  }

  function normalizeZenAnchor(anchor) {
    if (!anchor || typeof anchor.x !== 'number' || typeof anchor.y !== 'number') {
      return { x: 50, y: 50 };
    }
    return {
      x: roundCoord(Math.max(3, Math.min(97, anchor.x))),
      y: roundCoord(Math.max(4, Math.min(96, anchor.y)))
    };
  }

  function getEffectivePanelIdForCompare(disc, panelId) {
    if (!panelId) return null;
    const found = getPanelsForDiscipline(disc).find((p) => p.id === panelId);
    return found ? found.id : null;
  }

  function sanitizeCardsSubset(raw, validList) {
    if (!Array.isArray(raw)) return null;
    const validSet = new Set(validList);
    const chosen = new Set();
    raw.forEach((v) => {
      if (typeof v === 'string' && validSet.has(v)) chosen.add(v);
    });
    if (chosen.size === 0) return [];
    if (chosen.size === validList.length) return null;
    return validList.filter((item) => chosen.has(item));
  }

  function resolveComparableFreeSlots(profile, disc, fallbackPanel = null) {
    if (Array.isArray(profile?.freeDraftSlots) && profile.freeDraftSlots.length > 0) {
      return cloneSlots(profile.freeDraftSlots);
    }
    if (fallbackPanel && Array.isArray(fallbackPanel.slots) && fallbackPanel.slots.length > 0) {
      return cloneSlots(fallbackPanel.slots);
    }
    const panelId =
      disc === 'decimals'
        ? profile?.activeDecimalPanelId
        : disc === 'hex'
          ? profile?.activeHexPanelId
          : profile?.activeBinaryPanelId;
    if (panelId) {
      const matched = panels.find((p) => p.id === panelId && p.discipline === disc);
      if (matched && Array.isArray(matched.slots) && matched.slots.length > 0) {
        return cloneSlots(matched.slots);
      }
    }
    return null;
  }

  // Clave canónica de una configuración (excluye Lento/Rápido e incluye ancla Zen)
  function getComparableProfileKey(profile, disc, fallbackPanel = null) {
    if (!profile || typeof profile !== 'object') return '';

    const duration = roundCoord(
      Number.isFinite(Number(profile.duration))
        ? Math.min(120, Math.max(0.1, Number(profile.duration)))
        : 1
    );
    const countdown = roundCoord(
      Number.isFinite(Number(profile.countdown))
        ? Math.min(3, Math.max(0, Number(profile.countdown)))
        : 1
    );
    const fontSize = Number.isFinite(Number(profile.fontSize))
      ? Math.min(120, Math.max(16, Number(profile.fontSize)))
      : DEFAULT_FONT_SIZE;
    const anchor = normalizeZenAnchor(profile.zenAnchor);


    if (disc === 'decimals') {
      const decimalLength = Number.isFinite(Number(profile.decimalLength))
        ? Math.min(200, Math.max(1, parseInt(profile.decimalLength, 10)))
        : DEFAULT_CONFIG.decimalLength;
      const decimalGrouping = ['1', '2', '3', 'free'].includes(profile.decimalGrouping)
        ? profile.decimalGrouping
        : '2';
      const decimalCols = [1, 2, 3].includes(Number(profile.decimalCols))
        ? Number(profile.decimalCols)
        : decimalGrouping === 'free'
          ? [1, 2, 3].includes(Number(profile.decimalFreeBlockSize))
            ? Number(profile.decimalFreeBlockSize)
            : 2
          : Number(decimalGrouping) || 2;
      const decimalRows = [1, 2, 3].includes(Number(profile.decimalRows))
        ? Number(profile.decimalRows)
        : 1;
      const decimalFreeBlockSize = [1, 2, 3].includes(Number(profile.decimalFreeBlockSize))
        ? Number(profile.decimalFreeBlockSize)
        : decimalCols;
      const decimalFreeRows = [1, 2, 3].includes(Number(profile.decimalFreeRows))
        ? Number(profile.decimalFreeRows)
        : decimalRows;
      const effCols = decimalGrouping === 'free' ? decimalFreeBlockSize : decimalCols;
      const effRows = decimalGrouping === 'free' ? decimalFreeRows : decimalRows;
      const totalLen = effCols * effRows;
      const groupKey = `${effCols}x${effRows}`;

      let normalizedGroups = null;
      if (totalLen <= 3) {
        const rawCustomGroups =
          effRows === 1
            ? profile.allowedDecimalGroupsBySize?.[effCols]
            : profile.allowedDecimalGroupsByKey?.[groupKey];
        const totalForSize = Math.pow(10, totalLen);
        if (Array.isArray(rawCustomGroups)) {
          const uniq = Array.from(new Set(rawCustomGroups)).sort();
          normalizedGroups = uniq.length === totalForSize ? null : uniq;
        }
      }

      const allowedDecimals = Array.isArray(profile.allowedDecimals)
        ? Array.from(
            new Set(
              profile.allowedDecimals
                .map(Number)
                .filter((d) => Number.isInteger(d) && d >= 0 && d <= 9)
            )
          ).sort((a, b) => a - b)
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

      return JSON.stringify({
        disc,
        duration,
        countdown,
        fontSize,
        zenX: anchor.x,
        zenY: anchor.y,
        decimalLength,
        decimalCols,
        decimalRows,
        decimalGrouping,
        blockSize: decimalGrouping === 'free' ? decimalFreeBlockSize : null,
        freeRows: decimalGrouping === 'free' ? decimalFreeRows : null,
        freeSlots:
          decimalGrouping === 'free' ? resolveComparableFreeSlots(profile, 'decimals', fallbackPanel) : null,
        allowedDecimals,
        normalizedGroups
      });
    }

    if (disc === 'hex') {
      const hexLength = Number.isFinite(Number(profile.hexLength))
        ? Math.min(200, Math.max(1, parseInt(profile.hexLength, 10)))
        : DEFAULT_CONFIG.hexLength;
      const hexCols = [1, 2, 3].includes(Number(profile.hexCols))
        ? Number(profile.hexCols)
        : DEFAULT_CONFIG.hexCols;
      const hexRows = [1, 2, 3].includes(Number(profile.hexRows))
        ? Number(profile.hexRows)
        : DEFAULT_CONFIG.hexRows;
      const hexGrouping = profile.hexGrouping === 'free' ? 'free' : 'grid';
      const hexFreeBlockSize = [1, 2, 3].includes(Number(profile.hexFreeBlockSize))
        ? Number(profile.hexFreeBlockSize)
        : hexCols;
      const hexFreeRows = [1, 2, 3].includes(Number(profile.hexFreeRows))
        ? Number(profile.hexFreeRows)
        : hexRows;
      const effCols = hexGrouping === 'free' ? hexFreeBlockSize : hexCols;
      const effRows = hexGrouping === 'free' ? hexFreeRows : hexRows;
      const allowedHex = Array.isArray(profile.allowedHex)
        ? sanitizeAllowedHex(profile.allowedHex)
        : [...HEX_DIGITS];
      const totalLen = effCols * effRows;
      const hexGroupKey = `${effCols}x${effRows}`;
      let normalizedHexGroups = null;
      if (totalLen <= 3) {
        const rawHexGroups = profile.allowedHexGroupsByKey?.[hexGroupKey];
        const totalHexGroups = Math.pow(16, totalLen);
        if (Array.isArray(rawHexGroups)) {
          const uniq = Array.from(new Set(rawHexGroups)).sort();
          normalizedHexGroups = uniq.length === totalHexGroups ? null : uniq;
        }
      }

      return JSON.stringify({
        disc,
        duration,
        countdown,
        fontSize,
        zenX: anchor.x,
        zenY: anchor.y,
        hexLength,
        hexCols,
        hexRows,
        hexGrouping,
        blockSize: hexGrouping === 'free' ? hexFreeBlockSize : null,
        freeRows: hexGrouping === 'free' ? hexFreeRows : null,
        freeSlots:
          hexGrouping === 'free' ? resolveComparableFreeSlots(profile, 'hex', fallbackPanel) : null,
        allowedHex,
        normalizedHexGroups
      });
    }

    if (disc === 'cards') {
      const cardStudyTarget = ['cards', 'ranks', 'suits'].includes(profile.cardStudyTarget)
        ? profile.cardStudyTarget
        : 'cards';
      const cardRankUnitSize = Number(profile.cardRankUnitSize) === 2 ? 2 : 1;
      const cardSuitUnitSize = [1, 2, 3, 4].includes(Number(profile.cardSuitUnitSize))
        ? Number(profile.cardSuitUnitSize)
        : 1;
      const cardCount = Number.isFinite(Number(profile.cardCount))
        ? Math.min(208, Math.max(1, parseInt(profile.cardCount, 10)))
        : DEFAULT_CONFIG.cardCount;
      const cardNoRepeat = profile.cardNoRepeat !== false;
      const cardGrouping = [1, 2, 3, 4].includes(Number(profile.cardGrouping))
        ? Number(profile.cardGrouping)
        : DEFAULT_CONFIG.cardGrouping;
      const cardRecallMethod = ['keyboard', 'cas52', 'pao', 'palos4'].includes(profile.cardRecallMethod)
        ? profile.cardRecallMethod
        : 'keyboard';
      return JSON.stringify({
        disc,
        duration,
        countdown,
        fontSize,
        zenX: anchor.x,
        zenY: anchor.y,
        cardStudyTarget,
        cardRankUnitSize,
        cardSuitUnitSize,
        cardCount,
        cardNoRepeat,
        cardGrouping,
        cardRecallMethod,
        allowedCards: sanitizeCardsSubset(profile.allowedCards, ALL_CARDS_52),
        allowedCardRanks: sanitizeCardsSubset(profile.allowedCardRanks, CARD_RANKS),
        allowedCardRankPairs: sanitizeCardsSubset(profile.allowedCardRankPairs, ALL_CARD_RANK_PAIRS),
        allowedCardSuits: sanitizeCardsSubset(profile.allowedCardSuits, CARD_SUIT_IDS),
        allowedCardSuitPairs: sanitizeCardsSubset(profile.allowedCardSuitPairs, ALL_CARD_SUIT_PAIRS),
        allowedCardSuitTriples: sanitizeCardsSubset(profile.allowedCardSuitTriples, ALL_CARD_SUIT_TRIPLES),
        allowedCardSuitQuads: sanitizeCardsSubset(profile.allowedCardSuitQuads, ALL_CARD_SUIT_QUADS)
      });
    }

    const binaryLength = Number.isFinite(Number(profile.binaryLength))
      ? Math.min(504, Math.max(1, parseInt(profile.binaryLength, 10)))
      : DEFAULT_CONFIG.binaryLength;
    const binaryCols = [2, 3, 4].includes(Number(profile.binaryCols))
      ? Number(profile.binaryCols)
      : DEFAULT_CONFIG.binaryCols;
    const binaryRows = [1, 2, 3].includes(Number(profile.binaryRows))
      ? Number(profile.binaryRows)
      : DEFAULT_CONFIG.binaryRows;
    const binaryGrouping = profile.binaryGrouping === 'free' ? 'free' : 'grid';
    const binaryFreeBlockSize = [1, 2, 3, 4].includes(Number(profile.binaryFreeBlockSize))
      ? Number(profile.binaryFreeBlockSize)
      : binaryCols;
    const binaryFreeRows = [1, 2, 3].includes(Number(profile.binaryFreeRows))
      ? Number(profile.binaryFreeRows)
      : binaryRows;
    const effBits = binaryGrouping === 'free' ? binaryFreeBlockSize : binaryCols;
    const effRows = binaryGrouping === 'free' ? binaryFreeRows : binaryRows;
    const rawBinPool = profile.allowedBinariesByBits?.[effBits];
    const allowedBinaries = Array.isArray(rawBinPool)
      ? Array.from(new Set(rawBinPool)).sort()
      : generateAllBinaryStrings(effBits);
    const binGroupKey = `${effBits}x${effRows}`;
    const rawBinGroups = profile.allowedBinaryGroupsByBits?.[binGroupKey];
    const totalBinGroups = Math.pow(2, effBits * effRows);
    let normalizedBinGroups = null;
    if (Array.isArray(rawBinGroups)) {
      const uniq = Array.from(new Set(rawBinGroups)).sort();
      normalizedBinGroups = uniq.length === totalBinGroups ? null : uniq;
    }

    return JSON.stringify({
      disc,
      duration,
      countdown,
      fontSize,
      zenX: anchor.x,
      zenY: anchor.y,
      binaryLength,
      binaryCols,
      binaryRows,
      binaryGrouping,
      blockSize: binaryGrouping === 'free' ? binaryFreeBlockSize : null,
      freeRows: binaryGrouping === 'free' ? binaryFreeRows : null,
      freeSlots:
        binaryGrouping === 'free' ? resolveComparableFreeSlots(profile, 'binaries', fallbackPanel) : null,
      allowedBinaries,
      normalizedBinGroups
    });
  }

  function findMatchingPresetId(disc, profile, preferredId = null) {
    const list = internalPresets[disc] || [];
    if (list.length === 0 || !profile) return null;

    const targetKey = getComparableProfileKey(profile, disc);

    if (preferredId) {
      const preferred = list.find((p) => p.id === preferredId);
      if (preferred && getComparableProfileKey(preferred.profile, disc, preferred.panel) === targetKey) {
        return preferred.id;
      }
    }

    const match = list.find((p) => getComparableProfileKey(p.profile, disc, p.panel) === targetKey);
    return match ? match.id : null;
  }

  function syncActivePresetMatch(disc = config.discipline) {
    if (!config.activePresetIdByDiscipline) {
      config.activePresetIdByDiscipline = { decimals: null, binaries: null, hex: null, cards: null };
    }
    const currentProfile = extractDisciplineProfile(disc);
    const preferredId = config.activePresetIdByDiscipline[disc] || null;
    const matchedId = findMatchingPresetId(disc, currentProfile, preferredId);
    config.activePresetIdByDiscipline[disc] = matchedId;
    return matchedId;
  }

  function buildCanonicalDefaultProfile(disc, duration = 1) {
    const base = {
      mode: DEFAULT_CONFIG.mode,
      duration,
      countdown: DEFAULT_CONFIG.countdown,
      fontSize: DEFAULT_CONFIG.fontSize,
      zenAnchor: { x: 50, y: 50 },
      activePresetId: null,
      freeDraftSlots: null
    };


    if (disc === 'decimals') {
      return {
        ...base,
        decimalLength: DEFAULT_CONFIG.decimalLength,
        decimalCols: DEFAULT_CONFIG.decimalCols,
        decimalRows: DEFAULT_CONFIG.decimalRows,
        decimalGrouping: DEFAULT_CONFIG.decimalGrouping,
        decimalFreeBlockSize: DEFAULT_CONFIG.decimalFreeBlockSize,
        decimalFreeRows: DEFAULT_CONFIG.decimalFreeRows,
        allowedDecimals: [...DEFAULT_CONFIG.allowedDecimals],
        allowedDecimalGroupsBySize: { 1: null, 2: null, 3: null },
        allowedDecimalGroupsByKey: {},
        activeDecimalPanelId: null
      };
    }

    if (disc === 'hex') {
      return {
        ...base,
        hexLength: DEFAULT_CONFIG.hexLength,
        hexCols: DEFAULT_CONFIG.hexCols,
        hexRows: DEFAULT_CONFIG.hexRows,
        hexGrouping: DEFAULT_CONFIG.hexGrouping,
        hexFreeBlockSize: DEFAULT_CONFIG.hexFreeBlockSize,
        hexFreeRows: DEFAULT_CONFIG.hexFreeRows,
        allowedHex: [...HEX_DIGITS],
        allowedHexGroupsByKey: {},
        activeHexPanelId: null
      };
    }

    if (disc === 'cards') {
      return {
        ...base,
        cardColorMode: DEFAULT_CONFIG.cardColorMode,
        cardStudyTarget: DEFAULT_CONFIG.cardStudyTarget,
        cardRankUnitSize: DEFAULT_CONFIG.cardRankUnitSize,
        cardSuitUnitSize: DEFAULT_CONFIG.cardSuitUnitSize,
        cardCount: DEFAULT_CONFIG.cardCount,
        cardNoRepeat: DEFAULT_CONFIG.cardNoRepeat,
        cardGrouping: DEFAULT_CONFIG.cardGrouping,
        cardRecallMethod: 'keyboard',
        cardPanelFree: false,
        activeCardsPanelId: null,
        allowedCards: null,
        allowedCardRanks: null,
        allowedCardRankPairs: null,
        allowedCardSuits: null,
        allowedCardSuitPairs: null,
        allowedCardSuitTriples: null,
        allowedCardSuitQuads: null
      };
    }

    return {
      ...base,
      binaryLength: DEFAULT_CONFIG.binaryLength,
      binaryCols: DEFAULT_CONFIG.binaryCols,
      binaryRows: DEFAULT_CONFIG.binaryRows,
      binaryGrouping: DEFAULT_CONFIG.binaryGrouping,
      binaryFreeBlockSize: DEFAULT_CONFIG.binaryFreeBlockSize,
      binaryFreeRows: DEFAULT_CONFIG.binaryFreeRows,
      allowedBinariesByBits: structuredClone(DEFAULT_CONFIG.allowedBinariesByBits),
      allowedBinaryGroupsByBits: {},
      activeBinaryPanelId: null
    };
  }

  function isDefaultAllowedDecimals(arr) {
    if (!Array.isArray(arr) || arr.length !== 10) return false;
    const sorted = Array.from(
      new Set(arr.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 9))
    ).sort((a, b) => a - b);
    if (sorted.length !== 10) return false;
    for (let i = 0; i < 10; i++) {
      if (sorted[i] !== i) return false;
    }
    return true;
  }

  function isDefaultAllowedHex(arr) {
    if (!Array.isArray(arr) || arr.length !== 16) return false;
    const clean = sanitizeAllowedHex(arr);
    return clean.length === 16;
  }

  function isDefaultBinaryList(bits, arr) {
    const all = generateAllBinaryStrings(bits);
    if (!Array.isArray(arr) || arr.length !== all.length) return false;
    const set = new Set(arr);
    if (set.size !== all.length) return false;
    for (let i = 0; i < all.length; i++) {
      if (!set.has(all[i])) return false;
    }
    return true;
  }

  function isDefaultZenAnchor(anchor) {
    const norm = normalizeZenAnchor(anchor);
    return norm.x === 50 && norm.y === 50;
  }

  function compactAllowedDecimalGroups(map) {
    if (!map || typeof map !== 'object') return null;
    const out = {};
    VALID_GROUP_SIZES.forEach((size) => {
      if (Array.isArray(map[size])) {
        const all = generateAllDecimalGroups(size);
        const set = new Set(map[size]);
        if (set.size !== all.length) {
          out[size] = [...map[size]];
        }
      }
    });
    return Object.keys(out).length > 0 ? out : null;
  }

  function compactAllowedBinaries(map) {
    if (!map || typeof map !== 'object') return null;
    const out = {};
    [2, 3, 4, 5].forEach((bits) => {
      const val = map[bits];
      if (Array.isArray(val) && !isDefaultBinaryList(bits, val)) {
        out[bits] = [...val];
      }
    });
    return Object.keys(out).length > 0 ? out : null;
  }

  function compactDisciplineProfile(profile, disc, defaultDuration = 1, { includePresetId = true } = {}) {
    if (!profile || typeof profile !== 'object') return null;
    const def = buildCanonicalDefaultProfile(disc, defaultDuration);
    const out = {};

    if (['slow', 'fast', 'casillero'].includes(profile.mode) && profile.mode !== def.mode) {
      out.mode = profile.mode;
    }
    if (Number.isFinite(Number(profile.duration)) && Number(profile.duration) !== defaultDuration) {
      out.duration = Math.round(Math.min(120, Math.max(0.1, Number(profile.duration))) * 10) / 10;
    }
    if (
      Number.isFinite(Number(profile.countdown)) &&
      Number(profile.countdown) !== def.countdown
    ) {
      out.countdown = Math.round(Math.min(3, Math.max(0, Number(profile.countdown))) * 10) / 10;
    }
    if (Number.isFinite(Number(profile.fontSize)) && Number(profile.fontSize) !== def.fontSize) {
      out.fontSize = Math.min(120, Math.max(16, Number(profile.fontSize)));
    }
    if (profile.zenAnchor && !isDefaultZenAnchor(profile.zenAnchor)) {
      out.zenAnchor = normalizeZenAnchor(profile.zenAnchor);
    }
    if (includePresetId && profile.activePresetId) {
      out.activePresetId = profile.activePresetId;
    }


    if (disc === 'decimals') {
      if (
        Number.isFinite(Number(profile.decimalLength)) &&
        parseInt(profile.decimalLength, 10) !== def.decimalLength
      ) {
        out.decimalLength = Math.min(200, Math.max(1, parseInt(profile.decimalLength, 10)));
      }
      if ([1, 2, 3].includes(Number(profile.decimalCols)) && Number(profile.decimalCols) !== def.decimalCols) {
        out.decimalCols = Number(profile.decimalCols);
      }
      if ([1, 2, 3].includes(Number(profile.decimalRows)) && Number(profile.decimalRows) !== def.decimalRows) {
        out.decimalRows = Number(profile.decimalRows);
      }
      if (
        ['1', '2', '3', 'free'].includes(profile.decimalGrouping) &&
        profile.decimalGrouping !== def.decimalGrouping
      ) {
        out.decimalGrouping = profile.decimalGrouping;
      }
      if (
        [1, 2, 3].includes(Number(profile.decimalFreeBlockSize)) &&
        Number(profile.decimalFreeBlockSize) !== def.decimalFreeBlockSize
      ) {
        out.decimalFreeBlockSize = Number(profile.decimalFreeBlockSize);
      }
      if (
        [1, 2, 3].includes(Number(profile.decimalFreeRows)) &&
        Number(profile.decimalFreeRows) !== def.decimalFreeRows
      ) {
        out.decimalFreeRows = Number(profile.decimalFreeRows);
      }
      if (Array.isArray(profile.allowedDecimals) && !isDefaultAllowedDecimals(profile.allowedDecimals)) {
        out.allowedDecimals = [...profile.allowedDecimals];
      }
      const compGroups = compactAllowedDecimalGroups(profile.allowedDecimalGroupsBySize);
      if (compGroups) {
        out.allowedDecimalGroupsBySize = compGroups;
      }
      if (isPlainJsonObj(profile.allowedDecimalGroupsByKey)) {
        const compKeyGrp = {};
        Object.entries(profile.allowedDecimalGroupsByKey).forEach(([k, v]) => {
          if (Array.isArray(v)) compKeyGrp[k] = [...v];
        });
        if (Object.keys(compKeyGrp).length > 0) {
          out.allowedDecimalGroupsByKey = compKeyGrp;
        }
      }
      if (profile.activeDecimalPanelId) {
        out.activeDecimalPanelId = profile.activeDecimalPanelId;
      }
      if (Array.isArray(profile.freeDraftSlots) && profile.freeDraftSlots.length > 0) {
        out.freeDraftSlots = cloneSlots(profile.freeDraftSlots);
      }
    } else if (disc === 'hex') {
      if (
        Number.isFinite(Number(profile.hexLength)) &&
        parseInt(profile.hexLength, 10) !== def.hexLength
      ) {
        out.hexLength = Math.min(200, Math.max(1, parseInt(profile.hexLength, 10)));
      }
      if ([1, 2, 3].includes(Number(profile.hexCols)) && Number(profile.hexCols) !== def.hexCols) {
        out.hexCols = Number(profile.hexCols);
      }
      if ([1, 2, 3].includes(Number(profile.hexRows)) && Number(profile.hexRows) !== def.hexRows) {
        out.hexRows = Number(profile.hexRows);
      }
      if (profile.hexGrouping === 'free' && profile.hexGrouping !== def.hexGrouping) {
        out.hexGrouping = 'free';
      }
      if (
        [1, 2, 3].includes(Number(profile.hexFreeBlockSize)) &&
        Number(profile.hexFreeBlockSize) !== def.hexFreeBlockSize
      ) {
        out.hexFreeBlockSize = Number(profile.hexFreeBlockSize);
      }
      if (
        [1, 2, 3].includes(Number(profile.hexFreeRows)) &&
        Number(profile.hexFreeRows) !== def.hexFreeRows
      ) {
        out.hexFreeRows = Number(profile.hexFreeRows);
      }
      if (Array.isArray(profile.allowedHex) && !isDefaultAllowedHex(profile.allowedHex)) {
        out.allowedHex = sanitizeAllowedHex(profile.allowedHex);
      }
      if (isPlainJsonObj(profile.allowedHexGroupsByKey)) {
        const compHexGrp = {};
        Object.entries(profile.allowedHexGroupsByKey).forEach(([k, v]) => {
          if (Array.isArray(v)) compHexGrp[k] = [...v];
        });
        if (Object.keys(compHexGrp).length > 0) {
          out.allowedHexGroupsByKey = compHexGrp;
        }
      }
      if (profile.activeHexPanelId) {
        out.activeHexPanelId = profile.activeHexPanelId;
      }
      if (Array.isArray(profile.freeDraftSlots) && profile.freeDraftSlots.length > 0) {
        out.freeDraftSlots = cloneSlots(profile.freeDraftSlots);
      }
    } else if (disc === 'cards') {
      if ([2, 4].includes(Number(profile.cardColorMode)) && Number(profile.cardColorMode) !== def.cardColorMode) {
        out.cardColorMode = Number(profile.cardColorMode);
      }
      if (
        ['cards', 'ranks', 'suits'].includes(profile.cardStudyTarget) &&
        profile.cardStudyTarget !== def.cardStudyTarget
      ) {
        out.cardStudyTarget = profile.cardStudyTarget;
      }
      if (Number(profile.cardRankUnitSize) === 2 && def.cardRankUnitSize !== 2) {
        out.cardRankUnitSize = 2;
      }
      if (
        [1, 2, 3, 4].includes(Number(profile.cardSuitUnitSize)) &&
        Number(profile.cardSuitUnitSize) !== def.cardSuitUnitSize
      ) {
        out.cardSuitUnitSize = Number(profile.cardSuitUnitSize);
      }
      if (
        Number.isFinite(Number(profile.cardCount)) &&
        parseInt(profile.cardCount, 10) !== def.cardCount
      ) {
        out.cardCount = Math.min(208, Math.max(1, parseInt(profile.cardCount, 10)));
      }
      if (profile.cardNoRepeat === false && def.cardNoRepeat !== false) {
        out.cardNoRepeat = false;
      }
      if (
        [1, 2, 3, 4].includes(Number(profile.cardGrouping)) &&
        Number(profile.cardGrouping) !== def.cardGrouping
      ) {
        out.cardGrouping = Number(profile.cardGrouping);
      }
      if (['cas52', 'pao', 'palos4'].includes(profile.cardRecallMethod)) {
        out.cardRecallMethod = profile.cardRecallMethod;
      }
      if (profile.cardPanelFree === true) {
        out.cardPanelFree = true;
      }
      if (profile.activeCardsPanelId) {
        out.activeCardsPanelId = profile.activeCardsPanelId;
      }
      if (Array.isArray(profile.freeDraftSlots) && profile.freeDraftSlots.length > 0) {
        out.freeDraftSlots = cloneSlots(profile.freeDraftSlots);
      }
      const cardSubsetMap = [
        ['allowedCards', ALL_CARDS_52],
        ['allowedCardRanks', CARD_RANKS],
        ['allowedCardRankPairs', ALL_CARD_RANK_PAIRS],
        ['allowedCardSuits', CARD_SUIT_IDS],
        ['allowedCardSuitPairs', ALL_CARD_SUIT_PAIRS],
        ['allowedCardSuitTriples', ALL_CARD_SUIT_TRIPLES],
        ['allowedCardSuitQuads', ALL_CARD_SUIT_QUADS]
      ];
      cardSubsetMap.forEach(([field, valid]) => {
        const clean = sanitizeCardsSubset(profile[field], valid);
        if (clean !== null) out[field] = clean;
      });
    } else {
      if (
        Number.isFinite(Number(profile.binaryLength)) &&
        parseInt(profile.binaryLength, 10) !== def.binaryLength
      ) {
        out.binaryLength = Math.min(504, Math.max(1, parseInt(profile.binaryLength, 10)));
      }
      if ([2, 3, 4].includes(Number(profile.binaryCols)) && Number(profile.binaryCols) !== def.binaryCols) {
        out.binaryCols = Number(profile.binaryCols);
      }
      if ([1, 2, 3].includes(Number(profile.binaryRows)) && Number(profile.binaryRows) !== def.binaryRows) {
        out.binaryRows = Number(profile.binaryRows);
      }
      if (profile.binaryGrouping === 'free' && profile.binaryGrouping !== def.binaryGrouping) {
        out.binaryGrouping = 'free';
      }
      if (
        [1, 2, 3, 4].includes(Number(profile.binaryFreeBlockSize)) &&
        Number(profile.binaryFreeBlockSize) !== def.binaryFreeBlockSize
      ) {
        out.binaryFreeBlockSize = Number(profile.binaryFreeBlockSize);
      }
      if (
        [1, 2, 3].includes(Number(profile.binaryFreeRows)) &&
        Number(profile.binaryFreeRows) !== def.binaryFreeRows
      ) {
        out.binaryFreeRows = Number(profile.binaryFreeRows);
      }
      const compBin = compactAllowedBinaries(profile.allowedBinariesByBits);
      if (compBin) {
        out.allowedBinariesByBits = compBin;
      }
      if (isPlainJsonObj(profile.allowedBinaryGroupsByBits)) {
        const compBinGrp = {};
        Object.entries(profile.allowedBinaryGroupsByBits).forEach(([k, v]) => {
          if (Array.isArray(v)) compBinGrp[k] = [...v];
        });
        if (Object.keys(compBinGrp).length > 0) {
          out.allowedBinaryGroupsByBits = compBinGrp;
        }
      }
      if (profile.activeBinaryPanelId) {
        out.activeBinaryPanelId = profile.activeBinaryPanelId;
      }
      if (Array.isArray(profile.freeDraftSlots) && profile.freeDraftSlots.length > 0) {
        out.freeDraftSlots = cloneSlots(profile.freeDraftSlots);
      }
    }

    return Object.keys(out).length > 0 ? out : null;
  }

  function expandDisciplineProfile(profile, disc, fallbackDuration = 1) {
    if (!isPlainJsonObj(profile)) return null;
    const dur = Number.isFinite(Number(profile.duration))
      ? Math.round(Math.min(120, Math.max(0.1, Number(profile.duration))) * 10) / 10
      : fallbackDuration;
    const def = buildCanonicalDefaultProfile(disc, dur);
    const countdown = Number.isFinite(Number(profile.countdown))
      ? Math.round(Math.min(3, Math.max(0, Number(profile.countdown))) * 10) / 10
      : def.countdown;
    const fontSize = Number.isFinite(Number(profile.fontSize))
      ? Math.min(120, Math.max(16, Math.round(Number(profile.fontSize))))
      : def.fontSize;

    const expanded = {
      mode: ['slow', 'fast', 'casillero'].includes(profile.mode) ? profile.mode : 'slow',
      duration: dur,
      countdown,
      fontSize,
      zenAnchor: normalizeZenAnchor(profile.zenAnchor ?? def.zenAnchor),
      activePresetId: sanitizeSafeId(profile.activePresetId),
      freeDraftSlots: sanitizeSlotsArray(profile.freeDraftSlots, 504)
    };


    if (disc === 'decimals') {
      expanded.decimalLength = Number.isFinite(Number(profile.decimalLength))
        ? Math.min(200, Math.max(1, parseInt(profile.decimalLength, 10)))
        : def.decimalLength;
      expanded.decimalGrouping = ['1', '2', '3', 'free'].includes(profile.decimalGrouping)
        ? profile.decimalGrouping
        : def.decimalGrouping;
      expanded.decimalCols = [1, 2, 3].includes(Number(profile.decimalCols))
        ? Number(profile.decimalCols)
        : ['1', '2', '3'].includes(expanded.decimalGrouping)
          ? Number(expanded.decimalGrouping)
          : [1, 2, 3].includes(Number(profile.decimalFreeBlockSize))
            ? Number(profile.decimalFreeBlockSize)
            : def.decimalCols;
      expanded.decimalRows = [1, 2, 3].includes(Number(profile.decimalRows))
        ? Number(profile.decimalRows)
        : def.decimalRows;
      expanded.decimalFreeBlockSize = [1, 2, 3].includes(Number(profile.decimalFreeBlockSize))
        ? Number(profile.decimalFreeBlockSize)
        : expanded.decimalCols;
      expanded.decimalFreeRows = [1, 2, 3].includes(Number(profile.decimalFreeRows))
        ? Number(profile.decimalFreeRows)
        : expanded.decimalRows;
      expanded.allowedDecimals = Array.isArray(profile.allowedDecimals)
        ? sanitizeAllowedDecimals(profile.allowedDecimals)
        : [...def.allowedDecimals];
      expanded.allowedDecimalGroupsBySize = {
        1: sanitizeDecimalGroupsForSize(profile.allowedDecimalGroupsBySize?.[1], 1),
        2: sanitizeDecimalGroupsForSize(profile.allowedDecimalGroupsBySize?.[2], 2),
        3: sanitizeDecimalGroupsForSize(profile.allowedDecimalGroupsBySize?.[3], 3)
      };
      expanded.allowedDecimalGroupsByKey = {};
      if (isPlainJsonObj(profile.allowedDecimalGroupsByKey)) {
        Object.entries(profile.allowedDecimalGroupsByKey).forEach(([k, v]) => {
          const m = /^([1-3])x([2-3])$/.exec(k);
          if (m && Array.isArray(v)) {
            const cleaned = sanitizeDecimalGroupsForSize(v, Number(m[1]) * Number(m[2]));
            if (cleaned !== null) expanded.allowedDecimalGroupsByKey[k] = cleaned;
          }
        });
      }
      expanded.activeDecimalPanelId = sanitizeSafeId(profile.activeDecimalPanelId);
    } else if (disc === 'hex') {
      expanded.hexLength = Number.isFinite(Number(profile.hexLength))
        ? Math.min(200, Math.max(1, parseInt(profile.hexLength, 10)))
        : def.hexLength;
      expanded.hexCols = [1, 2, 3].includes(Number(profile.hexCols))
        ? Number(profile.hexCols)
        : def.hexCols;
      expanded.hexRows = [1, 2, 3].includes(Number(profile.hexRows))
        ? Number(profile.hexRows)
        : def.hexRows;
      expanded.hexGrouping = profile.hexGrouping === 'free' ? 'free' : 'grid';
      expanded.hexFreeBlockSize = [1, 2, 3].includes(Number(profile.hexFreeBlockSize))
        ? Number(profile.hexFreeBlockSize)
        : expanded.hexCols;
      expanded.hexFreeRows = [1, 2, 3].includes(Number(profile.hexFreeRows))
        ? Number(profile.hexFreeRows)
        : expanded.hexRows;
      expanded.allowedHex = Array.isArray(profile.allowedHex)
        ? sanitizeAllowedHex(profile.allowedHex)
        : [...HEX_DIGITS];
      expanded.allowedHexGroupsByKey = {};
      if (isPlainJsonObj(profile.allowedHexGroupsByKey)) {
        Object.entries(profile.allowedHexGroupsByKey).forEach(([k, v]) => {
          const m = /^([1-3])x([1-3])$/.exec(k);
          if (m && Array.isArray(v)) {
            const totalLen = Number(m[1]) * Number(m[2]);
            if (totalLen <= 3) {
              const cleaned = sanitizeHexGroupsForSize(v, totalLen);
              if (cleaned !== null) expanded.allowedHexGroupsByKey[k] = cleaned;
            }
          }
        });
      }
      expanded.activeHexPanelId = sanitizeSafeId(profile.activeHexPanelId);
    } else if (disc === 'cards') {
      expanded.cardColorMode = [2, 4].includes(Number(profile.cardColorMode))
        ? Number(profile.cardColorMode)
        : def.cardColorMode;
      expanded.cardStudyTarget = ['cards', 'ranks', 'suits'].includes(profile.cardStudyTarget)
        ? profile.cardStudyTarget
        : def.cardStudyTarget;
      expanded.cardRankUnitSize = Number(profile.cardRankUnitSize) === 2 ? 2 : 1;
      expanded.cardSuitUnitSize = [1, 2, 3, 4].includes(Number(profile.cardSuitUnitSize))
        ? Number(profile.cardSuitUnitSize)
        : 1;
      expanded.cardCount = Number.isFinite(Number(profile.cardCount))
        ? Math.min(208, Math.max(1, parseInt(profile.cardCount, 10)))
        : def.cardCount;
      expanded.cardNoRepeat = profile.cardNoRepeat !== false;
      expanded.cardGrouping = [1, 2, 3, 4].includes(Number(profile.cardGrouping))
        ? Number(profile.cardGrouping)
        : def.cardGrouping;
      expanded.cardRecallMethod = ['keyboard', 'cas52', 'pao', 'palos4'].includes(profile.cardRecallMethod)
        ? profile.cardRecallMethod
        : 'keyboard';
      expanded.cardPanelFree = Boolean(profile.cardPanelFree);
      expanded.activeCardsPanelId = sanitizeSafeId(profile.activeCardsPanelId);
      expanded.allowedCards = sanitizeCardsSubset(profile.allowedCards, ALL_CARDS_52);
      expanded.allowedCardRanks = sanitizeCardsSubset(profile.allowedCardRanks, CARD_RANKS);
      expanded.allowedCardRankPairs = sanitizeCardsSubset(profile.allowedCardRankPairs, ALL_CARD_RANK_PAIRS);
      expanded.allowedCardSuits = sanitizeCardsSubset(profile.allowedCardSuits, CARD_SUIT_IDS);
      expanded.allowedCardSuitPairs = sanitizeCardsSubset(profile.allowedCardSuitPairs, ALL_CARD_SUIT_PAIRS);
      expanded.allowedCardSuitTriples = sanitizeCardsSubset(profile.allowedCardSuitTriples, ALL_CARD_SUIT_TRIPLES);
      expanded.allowedCardSuitQuads = sanitizeCardsSubset(profile.allowedCardSuitQuads, ALL_CARD_SUIT_QUADS);
    } else {
      expanded.binaryLength = Number.isFinite(Number(profile.binaryLength))
        ? Math.min(504, Math.max(1, parseInt(profile.binaryLength, 10)))
        : def.binaryLength;
      expanded.binaryCols = [2, 3, 4].includes(Number(profile.binaryCols))
        ? Number(profile.binaryCols)
        : def.binaryCols;
      expanded.binaryRows = [1, 2, 3].includes(Number(profile.binaryRows))
        ? Number(profile.binaryRows)
        : def.binaryRows;
      expanded.binaryGrouping = profile.binaryGrouping === 'free' ? 'free' : 'grid';
      expanded.binaryFreeBlockSize = [1, 2, 3, 4].includes(Number(profile.binaryFreeBlockSize))
        ? Number(profile.binaryFreeBlockSize)
        : expanded.binaryCols;
      expanded.binaryFreeRows = [1, 2, 3].includes(Number(profile.binaryFreeRows))
        ? Number(profile.binaryFreeRows)
        : expanded.binaryRows;
      expanded.allowedBinariesByBits = {
        1: sanitizeBinaryListForBits(profile.allowedBinariesByBits?.[1], 1),
        2: sanitizeBinaryListForBits(profile.allowedBinariesByBits?.[2], 2),
        3: sanitizeBinaryListForBits(profile.allowedBinariesByBits?.[3], 3),
        4: sanitizeBinaryListForBits(profile.allowedBinariesByBits?.[4], 4)
      };
      expanded.allowedBinaryGroupsByBits = {};
      if (isPlainJsonObj(profile.allowedBinaryGroupsByBits)) {
        Object.entries(profile.allowedBinaryGroupsByBits).forEach(([k, v]) => {
          if (Array.isArray(v)) expanded.allowedBinaryGroupsByBits[k] = [...v];
        });
      }
      expanded.activeBinaryPanelId = sanitizeSafeId(profile.activeBinaryPanelId);
    }

    return expanded;
  }

  function compactConfigForExport(cfg) {
    const out = {};

    const scalarKeys = [
      'discipline',
      'lastNumberDiscipline',
      'mode',
      'casDrillBlocks',
      'cardColorMode',
      'cardStudyTarget',
      'cardRankUnitSize',
      'cardSuitUnitSize',
      'cardCount',
      'cardNoRepeat',
      'cardGrouping',
      'cardRecallMethod',
      'cardPanelFree',
      'activeCardsPanelId',
      'duration',
      'countdown',
      'fontSize',
      'theme',
      'startTrigger',
      'showPreview',
      'decimalLength',
      'decimalCols',
      'decimalRows',
      'decimalGrouping',
      'decimalFreeBlockSize',
      'decimalFreeRows',
      'activeDecimalPanelId',
      'binaryLength',
      'binaryCols',
      'binaryRows',
      'binaryGrouping',
      'binaryFreeBlockSize',
      'binaryFreeRows',
      'activeBinaryPanelId',
      'hexLength',
      'hexCols',
      'hexRows',
      'hexGrouping',
      'hexFreeBlockSize',
      'hexFreeRows',
      'activeHexPanelId',
      'snapToGrid',
      'gridSnapStep'
    ];
    scalarKeys.forEach((k) => {
      if (cfg[k] !== DEFAULT_CONFIG[k]) {
        out[k] = cfg[k];
      }
    });

    const hotkeysDiff = {};
    Object.keys(DEFAULT_HOTKEYS).forEach((hk) => {
      if (cfg.hotkeys?.[hk] && cfg.hotkeys[hk] !== DEFAULT_HOTKEYS[hk]) {
        hotkeysDiff[hk] = cfg.hotkeys[hk];
      }
    });
    if (Object.keys(hotkeysDiff).length > 0) {
      out.hotkeys = hotkeysDiff;
    }

    if (Array.isArray(cfg.allowedDecimals) && !isDefaultAllowedDecimals(cfg.allowedDecimals)) {
      out.allowedDecimals = [...cfg.allowedDecimals];
    }

    const compDecGroups = compactAllowedDecimalGroups(cfg.allowedDecimalGroupsBySize);
    if (compDecGroups) {
      out.allowedDecimalGroupsBySize = compDecGroups;
    }

    if (isPlainJsonObj(cfg.allowedDecimalGroupsByKey)) {
      const compDecKey = {};
      Object.entries(cfg.allowedDecimalGroupsByKey).forEach(([k, v]) => {
        if (Array.isArray(v)) compDecKey[k] = [...v];
      });
      if (Object.keys(compDecKey).length > 0) {
        out.allowedDecimalGroupsByKey = compDecKey;
      }
    }

    if (Array.isArray(cfg.allowedHex) && !isDefaultAllowedHex(cfg.allowedHex)) {
      out.allowedHex = sanitizeAllowedHex(cfg.allowedHex);
    }

    if (isPlainJsonObj(cfg.allowedHexGroupsByKey)) {
      const compHexKey = {};
      Object.entries(cfg.allowedHexGroupsByKey).forEach(([k, v]) => {
        if (Array.isArray(v)) compHexKey[k] = [...v];
      });
      if (Object.keys(compHexKey).length > 0) {
        out.allowedHexGroupsByKey = compHexKey;
      }
    }

    const compBinaries = compactAllowedBinaries(cfg.allowedBinariesByBits);
    if (compBinaries) {
      out.allowedBinariesByBits = compBinaries;
    }

    if (isPlainJsonObj(cfg.allowedBinaryGroupsByBits)) {
      const compBinGroups = {};
      Object.entries(cfg.allowedBinaryGroupsByBits).forEach(([k, v]) => {
        if (Array.isArray(v)) {
          compBinGroups[k] = [...v];
        }
      });
      if (Object.keys(compBinGroups).length > 0) {
        out.allowedBinaryGroupsByBits = compBinGroups;
      }
    }

    if (isPlainJsonObj(cfg.savedGroupRanges)) {
      const compRanges = {};
      Object.entries(cfg.savedGroupRanges).forEach(([k, arr]) => {
        if (Array.isArray(arr) && arr.length > 0) {
          compRanges[k] = arr.filter((s) => typeof s === 'string' && s.trim()).slice(0, 6);
        }
      });
      if (Object.keys(compRanges).length > 0) {
        out.savedGroupRanges = compRanges;
      }
    }
    if (cfg.groupsShowNumbers === false) {
      out.groupsShowNumbers = false;
    }
    if (cfg.groupsShowWords === false) {
      out.groupsShowWords = false;
    }

    const fallbackDecSlot =
      cfg.duration === 1 ? '1' : cfg.duration === 4 ? '4' : 'custom';
    const slotsDiff = {};
    const decSlot = cfg.activeTimeSlotByDiscipline?.decimals || fallbackDecSlot;
    if (decSlot !== fallbackDecSlot) slotsDiff.decimals = decSlot;
    const binSlot = cfg.activeTimeSlotByDiscipline?.binaries || '1';
    if (binSlot !== '1') slotsDiff.binaries = binSlot;
    const hexSlot = cfg.activeTimeSlotByDiscipline?.hex || '1';
    if (hexSlot !== '1') slotsDiff.hex = hexSlot;
    const cardsSlot = cfg.activeTimeSlotByDiscipline?.cards || '1';
    if (cardsSlot !== '1') slotsDiff.cards = cardsSlot;
    if (Object.keys(slotsDiff).length > 0) {
      out.activeTimeSlotByDiscipline = slotsDiff;
    }

    const cardSubsetKeys = [
      ['allowedCards', ALL_CARDS_52],
      ['allowedCardRanks', CARD_RANKS],
      ['allowedCardRankPairs', ALL_CARD_RANK_PAIRS],
      ['allowedCardSuits', CARD_SUIT_IDS],
      ['allowedCardSuitPairs', ALL_CARD_SUIT_PAIRS],
      ['allowedCardSuitTriples', ALL_CARD_SUIT_TRIPLES],
      ['allowedCardSuitQuads', ALL_CARD_SUIT_QUADS]
    ];
    cardSubsetKeys.forEach(([field, valid]) => {
      const clean = sanitizeCardsSubset(cfg[field], valid);
      if (clean !== null) out[field] = clean;
    });

    const presetsDiff = {};
    ALL_DISCIPLINES.forEach((disc) => {
      if (cfg.activePresetIdByDiscipline?.[disc]) {
        presetsDiff[disc] = cfg.activePresetIdByDiscipline[disc];
      }
    });
    if (Object.keys(presetsDiff).length > 0) {
      out.activePresetIdByDiscipline = presetsDiff;
    }

    const freeDraftDiff = {};
    ALL_DISCIPLINES.forEach((disc) => {
      const draft = cfg.freeDraftSlotsByDiscipline?.[disc];
      if (Array.isArray(draft) && draft.length > 0) {
        const activeId =
          disc === 'decimals'
            ? cfg.activeDecimalPanelId
            : disc === 'hex'
              ? cfg.activeHexPanelId
              : disc === 'cards'
                ? cfg.activeCardsPanelId
                : cfg.activeBinaryPanelId;
        const matched = activeId ? panels.find((p) => p.id === activeId) : null;
        const draftSig = JSON.stringify(cloneSlots(draft));
        const panelSig = matched ? JSON.stringify(cloneSlots(matched.slots)) : '';
        if (!matched || draftSig !== panelSig) {
          freeDraftDiff[disc] = cloneSlots(draft);
        }
      }
    });
    if (Object.keys(freeDraftDiff).length > 0) {
      out.freeDraftSlotsByDiscipline = freeDraftDiff;
    }

    const activeDisc = cfg.discipline || 'decimals';
    const activeSlot = getActiveTimeSlot(activeDisc);
    const tpOut = {};
    ALL_DISCIPLINES.forEach((disc) => {
      const discProfiles = cfg.timeProfiles?.[disc];
      if (!discProfiles || typeof discProfiles !== 'object') return;
      const discOut = {};
      ['1', '4', 'custom'].forEach((slot) => {
        if (disc === activeDisc && slot === activeSlot) return;
        const prof = discProfiles[slot];
        if (!prof || typeof prof !== 'object') return;
        const slotDefaultDur = slot === '4' ? 4 : 1;
        let comp = compactDisciplineProfile(prof, disc, slotDefaultDur);
        if (
          !comp &&
          disc === activeDisc &&
          (cfg.fontSize !== DEFAULT_CONFIG.fontSize || cfg.countdown !== DEFAULT_CONFIG.countdown)
        ) {
          comp = {};
          if (cfg.fontSize !== DEFAULT_CONFIG.fontSize) comp.fontSize = DEFAULT_CONFIG.fontSize;
          if (cfg.countdown !== DEFAULT_CONFIG.countdown) comp.countdown = DEFAULT_CONFIG.countdown;
        }
        if (comp) discOut[slot] = comp;
      });
      if (Object.keys(discOut).length > 0) {
        tpOut[disc] = discOut;
      }
    });
    if (Object.keys(tpOut).length > 0) {
      out.timeProfiles = tpOut;
    }

    if (!isDefaultZenAnchor(cfg.zenAnchor)) {
      out.zenAnchor = normalizeZenAnchor(cfg.zenAnchor);
    }

    return out;
  }

  function compactPresetsForExport(presetsObj) {
    if (!presetsObj || typeof presetsObj !== 'object') return null;
    const out = {};
    Object.keys(presetsObj).forEach((disc) => {
      const list = presetsObj[disc];
      if (!Array.isArray(list) || list.length === 0) return;
      out[disc] = list.map((p) => {
        const entry = {
          id: p.id,
          name: p.name,
          discipline: p.discipline || disc,
          savedAt: p.savedAt,
          profile:
            compactDisciplineProfile(p.profile, p.discipline || disc, 1, {
              includePresetId: false
            }) || {}
        };
        if (p.panel && Array.isArray(p.panel.slots) && p.panel.slots.length > 0) {
          entry.panel = {
            id: p.panel.id,
            name: p.panel.name,
            slots: cloneSlots(p.panel.slots)
          };
        }
        return entry;
      });
    });
    return Object.keys(out).length > 0 ? out : null;
  }

  function buildDefaultDisciplineProfile(disc, duration) {
    const base = {
      mode: DEFAULT_CONFIG.mode,
      duration,
      countdown: config.countdown,
      fontSize: config.fontSize,
      zenAnchor: { x: 50, y: 50 },
      activePresetId: null
    };


    if (disc === 'decimals') {
      return {
        ...base,
        decimalLength: DEFAULT_CONFIG.decimalLength,
        decimalCols: DEFAULT_CONFIG.decimalCols,
        decimalRows: DEFAULT_CONFIG.decimalRows,
        decimalGrouping: DEFAULT_CONFIG.decimalGrouping,
        decimalFreeBlockSize: DEFAULT_CONFIG.decimalFreeBlockSize,
        decimalFreeRows: DEFAULT_CONFIG.decimalFreeRows,
        allowedDecimals: [...DEFAULT_CONFIG.allowedDecimals],
        allowedDecimalGroupsBySize: { 1: null, 2: null, 3: null },
        allowedDecimalGroupsByKey: {},
        activeDecimalPanelId: null
      };
    }

    if (disc === 'hex') {
      return {
        ...base,
        hexLength: DEFAULT_CONFIG.hexLength,
        hexCols: DEFAULT_CONFIG.hexCols,
        hexRows: DEFAULT_CONFIG.hexRows,
        hexGrouping: DEFAULT_CONFIG.hexGrouping,
        hexFreeBlockSize: DEFAULT_CONFIG.hexFreeBlockSize,
        hexFreeRows: DEFAULT_CONFIG.hexFreeRows,
        allowedHex: [...HEX_DIGITS],
        allowedHexGroupsByKey: {},
        activeHexPanelId: null
      };
    }

    if (disc === 'cards') {
      return {
        ...base,
        cardColorMode: DEFAULT_CONFIG.cardColorMode,
        cardStudyTarget: DEFAULT_CONFIG.cardStudyTarget,
        cardRankUnitSize: DEFAULT_CONFIG.cardRankUnitSize,
        cardSuitUnitSize: DEFAULT_CONFIG.cardSuitUnitSize,
        cardCount: DEFAULT_CONFIG.cardCount,
        cardNoRepeat: DEFAULT_CONFIG.cardNoRepeat,
        cardGrouping: DEFAULT_CONFIG.cardGrouping,
        cardRecallMethod: 'keyboard',
        cardPanelFree: false,
        activeCardsPanelId: null,
        allowedCards: null,
        allowedCardRanks: null,
        allowedCardRankPairs: null,
        allowedCardSuits: null,
        allowedCardSuitPairs: null,
        allowedCardSuitTriples: null,
        allowedCardSuitQuads: null
      };
    }

    return {
      ...base,
      binaryLength: DEFAULT_CONFIG.binaryLength,
      binaryCols: DEFAULT_CONFIG.binaryCols,
      binaryRows: DEFAULT_CONFIG.binaryRows,
      binaryGrouping: DEFAULT_CONFIG.binaryGrouping,
      binaryFreeBlockSize: DEFAULT_CONFIG.binaryFreeBlockSize,
      binaryFreeRows: DEFAULT_CONFIG.binaryFreeRows,
      allowedBinariesByBits: structuredClone(DEFAULT_CONFIG.allowedBinariesByBits),
      allowedBinaryGroupsByBits: {},
      activeBinaryPanelId: null
    };
  }

  function extractDisciplineProfile(disc = config.discipline) {
    const base = {
      mode: config.mode,
      duration: config.duration,
      countdown: config.countdown,
      fontSize: config.fontSize,
      zenAnchor: normalizeZenAnchor(config.zenAnchor),
      activePresetId: config.activePresetIdByDiscipline?.[disc] || null
    };


    if (disc === 'decimals') {
      return {
        ...base,
        decimalLength: config.decimalLength,
        decimalCols: config.decimalCols,
        decimalRows: config.decimalRows,
        decimalGrouping: config.decimalGrouping,
        decimalFreeBlockSize: config.decimalFreeBlockSize,
        decimalFreeRows: config.decimalFreeRows,
        allowedDecimals: [...config.allowedDecimals],
        allowedDecimalGroupsBySize: {
          1: Array.isArray(config.allowedDecimalGroupsBySize[1])
            ? [...config.allowedDecimalGroupsBySize[1]]
            : null,
          2: Array.isArray(config.allowedDecimalGroupsBySize[2])
            ? [...config.allowedDecimalGroupsBySize[2]]
            : null,
          3: Array.isArray(config.allowedDecimalGroupsBySize[3])
            ? [...config.allowedDecimalGroupsBySize[3]]
            : null
        },
        allowedDecimalGroupsByKey: structuredClone(config.allowedDecimalGroupsByKey || {}),
        activeDecimalPanelId: config.activeDecimalPanelId,
        freeDraftSlots: Array.isArray(config.freeDraftSlotsByDiscipline?.decimals)
          ? cloneSlots(config.freeDraftSlotsByDiscipline.decimals)
          : null
      };
    }

    if (disc === 'hex') {
      return {
        ...base,
        hexLength: config.hexLength,
        hexCols: config.hexCols,
        hexRows: config.hexRows,
        hexGrouping: config.hexGrouping,
        hexFreeBlockSize: config.hexFreeBlockSize,
        hexFreeRows: config.hexFreeRows,
        allowedHex: [...(config.allowedHex || HEX_DIGITS)],
        allowedHexGroupsByKey: structuredClone(config.allowedHexGroupsByKey || {}),
        activeHexPanelId: config.activeHexPanelId,
        freeDraftSlots: Array.isArray(config.freeDraftSlotsByDiscipline?.hex)
          ? cloneSlots(config.freeDraftSlotsByDiscipline.hex)
          : null
      };
    }

    if (disc === 'cards') {
      return {
        ...base,
        cardStudyTarget: config.cardStudyTarget,
        cardRankUnitSize: config.cardRankUnitSize,
        cardSuitUnitSize: config.cardSuitUnitSize,
        cardCount: config.cardCount,
        cardNoRepeat: config.cardNoRepeat,
        cardGrouping: config.cardGrouping,
        cardRecallMethod: config.cardRecallMethod || 'keyboard',
        cardPanelFree: Boolean(config.cardPanelFree),
        activeCardsPanelId: config.activeCardsPanelId,
        freeDraftSlots: Array.isArray(config.freeDraftSlotsByDiscipline?.cards)
          ? cloneSlots(config.freeDraftSlotsByDiscipline.cards)
          : null,
        allowedCards: Array.isArray(config.allowedCards) ? [...config.allowedCards] : null,
        allowedCardRanks: Array.isArray(config.allowedCardRanks) ? [...config.allowedCardRanks] : null,
        allowedCardRankPairs: Array.isArray(config.allowedCardRankPairs) ? [...config.allowedCardRankPairs] : null,
        allowedCardSuits: Array.isArray(config.allowedCardSuits) ? [...config.allowedCardSuits] : null,
        allowedCardSuitPairs: Array.isArray(config.allowedCardSuitPairs) ? [...config.allowedCardSuitPairs] : null,
        allowedCardSuitTriples: Array.isArray(config.allowedCardSuitTriples) ? [...config.allowedCardSuitTriples] : null,
        allowedCardSuitQuads: Array.isArray(config.allowedCardSuitQuads) ? [...config.allowedCardSuitQuads] : null
      };
    }

    return {
      ...base,
      binaryLength: config.binaryLength,
      binaryCols: config.binaryCols,
      binaryRows: config.binaryRows,
      binaryGrouping: config.binaryGrouping,
      binaryFreeBlockSize: config.binaryFreeBlockSize,
      binaryFreeRows: config.binaryFreeRows,
      allowedBinariesByBits: structuredClone(config.allowedBinariesByBits),
      allowedBinaryGroupsByBits: structuredClone(config.allowedBinaryGroupsByBits || {}),
      activeBinaryPanelId: config.activeBinaryPanelId,
      freeDraftSlots: Array.isArray(config.freeDraftSlotsByDiscipline?.binaries)
        ? cloneSlots(config.freeDraftSlotsByDiscipline.binaries)
        : null
    };
  }

  function applyDisciplineProfile(profile, disc = config.discipline) {
    if (!isPlainJsonObj(profile)) return;

    if (['slow', 'fast', 'casillero'].includes(profile.mode)) {
      config.mode = profile.mode;
    }
    if (Number.isFinite(Number(profile.duration))) {
      config.duration = Math.round(Math.min(120, Math.max(0.1, Number(profile.duration))) * 10) / 10;
    }
    if (Number.isFinite(Number(profile.countdown))) {
      config.countdown = Math.round(Math.min(3, Math.max(0, Number(profile.countdown))) * 10) / 10;
    }
    if (Number.isFinite(Number(profile.fontSize))) {
      config.fontSize = Math.min(120, Math.max(16, Math.round(Number(profile.fontSize))));
    }
    config.zenAnchor = normalizeZenAnchor(profile.zenAnchor);

    if ('activePresetId' in profile) {
      if (!config.activePresetIdByDiscipline) {
        config.activePresetIdByDiscipline = { decimals: null, binaries: null, hex: null, cards: null };
      }
      config.activePresetIdByDiscipline[disc] = sanitizeSafeId(profile.activePresetId);
    }

    if (!config.freeDraftSlotsByDiscipline) {
      config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
    }


    if (disc === 'decimals') {
      if (Number.isFinite(Number(profile.decimalLength))) {
        config.decimalLength = Math.min(200, Math.max(1, parseInt(profile.decimalLength, 10)));
      }
      if (['1', '2', '3', 'free'].includes(profile.decimalGrouping)) {
        config.decimalGrouping = profile.decimalGrouping;
      }
      if ([1, 2, 3].includes(Number(profile.decimalCols))) {
        config.decimalCols = Number(profile.decimalCols);
      } else if (['1', '2', '3'].includes(profile.decimalGrouping)) {
        config.decimalCols = Number(profile.decimalGrouping);
      }
      if ([1, 2, 3].includes(Number(profile.decimalRows))) {
        config.decimalRows = Number(profile.decimalRows);
      } else {
        config.decimalRows = DEFAULT_CONFIG.decimalRows;
      }
      if ([1, 2, 3].includes(Number(profile.decimalFreeBlockSize))) {
        config.decimalFreeBlockSize = Number(profile.decimalFreeBlockSize);
      }
      if ([1, 2, 3].includes(Number(profile.decimalFreeRows))) {
        config.decimalFreeRows = Number(profile.decimalFreeRows);
      } else {
        config.decimalFreeRows = config.decimalRows;
      }
      if (Array.isArray(profile.allowedDecimals)) {
        config.allowedDecimals = sanitizeAllowedDecimals(profile.allowedDecimals);
      }
      if (isPlainJsonObj(profile.allowedDecimalGroupsBySize)) {
        config.allowedDecimalGroupsBySize = {
          1: sanitizeDecimalGroupsForSize(profile.allowedDecimalGroupsBySize[1], 1),
          2: sanitizeDecimalGroupsForSize(profile.allowedDecimalGroupsBySize[2], 2),
          3: sanitizeDecimalGroupsForSize(profile.allowedDecimalGroupsBySize[3], 3)
        };
      }
      config.allowedDecimalGroupsByKey = {};
      if (isPlainJsonObj(profile.allowedDecimalGroupsByKey)) {
        Object.entries(profile.allowedDecimalGroupsByKey).forEach(([k, v]) => {
          const m = /^([1-3])x([2-3])$/.exec(k);
          if (m && Array.isArray(v)) {
            const cleaned = sanitizeDecimalGroupsForSize(v, Number(m[1]) * Number(m[2]));
            if (cleaned !== null) config.allowedDecimalGroupsByKey[k] = cleaned;
          }
        });
      }
      if ('activeDecimalPanelId' in profile) {
        config.activeDecimalPanelId = sanitizeSafeId(profile.activeDecimalPanelId);
      }
      const cleanDraft = sanitizeSlotsArray(profile.freeDraftSlots, 200);
      if (cleanDraft) {
        config.freeDraftSlotsByDiscipline.decimals = cleanDraft;
      } else {
        const matched = getActivePanel('decimals');
        config.freeDraftSlotsByDiscipline.decimals = matched ? cloneSlots(matched.slots) : null;
      }
    } else if (disc === 'hex') {
      if (Number.isFinite(Number(profile.hexLength))) {
        config.hexLength = Math.min(200, Math.max(1, parseInt(profile.hexLength, 10)));
      }
      if ([1, 2, 3].includes(Number(profile.hexCols))) {
        config.hexCols = Number(profile.hexCols);
      }
      if ([1, 2, 3].includes(Number(profile.hexRows))) {
        config.hexRows = Number(profile.hexRows);
      }
      config.hexGrouping = profile.hexGrouping === 'free' ? 'free' : 'grid';
      if ([1, 2, 3].includes(Number(profile.hexFreeBlockSize))) {
        config.hexFreeBlockSize = Number(profile.hexFreeBlockSize);
      }
      if ([1, 2, 3].includes(Number(profile.hexFreeRows))) {
        config.hexFreeRows = Number(profile.hexFreeRows);
      } else {
        config.hexFreeRows = config.hexRows;
      }
      if (Array.isArray(profile.allowedHex)) {
        config.allowedHex = sanitizeAllowedHex(profile.allowedHex);
      }
      config.allowedHexGroupsByKey = {};
      if (isPlainJsonObj(profile.allowedHexGroupsByKey)) {
        Object.entries(profile.allowedHexGroupsByKey).forEach(([k, v]) => {
          const m = /^([1-3])x([1-3])$/.exec(k);
          if (m && Array.isArray(v)) {
            const totalLen = Number(m[1]) * Number(m[2]);
            if (totalLen <= 3) {
              const cleaned = sanitizeHexGroupsForSize(v, totalLen);
              if (cleaned !== null) config.allowedHexGroupsByKey[k] = cleaned;
            }
          }
        });
      }
      if ('activeHexPanelId' in profile) {
        config.activeHexPanelId = sanitizeSafeId(profile.activeHexPanelId);
      }
      const cleanDraft = sanitizeSlotsArray(profile.freeDraftSlots, 200);
      if (cleanDraft) {
        config.freeDraftSlotsByDiscipline.hex = cleanDraft;
      } else {
        const matched = getActivePanel('hex');
        config.freeDraftSlotsByDiscipline.hex = matched ? cloneSlots(matched.slots) : null;
      }
    } else if (disc === 'cards') {
      if (['cards', 'ranks', 'suits'].includes(profile.cardStudyTarget)) {
        config.cardStudyTarget = profile.cardStudyTarget;
      }
      if ([1, 2].includes(Number(profile.cardRankUnitSize))) {
        config.cardRankUnitSize = Number(profile.cardRankUnitSize);
      }
      if ([1, 2, 3, 4].includes(Number(profile.cardSuitUnitSize))) {
        config.cardSuitUnitSize = Number(profile.cardSuitUnitSize);
      }
      if (Number.isFinite(Number(profile.cardCount))) {
        config.cardCount = Math.min(208, Math.max(1, parseInt(profile.cardCount, 10)));
      }
      if (typeof profile.cardNoRepeat === 'boolean') {
        config.cardNoRepeat = profile.cardNoRepeat;
      }
      if ([1, 2, 3, 4].includes(Number(profile.cardGrouping))) {
        config.cardGrouping = Number(profile.cardGrouping);
      }
      config.cardRecallMethod = ['keyboard', 'cas52', 'pao', 'palos4'].includes(profile.cardRecallMethod)
        ? profile.cardRecallMethod
        : 'keyboard';
      config.cardPanelFree = Boolean(profile.cardPanelFree);
      if ('activeCardsPanelId' in profile) {
        config.activeCardsPanelId = sanitizeSafeId(profile.activeCardsPanelId);
      }
      const cleanCardsDraft = sanitizeSlotsArray(profile.freeDraftSlots, 208);
      if (cleanCardsDraft) {
        config.freeDraftSlotsByDiscipline.cards = cleanCardsDraft;
      } else {
        const matchedCards = getActivePanel('cards');
        config.freeDraftSlotsByDiscipline.cards = matchedCards ? cloneSlots(matchedCards.slots) : null;
      }
      if ('allowedCards' in profile) {
        config.allowedCards = sanitizeCardsSubset(profile.allowedCards, ALL_CARDS_52);
      }
      if ('allowedCardRanks' in profile) {
        config.allowedCardRanks = sanitizeCardsSubset(profile.allowedCardRanks, CARD_RANKS);
      }
      if ('allowedCardRankPairs' in profile) {
        config.allowedCardRankPairs = sanitizeCardsSubset(profile.allowedCardRankPairs, ALL_CARD_RANK_PAIRS);
      }
      if ('allowedCardSuits' in profile) {
        config.allowedCardSuits = sanitizeCardsSubset(profile.allowedCardSuits, CARD_SUIT_IDS);
      }
      if ('allowedCardSuitPairs' in profile) {
        config.allowedCardSuitPairs = sanitizeCardsSubset(profile.allowedCardSuitPairs, ALL_CARD_SUIT_PAIRS);
      }
      if ('allowedCardSuitTriples' in profile) {
        config.allowedCardSuitTriples = sanitizeCardsSubset(profile.allowedCardSuitTriples, ALL_CARD_SUIT_TRIPLES);
      }
      if ('allowedCardSuitQuads' in profile) {
        config.allowedCardSuitQuads = sanitizeCardsSubset(profile.allowedCardSuitQuads, ALL_CARD_SUIT_QUADS);
      }
    } else {
      if (Number.isFinite(Number(profile.binaryLength))) {
        config.binaryLength = Math.min(504, Math.max(1, parseInt(profile.binaryLength, 10)));
      }
      if ([2, 3, 4].includes(Number(profile.binaryCols))) {
        config.binaryCols = Number(profile.binaryCols);
      }
      if ([1, 2, 3].includes(Number(profile.binaryRows))) {
        config.binaryRows = Number(profile.binaryRows);
      }
      if (profile.binaryGrouping === 'free' || profile.binaryGrouping === 'grid') {
        config.binaryGrouping = profile.binaryGrouping;
      } else if (profile.binaryLayout === 'free') {
        config.binaryGrouping = 'free';
      } else {
        config.binaryGrouping = 'grid';
      }
      if ([1, 2, 3, 4].includes(Number(profile.binaryFreeBlockSize))) {
        config.binaryFreeBlockSize = Number(profile.binaryFreeBlockSize);
      }
      if ([1, 2, 3].includes(Number(profile.binaryFreeRows))) {
        config.binaryFreeRows = Number(profile.binaryFreeRows);
      }
      if (isPlainJsonObj(profile.allowedBinariesByBits)) {
        config.allowedBinariesByBits = {
          1: sanitizeBinaryListForBits(profile.allowedBinariesByBits[1], 1),
          2: sanitizeBinaryListForBits(profile.allowedBinariesByBits[2], 2),
          3: sanitizeBinaryListForBits(profile.allowedBinariesByBits[3], 3),
          4: sanitizeBinaryListForBits(profile.allowedBinariesByBits[4], 4)
        };
      }
      config.allowedBinaryGroupsByBits = {};
      if (isPlainJsonObj(profile.allowedBinaryGroupsByBits)) {
        Object.entries(profile.allowedBinaryGroupsByBits).forEach(([k, v]) => {
          if (Array.isArray(v)) config.allowedBinaryGroupsByBits[k] = [...v];
        });
      }
      if ('activeBinaryPanelId' in profile) {
        config.activeBinaryPanelId = sanitizeSafeId(profile.activeBinaryPanelId);
      }
      const cleanDraft = sanitizeSlotsArray(profile.freeDraftSlots, 504);
      if (cleanDraft) {
        config.freeDraftSlotsByDiscipline.binaries = cleanDraft;
      } else {
        const matched = getActivePanel('binaries');
        config.freeDraftSlotsByDiscipline.binaries = matched ? cloneSlots(matched.slots) : null;
      }
    }
  }

  function saveCurrentIntoActiveTimeSlot(disc = config.discipline) {
    if (!config.timeProfiles[disc]) {
      config.timeProfiles[disc] = { '1': null, '4': null, custom: null };
    }
    const slot = getActiveTimeSlot(disc);
    config.timeProfiles[disc][slot] = extractDisciplineProfile(disc);
  }

  function reconcileSlotPresets() {
    ALL_DISCIPLINES.forEach((disc) => {
      const profiles = config.timeProfiles?.[disc];
      if (!profiles) return;

      ['1', '4', 'custom'].forEach((slot) => {
        const prof = profiles[slot];
        if (!prof) return;
        prof.activePresetId = findMatchingPresetId(disc, prof, prof.activePresetId || null);
      });
    });

    syncActivePresetMatch(config.discipline);
  }

  function switchTimeSlot(targetSlot, overrideDuration = null) {
    abortTrainingToIdle();
    const modeBeforeTimeChange = config.mode;
    const disc = config.discipline;
    const prevSlot = getActiveTimeSlot(disc);

    // Guardar siempre la ranura saliente antes de cambiar
    saveCurrentIntoActiveTimeSlot(disc);

    if (!config.activeTimeSlotByDiscipline) {
      config.activeTimeSlotByDiscipline = { decimals: '1', binaries: '1', hex: '1', cards: '1' };
    }
    config.activeTimeSlotByDiscipline[disc] = targetSlot;

    const savedProfile = config.timeProfiles?.[disc]?.[targetSlot];

    if (prevSlot !== targetSlot) {
      if (savedProfile) {
        applyDisciplineProfile(savedProfile, disc);
      } else if (targetSlot === '1' || targetSlot === '4') {
        applyDisciplineProfile(buildDefaultDisciplineProfile(disc, Number(targetSlot)), disc);
      } else {
        config.activePresetIdByDiscipline[disc] = null;
      }
    }

    config.mode = modeBeforeTimeChange;

    if (targetSlot === '1') {
      config.duration = 1;
    } else if (targetSlot === '4') {
      config.duration = 4;
    } else if (overrideDuration !== null) {
      config.duration = Math.round(Math.min(120, Math.max(0.1, overrideDuration)) * 10) / 10;
    }

    if (config.mode !== 'fast' && runtime.phase === 'HISTORY') {
      goToIdle();
    }
    if (runtime.phase === 'EDITOR' && !isFreeModeActive()) {
      goToIdle();
    }

    persistConfig();
    syncUI();
  }

  // --- PERSISTENCIA Y CACHÉ SÍNCRONA DE ARRANQUE ---
  const BOOT_CACHE_KEY = 'speed_memory_boot_cache_v1';

  function writeBootCache() {
    try {
      localStorage.setItem('speed_memory_theme', config.theme);
      localStorage.setItem(
        BOOT_CACHE_KEY,
        JSON.stringify({
          config
        })
      );
    } catch {}
  }

  function hydrateFromBootCacheSync() {
    try {
      const raw = localStorage.getItem(BOOT_CACHE_KEY);
      const cached = raw ? JSON.parse(raw) : null;
      const rawDbConfig = localStorage.getItem('smpro_db_config');
      const rawDbPanels = localStorage.getItem('smpro_db_panels');
      const rawDbPresets = localStorage.getItem('smpro_db_configPresets');

      const srcConfig = rawDbConfig ? JSON.parse(rawDbConfig) : cached?.config;
      const srcPanels = rawDbPanels ? JSON.parse(rawDbPanels) : cached?.panels;
      const srcPresets = rawDbPresets ? JSON.parse(rawDbPresets) : cached?.internalPresets;

      if (!srcConfig && !isPlainJsonObj(cached)) return false;
      if (
        (srcConfig && hasUnsafeJsonKeys(srcConfig)) ||
        (srcPanels && hasUnsafeJsonKeys(srcPanels)) ||
        (srcPresets && hasUnsafeJsonKeys(srcPresets))
      ) {
        return false;
      }

      config = mergeConfig(srcConfig);
      panels = mergePanels(srcPanels);
      internalPresets = mergeInternalPresets(srcPresets);
      reconcileSlotPresets();
      saveCurrentIntoActiveTimeSlot(config.discipline);
      syncUI();
      return true;
    } catch {
      return false;
    }
  }

  async function persistConfig() {
    syncActivePresetMatch(config.discipline);
    saveCurrentIntoActiveTimeSlot(config.discipline);
    writeBootCache();
    await window.SpeedMemoryDB.set('config', config);
  }

  async function persistPanels() {
    writeBootCache();
    await window.SpeedMemoryDB.set('panels', panels);
  }

  async function persistInternalPresets() {
    writeBootCache();
    await window.SpeedMemoryDB.set('configPresets', internalPresets);
  }

  function mergeConfig(saved) {
    const merged = structuredClone(DEFAULT_CONFIG);
    if (!isPlainJsonObj(saved)) return merged;

    merged.discipline = ALL_DISCIPLINES.includes(saved.discipline) ? saved.discipline : 'decimals';
    merged.lastNumberDiscipline = NUMBER_SYSTEMS.includes(saved.lastNumberDiscipline)
      ? saved.lastNumberDiscipline
      : NUMBER_SYSTEMS.includes(merged.discipline)
        ? merged.discipline
        : 'decimals';
    merged.mode = ['slow', 'fast', 'casillero'].includes(saved.mode) ? saved.mode : 'slow';

    merged.cardColorMode = [2, 4].includes(Number(saved.cardColorMode))
      ? Number(saved.cardColorMode)
      : DEFAULT_CONFIG.cardColorMode;
    merged.cardStudyTarget = ['cards', 'ranks', 'suits'].includes(saved.cardStudyTarget)
      ? saved.cardStudyTarget
      : DEFAULT_CONFIG.cardStudyTarget;
    merged.cardRankUnitSize = Number(saved.cardRankUnitSize) === 2 ? 2 : 1;
    merged.cardSuitUnitSize = [1, 2, 3, 4].includes(Number(saved.cardSuitUnitSize))
      ? Number(saved.cardSuitUnitSize)
      : 1;
    const cardCntVal = parseInt(saved.cardCount, 10);
    merged.cardCount = Number.isFinite(cardCntVal)
      ? Math.min(208, Math.max(1, cardCntVal))
      : DEFAULT_CONFIG.cardCount;
    merged.cardNoRepeat =
      saved.cardNoRepeat === undefined ? DEFAULT_CONFIG.cardNoRepeat : Boolean(saved.cardNoRepeat);
    merged.cardGrouping = [1, 2, 3, 4].includes(Number(saved.cardGrouping))
      ? Number(saved.cardGrouping)
      : DEFAULT_CONFIG.cardGrouping;
    merged.cardRecallMethod = ['keyboard', 'cas52', 'pao', 'palos4'].includes(saved.cardRecallMethod)
      ? saved.cardRecallMethod
      : 'keyboard';
    merged.cardSuitKeys = { ...DEFAULT_CONFIG.cardSuitKeys };
    if (isPlainJsonObj(saved.cardSuitKeys)) {
      CARD_SUIT_IDS.forEach((sid) => {
        const k = typeof saved.cardSuitKeys[sid] === 'string' ? saved.cardSuitKeys[sid].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 1) : '';
        if (k) merged.cardSuitKeys[sid] = k;
      });
    }
    merged.cardPanelFree = Boolean(saved.cardPanelFree);
    merged.activeCardsPanelId = sanitizeSafeId(saved.activeCardsPanelId);
    merged.allowedCards = sanitizeCardsSubset(saved.allowedCards, ALL_CARDS_52);
    merged.allowedCardRanks = sanitizeCardsSubset(saved.allowedCardRanks, CARD_RANKS);
    merged.allowedCardRankPairs = sanitizeCardsSubset(saved.allowedCardRankPairs, ALL_CARD_RANK_PAIRS);
    merged.allowedCardSuits = sanitizeCardsSubset(saved.allowedCardSuits, CARD_SUIT_IDS);
    merged.allowedCardSuitPairs = sanitizeCardsSubset(saved.allowedCardSuitPairs, ALL_CARD_SUIT_PAIRS);
    merged.allowedCardSuitTriples = sanitizeCardsSubset(saved.allowedCardSuitTriples, ALL_CARD_SUIT_TRIPLES);
    merged.allowedCardSuitQuads = sanitizeCardsSubset(saved.allowedCardSuitQuads, ALL_CARD_SUIT_QUADS);

    const casBlocksVal = parseInt(saved.casDrillBlocks, 10);
    merged.casDrillBlocks = Number.isFinite(casBlocksVal)
      ? Math.min(4, Math.max(1, casBlocksVal))
      : DEFAULT_CONFIG.casDrillBlocks;

    const durVal = Number(saved.duration);
    merged.duration = Number.isFinite(durVal)
      ? Math.round(Math.min(120, Math.max(0.1, durVal)) * 10) / 10
      : DEFAULT_CONFIG.duration;

    const delayVal = Number(saved.countdown);
    merged.countdown = Number.isFinite(delayVal)
      ? Math.round(Math.min(3, Math.max(0, delayVal)) * 10) / 10
      : DEFAULT_CONFIG.countdown;

    const fsVal = Number(saved.fontSize);
    merged.fontSize = Number.isFinite(fsVal)
      ? Math.min(120, Math.max(16, Math.round(fsVal)))
      : DEFAULT_CONFIG.fontSize;

    merged.theme = saved.theme === 'light' ? 'light' : 'dark';
    merged.startTrigger = saved.startTrigger === 'keyup' ? 'keyup' : 'keydown';
    merged.showPreview =
      saved.showPreview === undefined ? DEFAULT_CONFIG.showPreview : Boolean(saved.showPreview);
    merged.hotkeys = sanitizeHotkeys(saved.hotkeys);

    const decLen = parseInt(saved.decimalLength, 10);
    merged.decimalLength = Number.isFinite(decLen)
      ? Math.min(200, Math.max(1, decLen))
      : DEFAULT_CONFIG.decimalLength;
    merged.decimalGrouping = ['1', '2', '3', 'free'].includes(saved.decimalGrouping)
      ? saved.decimalGrouping
      : DEFAULT_CONFIG.decimalGrouping;
    merged.decimalFreeBlockSize = [1, 2, 3].includes(Number(saved.decimalFreeBlockSize))
      ? Number(saved.decimalFreeBlockSize)
      : DEFAULT_CONFIG.decimalFreeBlockSize;
    merged.decimalCols = [1, 2, 3].includes(Number(saved.decimalCols))
      ? Number(saved.decimalCols)
      : ['1', '2', '3'].includes(merged.decimalGrouping)
        ? Number(merged.decimalGrouping)
        : merged.decimalFreeBlockSize;
    merged.decimalRows = [1, 2, 3].includes(Number(saved.decimalRows))
      ? Number(saved.decimalRows)
      : DEFAULT_CONFIG.decimalRows;
    merged.decimalFreeRows = [1, 2, 3].includes(Number(saved.decimalFreeRows))
      ? Number(saved.decimalFreeRows)
      : merged.decimalRows;
    merged.allowedDecimals = Array.isArray(saved.allowedDecimals)
      ? sanitizeAllowedDecimals(saved.allowedDecimals)
      : [...DEFAULT_CONFIG.allowedDecimals];
    merged.allowedDecimalGroupsBySize = {
      1: sanitizeDecimalGroupsForSize(saved.allowedDecimalGroupsBySize?.[1], 1),
      2: sanitizeDecimalGroupsForSize(saved.allowedDecimalGroupsBySize?.[2], 2),
      3: sanitizeDecimalGroupsForSize(saved.allowedDecimalGroupsBySize?.[3], 3)
    };
    merged.allowedDecimalGroupsByKey = {};
    if (isPlainJsonObj(saved.allowedDecimalGroupsByKey)) {
      Object.entries(saved.allowedDecimalGroupsByKey).forEach(([k, val]) => {
        const m = /^([1-3])x([2-3])$/.exec(k);
        if (m && Array.isArray(val)) {
          const cleaned = sanitizeDecimalGroupsForSize(val, Number(m[1]) * Number(m[2]));
          if (cleaned !== null) merged.allowedDecimalGroupsByKey[k] = cleaned;
        }
      });
    }
    merged.activeDecimalPanelId = sanitizeSafeId(saved.activeDecimalPanelId);

    // Hexadecimal
    const hexLen = parseInt(saved.hexLength, 10);
    merged.hexLength = Number.isFinite(hexLen)
      ? Math.min(200, Math.max(1, hexLen))
      : DEFAULT_CONFIG.hexLength;
    merged.hexCols = [1, 2, 3].includes(Number(saved.hexCols))
      ? Number(saved.hexCols)
      : DEFAULT_CONFIG.hexCols;
    merged.hexRows = [1, 2, 3].includes(Number(saved.hexRows))
      ? Number(saved.hexRows)
      : DEFAULT_CONFIG.hexRows;
    merged.hexGrouping = saved.hexGrouping === 'free' ? 'free' : 'grid';
    merged.hexFreeBlockSize = [1, 2, 3].includes(Number(saved.hexFreeBlockSize))
      ? Number(saved.hexFreeBlockSize)
      : merged.hexCols;
    merged.hexFreeRows = [1, 2, 3].includes(Number(saved.hexFreeRows))
      ? Number(saved.hexFreeRows)
      : merged.hexRows;
    merged.allowedHex = Array.isArray(saved.allowedHex)
      ? sanitizeAllowedHex(saved.allowedHex)
      : [...HEX_DIGITS];
    merged.allowedHexGroupsByKey = {};
    if (isPlainJsonObj(saved.allowedHexGroupsByKey)) {
      Object.entries(saved.allowedHexGroupsByKey).forEach(([k, val]) => {
        const m = /^([1-3])x([1-3])$/.exec(k);
        if (m && Array.isArray(val)) {
          const totalLen = Number(m[1]) * Number(m[2]);
          if (totalLen <= 3) {
            const cleaned = sanitizeHexGroupsForSize(val, totalLen);
            if (cleaned !== null) merged.allowedHexGroupsByKey[k] = cleaned;
          }
        }
      });
    }
    merged.activeHexPanelId = sanitizeSafeId(saved.activeHexPanelId);

    const rawBinLen = parseInt(saved.binaryLength, 10);
    if (Number.isFinite(rawBinLen)) {
      merged.binaryLength = Math.min(504, Math.max(1, rawBinLen));
    } else if (Number.isFinite(parseInt(saved.binaryChainCount, 10))) {
      const legacyBits = [2, 3, 4].includes(Number(saved.binaryBitLength)) ? Number(saved.binaryBitLength) : 3;
      merged.binaryLength = Math.min(504, Math.max(1, parseInt(saved.binaryChainCount, 10) * legacyBits));
    } else {
      merged.binaryLength = DEFAULT_CONFIG.binaryLength;
    }

    if ([2, 3, 4].includes(Number(saved.binaryCols))) {
      merged.binaryCols = Number(saved.binaryCols);
    } else if (['2', '3', '4'].includes(saved.binaryGrouping)) {
      merged.binaryCols = Number(saved.binaryGrouping);
    } else if ([2, 3, 4].includes(Number(saved.binaryBitLength))) {
      merged.binaryCols = Number(saved.binaryBitLength);
    } else {
      merged.binaryCols = DEFAULT_CONFIG.binaryCols;
    }

    if ([1, 2, 3].includes(Number(saved.binaryRows))) {
      merged.binaryRows = Number(saved.binaryRows);
    } else if (saved.binaryLayout === 'stack2') {
      merged.binaryRows = 2;
    } else if (saved.binaryLayout === 'stack3') {
      merged.binaryRows = 3;
    } else {
      merged.binaryRows = DEFAULT_CONFIG.binaryRows;
    }

    if (saved.binaryGrouping === 'free' || saved.binaryLayout === 'free') {
      merged.binaryGrouping = 'free';
    } else {
      merged.binaryGrouping = 'grid';
    }

    merged.binaryFreeBlockSize = [1, 2, 3, 4].includes(Number(saved.binaryFreeBlockSize))
      ? Number(saved.binaryFreeBlockSize)
      : [2, 3, 4].includes(Number(saved.binaryBitLength))
        ? Number(saved.binaryBitLength)
        : DEFAULT_CONFIG.binaryFreeBlockSize;
    merged.binaryFreeRows = [1, 2, 3].includes(Number(saved.binaryFreeRows))
      ? Number(saved.binaryFreeRows)
      : merged.binaryRows;

    merged.allowedBinariesByBits = {
      1: sanitizeBinaryListForBits(saved.allowedBinariesByBits?.[1], 1),
      2: sanitizeBinaryListForBits(saved.allowedBinariesByBits?.[2], 2),
      3: sanitizeBinaryListForBits(saved.allowedBinariesByBits?.[3], 3),
      4: sanitizeBinaryListForBits(saved.allowedBinariesByBits?.[4], 4)
    };
    merged.allowedBinaryGroupsByBits = {};
    if (isPlainJsonObj(saved.allowedBinaryGroupsByBits)) {
      Object.entries(saved.allowedBinaryGroupsByBits).forEach(([k, val]) => {
        if (!Array.isArray(val)) return;
        const m = /^([1-4])x([2-3])$/.exec(k);
        if (m) {
          merged.allowedBinaryGroupsByBits[k] = sanitizeBinaryListForBits(
            val,
            Number(m[1]) * Number(m[2])
          );
        } else if (/^[1-4]$/.test(k)) {
          merged.allowedBinaryGroupsByBits[k] = sanitizeBinaryListForBits(val, Number(k) * 2);
        }
      });
    }
    merged.activeBinaryPanelId = sanitizeSafeId(saved.activeBinaryPanelId);

    merged.savedGroupRanges = {};
    if (isPlainJsonObj(saved.savedGroupRanges)) {
      Object.entries(saved.savedGroupRanges).forEach(([k, val]) => {
        if (
          !/^((decimals|binaries|hex):[1-4]x[1-3]|cards:(cards52|ranks13|ranks169|suits4|suits16|suits64|suits256))$/.test(
            k
          ) ||
          !Array.isArray(val)
        ) {
          return;
        }
        const clean = [];
        const seen = new Set();
        val.forEach((item) => {
          if (typeof item !== 'string') return;
          const s = item.trim().slice(0, 48);
          if (!s || seen.has(s.toUpperCase())) return;
          seen.add(s.toUpperCase());
          clean.push(s);
        });
        if (clean.length > 0) merged.savedGroupRanges[k] = clean.slice(0, 6);
      });
    }
    merged.groupsShowNumbers = saved.groupsShowNumbers !== false;
    merged.groupsShowWords = saved.groupsShowWords !== false;

    const fallbackDecSlot =
      merged.duration === 1 ? '1' : merged.duration === 4 ? '4' : 'custom';
    merged.activeTimeSlotByDiscipline = {
      decimals: ['1', '4', 'custom'].includes(saved.activeTimeSlotByDiscipline?.decimals)
        ? saved.activeTimeSlotByDiscipline.decimals
        : fallbackDecSlot,
      binaries: ['1', '4', 'custom'].includes(saved.activeTimeSlotByDiscipline?.binaries)
        ? saved.activeTimeSlotByDiscipline.binaries
        : '1',
      hex: ['1', '4', 'custom'].includes(saved.activeTimeSlotByDiscipline?.hex)
        ? saved.activeTimeSlotByDiscipline.hex
        : '1',
      cards: ['1', '4', 'custom'].includes(saved.activeTimeSlotByDiscipline?.cards)
        ? saved.activeTimeSlotByDiscipline.cards
        : '1'
    };
    merged.activePresetIdByDiscipline = {
      decimals: sanitizeSafeId(saved.activePresetIdByDiscipline?.decimals),
      binaries: sanitizeSafeId(saved.activePresetIdByDiscipline?.binaries),
      hex: sanitizeSafeId(saved.activePresetIdByDiscipline?.hex),
      cards: sanitizeSafeId(saved.activePresetIdByDiscipline?.cards)
    };
    merged.timeProfiles = {
      decimals: {
        '1': isPlainJsonObj(saved.timeProfiles?.decimals?.['1'])
          ? expandDisciplineProfile(saved.timeProfiles.decimals['1'], 'decimals', 1)
          : null,
        '4': isPlainJsonObj(saved.timeProfiles?.decimals?.['4'])
          ? expandDisciplineProfile(saved.timeProfiles.decimals['4'], 'decimals', 4)
          : null,
        custom: isPlainJsonObj(saved.timeProfiles?.decimals?.custom)
          ? expandDisciplineProfile(saved.timeProfiles.decimals.custom, 'decimals', 1)
          : null
      },
      binaries: {
        '1': isPlainJsonObj(saved.timeProfiles?.binaries?.['1'])
          ? expandDisciplineProfile(saved.timeProfiles.binaries['1'], 'binaries', 1)
          : null,
        '4': isPlainJsonObj(saved.timeProfiles?.binaries?.['4'])
          ? expandDisciplineProfile(saved.timeProfiles.binaries['4'], 'binaries', 4)
          : null,
        custom: isPlainJsonObj(saved.timeProfiles?.binaries?.custom)
          ? expandDisciplineProfile(saved.timeProfiles.binaries.custom, 'binaries', 1)
          : null
      },
      hex: {
        '1': isPlainJsonObj(saved.timeProfiles?.hex?.['1'])
          ? expandDisciplineProfile(saved.timeProfiles.hex['1'], 'hex', 1)
          : null,
        '4': isPlainJsonObj(saved.timeProfiles?.hex?.['4'])
          ? expandDisciplineProfile(saved.timeProfiles.hex['4'], 'hex', 4)
          : null,
        custom: isPlainJsonObj(saved.timeProfiles?.hex?.custom)
          ? expandDisciplineProfile(saved.timeProfiles.hex.custom, 'hex', 1)
          : null
      },
      cards: {
        '1': isPlainJsonObj(saved.timeProfiles?.cards?.['1'])
          ? expandDisciplineProfile(saved.timeProfiles.cards['1'], 'cards', 1)
          : null,
        '4': isPlainJsonObj(saved.timeProfiles?.cards?.['4'])
          ? expandDisciplineProfile(saved.timeProfiles.cards['4'], 'cards', 4)
          : null,
        custom: isPlainJsonObj(saved.timeProfiles?.cards?.custom)
          ? expandDisciplineProfile(saved.timeProfiles.cards.custom, 'cards', 1)
          : null
      }
    };

    merged.snapToGrid = false;
    merged.gridSnapStep = 1;
    merged.zenAnchor = normalizeZenAnchor(saved.zenAnchor);
    merged.freeDraftSlotsByDiscipline = {
      decimals: sanitizeSlotsArray(saved.freeDraftSlotsByDiscipline?.decimals, 200),
      binaries: sanitizeSlotsArray(saved.freeDraftSlotsByDiscipline?.binaries, 504),
      hex: sanitizeSlotsArray(saved.freeDraftSlotsByDiscipline?.hex, 200),
      cards: sanitizeSlotsArray(saved.freeDraftSlotsByDiscipline?.cards, 208)
    };
    return merged;
  }

  function mergePanels(savedPanels) {
    if (!Array.isArray(savedPanels)) return [];
    const clean = [];
    const seenIds = new Set();
    const limit = Math.min(savedPanels.length, 100);
    for (let i = 0; i < limit; i++) {
      const sanitized = sanitizePanelObject(savedPanels[i], 'decimals');
      if (sanitized && !seenIds.has(sanitized.id)) {
        seenIds.add(sanitized.id);
        clean.push(sanitized);
      }
    }
    return clean;
  }

  function mergeInternalPresets(saved) {
    const normalizeList = (list, disc) => {
      if (!Array.isArray(list)) return [];
      const clean = [];
      const seenIds = new Set();
      const limit = Math.min(list.length, 100);
      for (let i = 0; i < limit; i++) {
        const p = list[i];
        if (!isPlainJsonObj(p)) continue;
        const targetDisc = ALL_DISCIPLINES.includes(p.discipline) ? p.discipline : disc;
        const id =
          sanitizeSafeId(p.id) ||
          `preset_${Date.now()}_${i}`;
        if (seenIds.has(id)) continue;
        seenIds.add(id);
        const name =
          typeof p.name === 'string' && p.name.trim()
            ? p.name.trim().slice(0, 40)
            : `Configuración ${clean.length + 1}`;
        const savedAt =
          typeof p.savedAt === 'string' && p.savedAt.length <= 40
            ? p.savedAt
            : new Date().toISOString();
        const profile = isPlainJsonObj(p.profile)
          ? expandDisciplineProfile(p.profile, targetDisc, p.profile.duration ?? 1)
          : buildCanonicalDefaultProfile(targetDisc, 1);
        const panel = sanitizePanelObject(p.panel, targetDisc);
        if (
          profile &&
          !profile.freeDraftSlots &&
          (profile.decimalGrouping === 'free' || profile.binaryGrouping === 'free' || profile.hexGrouping === 'free')
        ) {
          const fallbackSlots = resolveComparableFreeSlots(profile, targetDisc, panel);
          if (fallbackSlots) {
            profile.freeDraftSlots = fallbackSlots;
          }
        }
        clean.push({
          id,
          name,
          discipline: targetDisc,
          savedAt,
          profile,
          panel
        });
      }
      return clean;
    };
    return {
      decimals: normalizeList(saved?.decimals, 'decimals'),
      binaries: normalizeList(saved?.binaries, 'binaries'),
      hex: normalizeList(saved?.hex, 'hex'),
      cards: normalizeList(saved?.cards, 'cards')
    };
  }

  // --- GESTOR DE CONFIGURACIONES INTERNAS POR DISCIPLINA ---
  function showPresetsNote(msg) {
    if (!msg) {
      els.presetsFolderNote.classList.add('hidden');
      els.presetsFolderNote.textContent = '';
      return;
    }
    els.presetsFolderNote.textContent = msg;
    els.presetsFolderNote.classList.remove('hidden');
  }

  function exitPresetOverwriteMode() {
    if (!runtime.presetOverwriteMode) return;
    runtime.presetOverwriteMode = false;
    renderPresetsPopover();
  }

  function closePresetsPopover() {
    els.presetsPopover.classList.add('hidden');
    els.btnTogglePresets.classList.remove('active');
    runtime.presetOverwriteMode = false;
    runtime.renamingPresetId = null;
    hideEditorContextMenu();
    showPresetsNote('');
  }

  function buildCurrentPresetPayload(name) {
    const disc = config.discipline;
    const profile = extractDisciplineProfile(disc);
    delete profile.activePresetId;
    const activePanel = isFreeModeActive() ? getActivePanel(disc) : null;
    return {
      name,
      discipline: disc,
      savedAt: new Date().toISOString(),
      profile,
      panel: activePanel
        ? { id: activePanel.id, name: activePanel.name, slots: cloneSlots(activePanel.slots) }
        : null
    };
  }

  function exportSinglePresetFile(preset) {
    const disc = preset.discipline || config.discipline;
    const payload = {
      name: preset.name,
      discipline: disc,
      savedAt: preset.savedAt || new Date().toISOString(),
      profile:
        compactDisciplineProfile(preset.profile, disc, 1, { includePresetId: false }) || {}
    };
    if (preset.panel && Array.isArray(preset.panel.slots) && preset.panel.slots.length > 0) {
      payload.panel = {
        id: preset.panel.id,
        name: preset.panel.name,
        slots: cloneSlots(preset.panel.slots)
      };
    }
    const safeName = sanitizeFilename(preset.name) || 'configuracion';
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function applyLoadedPresetObject(rawData, presetId = null, shouldClose = true) {
    if (!isPlainJsonObj(rawData) || hasUnsafeJsonKeys(rawData)) return;
    const disc = config.discipline;

    // Guardar la ranura saliente antes de aplicar el ajuste cargado
    saveCurrentIntoActiveTimeSlot(disc);

    let rawProfile = rawData;
    if (isPlainJsonObj(rawData.profile)) {
      rawProfile = rawData.profile;
    } else if (isPlainJsonObj(rawData.config)) {
      rawProfile = rawData.config;
    }
    const profile = expandDisciplineProfile(rawProfile, disc, rawProfile?.duration ?? 1);
    if (!profile) return;

    const cleanPanel = sanitizePanelObject(rawData.panel, disc);
    if (cleanPanel) {
      if (
        !profile.freeDraftSlots &&
        (profile.decimalGrouping === 'free' || profile.binaryGrouping === 'free' || profile.hexGrouping === 'free') &&
        Array.isArray(cleanPanel.slots) &&
        cleanPanel.slots.length > 0
      ) {
        profile.freeDraftSlots = cloneSlots(cleanPanel.slots);
      }
      const exists = panels.some((p) => p.id === cleanPanel.id);
      if (!exists && panels.length < 100) {
        panels.push({
          ...cleanPanel,
          discipline: disc
        });
        persistPanels();
      }
    }

    abortTrainingToIdle();
    applyDisciplineProfile(profile, disc);

    if (!config.activePresetIdByDiscipline) {
      config.activePresetIdByDiscipline = { decimals: null, binaries: null, hex: null };
    }
    config.activePresetIdByDiscipline[disc] = presetId;

    const newSlot = config.duration === 1 ? '1' : config.duration === 4 ? '4' : 'custom';
    config.activeTimeSlotByDiscipline[disc] = newSlot;

    if (config.mode !== 'fast' && runtime.phase === 'HISTORY') {
      goToIdle();
    }
    if (runtime.phase === 'EDITOR' && !isFreeModeActive()) {
      goToIdle();
    }

    persistConfig();
    syncUI();
    if (shouldClose) {
      closePresetsPopover();
    } else {
      renderPresetsPopover();
    }
  }

  async function overwriteExistingPreset(presetId) {
    const disc = config.discipline;
    const list = internalPresets[disc] || [];
    const idx = list.findIndex((p) => p.id === presetId);
    if (idx < 0) return;

    const existingName = list[idx].name;
    const payload = buildCurrentPresetPayload(existingName);
    list[idx] = { id: presetId, ...payload };

    config.activePresetIdByDiscipline[disc] = presetId;
    runtime.presetOverwriteMode = false;
    await persistInternalPresets();
    await persistConfig();
    showPresetsNote('');
    renderPresetsPopover();
  }

  async function commitPresetRename(presetId, rawNewName) {
    const disc = config.discipline;
    const trimmed = rawNewName.trim();
    runtime.renamingPresetId = null;

    if (trimmed) {
      const list = internalPresets[disc] || [];
      const item = list.find((p) => p.id === presetId);
      if (item) {
        item.name = trimmed.slice(0, 40);
        await persistInternalPresets();
      }
    }

    renderPresetsPopover();
  }

  async function deletePresetById(presetId) {
    const disc = config.discipline;
    internalPresets[disc] = (internalPresets[disc] || []).filter((p) => p.id !== presetId);
    if ((internalPresets[disc] || []).length === 0) {
      runtime.presetOverwriteMode = false;
    }
    reconcileSlotPresets();
    await persistInternalPresets();
    await persistConfig();
    renderPresetsPopover();
  }

  function openPresetContextMenu(e, item, anchorPos = null) {
    e.preventDefault();
    e.stopPropagation();

    const posX = anchorPos ? anchorPos.x : e.clientX;
    const posY = anchorPos ? anchorPos.y : e.clientY;

    showEditorContextMenu(posX, posY, [
      {
        label: 'Renombrar',
        action: () => {
          runtime.presetOverwriteMode = false;
          runtime.renamingPresetId = item.id;
          renderPresetsPopover();
        }
      },
      {
        label: 'Sobrescribir con actual',
        action: () => {
          overwriteExistingPreset(item.id);
        }
      },
      { separator: true },
      {
        label: 'Exportar .json',
        action: () => {
          exportSinglePresetFile(item);
        }
      },
      {
        label: 'Eliminar',
        action: () => {
          deletePresetById(item.id);
        }
      }
    ]);
  }

  function renderPresetsPopover() {
    const disc = config.discipline;
    const discLabel = DISCIPLINE_LABELS[disc] || disc;
    const list = internalPresets[disc] || [];
    const activePresetId = syncActivePresetMatch(disc);

    const rawQuery = els.inputPresetName.value;
    const normQuery = normalizeSearchText(rawQuery);
    const tokens = normQuery ? normQuery.split(/\s+/).filter(Boolean) : [];
    const filteredList =
      tokens.length === 0
        ? list
        : list.filter((item) => {
            const normName = normalizeSearchText(item.name);
            return tokens.every((tk) => normName.includes(tk));
          });

    els.presetsPopTitle.textContent = `Configuraciones · ${discLabel}`;
    els.presetsPopSubtitle.textContent =
      tokens.length > 0 ? `(${filteredList.length} / ${list.length})` : `(${list.length})`;

    const isOverwrite = runtime.presetOverwriteMode && list.length > 0;
    if (els.presetsOverwriteBanner) {
      els.presetsOverwriteBanner.classList.add('hidden');
    }
    els.presetsList.classList.toggle('overwrite-mode', isOverwrite);
    els.btnSavePreset.textContent = 'Guardar';
    els.btnSavePreset.classList.toggle('overwrite-active', isOverwrite);

    els.presetsPopover.classList.toggle('is-empty', list.length === 0);
    els.presetsList.innerHTML = '';

    if (list.length === 0) {
      els.presetsList.innerHTML =
        '<div class="presets-empty-msg">No hay configuraciones guardadas todavía para esta disciplina.</div>';
      return;
    }

    if (filteredList.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'presets-empty-msg';
      emptyEl.textContent = `Sin coincidencias para "${rawQuery.trim()}". Pulsa Guardar para crearla.`;
      els.presetsList.appendChild(emptyEl);
      return;
    }

    filteredList.forEach((item) => {
      const isActive = item.id === activePresetId;
      const isRenaming = runtime.renamingPresetId === item.id;

      const row = document.createElement('div');
      row.className = `preset-list-item${isActive ? ' active' : ''}`;

      if (isRenaming) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'text-input preset-rename-input';
        input.value = item.name;
        input.maxLength = 40;

        let finished = false;
        const finishRename = (save) => {
          if (finished) return;
          finished = true;
          if (save) {
            commitPresetRename(item.id, input.value);
          } else {
            runtime.renamingPresetId = null;
            renderPresetsPopover();
          }
        };

        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            finishRename(true);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            finishRename(false);
          }
        });
        input.addEventListener('blur', () => finishRename(true));

        row.appendChild(input);
        els.presetsList.appendChild(row);
        requestAnimationFrame(() => {
          input.focus();
          input.select();
        });
        return;
      }

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'preset-load-btn';
      loadBtn.title = isOverwrite
        ? `Sobrescribir "${item.name}" con la configuración actual`
        : `${item.name} · Clic derecho para editar`;
      loadBtn.innerHTML =
        '<span class="preset-active-dot"></span><span class="preset-item-name"></span>';
      loadBtn.querySelector('.preset-item-name').textContent = item.name;

      loadBtn.addEventListener('click', () => {
        if (runtime.presetOverwriteMode) {
          overwriteExistingPreset(item.id);
        } else {
          applyLoadedPresetObject(item, item.id, true);
        }
      });

      loadBtn.addEventListener('contextmenu', (e) => openPresetContextMenu(e, item));

      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'preset-more-btn';
      moreBtn.title = 'Opciones de configuración';
      moreBtn.setAttribute('aria-label', `Opciones para ${item.name}`);
      moreBtn.textContent = '⋮';
      moreBtn.addEventListener('click', (e) => {
        const rect = moreBtn.getBoundingClientRect();
        openPresetContextMenu(e, item, { x: rect.right, y: rect.bottom + 4 });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'preset-del-btn';
      delBtn.title = 'Eliminar configuración';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePresetById(item.id);
      });

      row.append(loadBtn, moreBtn, delBtn);
      els.presetsList.appendChild(row);
    });
  }

  async function handleSavePresetClick() {
    const disc = config.discipline;
    let rawName = els.inputPresetName.value.trim();
    const list = internalPresets[disc] || [];

    // Si el campo está vacío:
    // - Sin ajustes guardados -> guarda directamente como "Configuración 1"
    // - Con ajustes guardados y primer clic -> entra en modo sobrescribir
    // - Con ajustes guardados y segundo clic en Guardar -> guarda nuevo como "Configuración X"
    if (!rawName) {
      if (list.length === 0) {
        rawName = getNextAutoName('Configuración', list);
      } else if (runtime.presetOverwriteMode) {
        rawName = getNextAutoName('Configuración', list);
      } else {
        runtime.renamingPresetId = null;
        runtime.presetOverwriteMode = true;
        showPresetsNote('');
        renderPresetsPopover();
        return;
      }
    }

    if (!Array.isArray(internalPresets[disc])) internalPresets[disc] = [];
    const existingIdx = internalPresets[disc].findIndex(
      (p) => p.name.toLowerCase() === rawName.toLowerCase()
    );
    const payload = buildCurrentPresetPayload(rawName);
    let savedId;

    if (existingIdx >= 0) {
      savedId = internalPresets[disc][existingIdx].id;
      internalPresets[disc][existingIdx] = { id: savedId, ...payload };
    } else {
      if (internalPresets[disc].length >= 100) {
        showPresetsNote('Límite de 100 configuraciones alcanzado.');
        return;
      }
      savedId = `preset_${Date.now()}`;
      internalPresets[disc].push({ id: savedId, ...payload });
    }

    config.activePresetIdByDiscipline[disc] = savedId;
    runtime.presetOverwriteMode = false;
    await persistInternalPresets();
    await persistConfig();
    els.inputPresetName.value = '';
    showPresetsNote('');
    renderPresetsPopover();
  }

  // --- UTILIDADES DE AGRUPACIONES DECIMALES Y HEXADECIMALES ---
  function getCurrentDecimalGroupSize() {
    if (config.decimalGrouping === 'free') {
      return Number(config.decimalFreeBlockSize) || 2;
    }
    return [1, 2, 3].includes(Number(config.decimalCols))
      ? Number(config.decimalCols)
      : Number(config.decimalGrouping) || 2;
  }

  function getCurrentDecimalRows() {
    if (config.decimalGrouping === 'free') {
      return [1, 2, 3].includes(Number(config.decimalFreeRows))
        ? Number(config.decimalFreeRows)
        : [1, 2, 3].includes(Number(config.decimalRows))
          ? Number(config.decimalRows)
          : 1;
    }
    return [1, 2, 3].includes(Number(config.decimalRows)) ? Number(config.decimalRows) : 1;
  }

  function getDecimalGroupPoolKey(cols = getCurrentDecimalGroupSize(), rows = getCurrentDecimalRows()) {
    return `${cols}x${rows}`;
  }

  function getCustomDecimalGroupPool(cols = getCurrentDecimalGroupSize(), rows = getCurrentDecimalRows()) {
    if (cols * rows > 3) return null;
    if (rows === 1) {
      const val = config.allowedDecimalGroupsBySize?.[cols];
      return Array.isArray(val) ? val : null;
    }
    const key = getDecimalGroupPoolKey(cols, rows);
    const val = config.allowedDecimalGroupsByKey?.[key];
    return Array.isArray(val) ? val : null;
  }

  function setCustomDecimalGroupPool(cols, rows, value) {
    if (cols * rows > 3) return;
    if (rows === 1) {
      config.allowedDecimalGroupsBySize[cols] = value;
      return;
    }
    if (!config.allowedDecimalGroupsByKey) config.allowedDecimalGroupsByKey = {};
    const key = getDecimalGroupPoolKey(cols, rows);
    if (value === null) {
      delete config.allowedDecimalGroupsByKey[key];
    } else {
      config.allowedDecimalGroupsByKey[key] = value;
    }
  }

  function updateDecimalGroupsButtonState() {
    if (!els.btnDecGroupsSettings) return;
    const isOpen = runtime.phase === 'GROUPS' && config.discipline === 'decimals';
    const hasCustomFilter = getCustomDecimalGroupPool() !== null;
    els.btnDecGroupsSettings.textContent = 'Ajustes';
    els.btnDecGroupsSettings.classList.toggle('active', isOpen);
    els.btnDecGroupsSettings.classList.toggle('has-custom-filter', hasCustomFilter);
    els.btnDecGroupsSettings.title = hasCustomFilter
      ? 'Filtro personalizado de agrupaciones activo'
      : 'Elegir agrupaciones específicas permitidas';
  }

  function positionDecGroupsPopoverMobile() {
    if (!els.decGroupsPopover || els.decGroupsPopover.classList.contains('hidden')) return;
    if (!isMobileViewport() || !els.configPanel || !els.decPoolContainer) {
      els.decGroupsPopover.style.maxHeight = '';
      return;
    }
    const poolSection = els.decPoolContainer.closest('.control-group');
    if (!poolSection) return;

    const panelRect = els.configPanel.getBoundingClientRect();
    const poolRectBefore = poolSection.getBoundingClientRect();
    const overflowBottom = poolRectBefore.bottom + 16 - panelRect.bottom;
    if (overflowBottom > 0) {
      els.configPanel.scrollTop += overflowBottom;
    } else if (poolRectBefore.top < panelRect.top + 220) {
      const shiftUp = Math.min(els.configPanel.scrollTop, panelRect.bottom - 16 - poolRectBefore.bottom);
      if (shiftUp > 0) {
        els.configPanel.scrollTop -= shiftUp;
      }
    }

    const popRect = els.decGroupsPopover.getBoundingClientRect();
    const poolRect = poolSection.getBoundingClientRect();
    const availableAbove = Math.floor(poolRect.top - popRect.top - 10);
    els.decGroupsPopover.style.maxHeight = `${Math.max(150, availableAbove)}px`;
  }

  function closeDecGroupsPopover() {
    els.decGroupsPopover.classList.add('hidden');
    els.decGroupsPopover.style.maxHeight = '';
    updateDecimalGroupsButtonState();
  }

  function syncAllowedDigitsFromCurrentGroups() {
    const cols = getCurrentDecimalGroupSize();
    const rows = getCurrentDecimalRows();
    const customPool = getCustomDecimalGroupPool(cols, rows);
    if (customPool === null) {
      config.allowedDecimals = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      return;
    }
    const presentDigits = new Set();
    customPool.forEach((grp) => {
      for (let i = 0; i < grp.length; i++) {
        presentDigits.add(Number(grp[i]));
      }
    });
    config.allowedDecimals = Array.from(presentDigits).sort((a, b) => a - b);
  }

  function renderDecGroupsPopover() {
    const cols = getCurrentDecimalGroupSize();
    const rows = getCurrentDecimalRows();
    const totalLen = cols * rows;
    if (totalLen > 3) {
      els.decGroupsTitle.textContent = `Agrupaciones (${rows}×${cols})`;
      els.decGroupsCount.textContent = '(>1.000)';
      els.inputDecGroupsSearch.disabled = true;
      els.btnDecGroupsAll.disabled = true;
      els.btnDecGroupsNone.disabled = true;
      els.decGroupsGrid.innerHTML =
        '<div class="groups-limit-note">Con ' +
        cols +
        '×' +
        rows +
        ' (' +
        totalLen +
        ' dígitos) hay más de 1.000 combinaciones. Usa los dígitos 0–9 del panel principal o reduce a ≤ 3 dígitos totales por bloque para elegir agrupaciones concretas.</div>';
      els.btnDecGroupsMore.classList.add('hidden');
      updateDecimalGroupsButtonState();
      return;
    }

    els.inputDecGroupsSearch.disabled = false;
    els.btnDecGroupsAll.disabled = false;
    els.btnDecGroupsNone.disabled = false;

    const allGroups = generateAllDecimalGroups(totalLen);
    const customPool = getCustomDecimalGroupPool(cols, rows);
    const digitSet = new Set(config.allowedDecimals);
    const activeSet =
      customPool === null
        ? digitSet.size === 10
          ? null
          : new Set(allGroups.filter((g) => g.split('').every((ch) => digitSet.has(Number(ch)))))
        : new Set(customPool);
    const activeCount = activeSet === null ? allGroups.length : activeSet.size;
    const query = els.inputDecGroupsSearch.value.trim();

    els.decGroupsTitle.textContent =
      rows > 1 ? `Agrupaciones (${rows}×${cols})` : totalLen === 1 ? 'Dígitos' : `Agrupaciones de ${totalLen}`;
    els.decGroupsCount.textContent = `(${activeCount}/${allGroups.length})`;

    const filtered = query ? allGroups.filter((g) => g.includes(query)) : allGroups;
    const visible = filtered.slice(0, runtime.decGroupsRenderLimit);

    els.decGroupsGrid.innerHTML = '';
    const frag = document.createDocumentFragment();

    visible.forEach((grp) => {
      const isActive = activeSet === null || activeSet.has(grp);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dec-group-chip ${isActive ? 'active' : ''}`;
      btn.dataset.group = grp;
      if (rows > 1) {
        splitCodeIntoRows(grp, cols).forEach((line) => {
          const lineEl = document.createElement('span');
          lineEl.className = 'bin-chip-line';
          lineEl.textContent = line;
          btn.appendChild(lineEl);
        });
      } else {
        btn.textContent = grp;
      }
      btn.addEventListener('click', (e) => {
        if (performance.now() < decGroupsDragSuppressClickUntil) return;
        abortTrainingToIdle();
        toggleDecimalGroupItem(grp, cols, rows, allGroups, e.shiftKey);
      });
      frag.appendChild(btn);
    });

    els.decGroupsGrid.appendChild(frag);
    els.btnDecGroupsMore.classList.toggle('hidden', filtered.length <= visible.length);
    updateDecimalGroupsButtonState();
  }

  function toggleDecimalGroupItem(grp, cols, rows, allGroups, useShift = false) {
    const totalLen = cols * rows;
    if (totalLen > 3) return;
    const key = getDecimalGroupPoolKey(cols, rows);
    const current = getCustomDecimalGroupPool(cols, rows);
    const digitSet = new Set(config.allowedDecimals);
    const initialList =
      current === null
        ? digitSet.size === 10
          ? allGroups
          : allGroups.filter((g) => g.split('').every((ch) => digitSet.has(Number(ch))))
        : current;
    const nextSet = new Set(initialList);
    const anchor = runtime.lastDecGroupAnchor;
    delete runtime.savedCustomGroupsByDigit;
    runtime.savedCustomGroupsByDigit = {};

    if (useShift && anchor && anchor.key === key) {
      const idxA = allGroups.indexOf(anchor.code);
      const idxB = allGroups.indexOf(grp);
      if (idxA !== -1 && idxB !== -1) {
        const start = Math.min(idxA, idxB);
        const end = Math.max(idxA, idxB);
        const targetActive = anchor.active;
        for (let i = start; i <= end; i++) {
          if (targetActive) nextSet.add(allGroups[i]);
          else nextSet.delete(allGroups[i]);
        }
        runtime.lastDecGroupAnchor = { key, size: totalLen, code: grp, active: targetActive };
      } else {
        const willAdd = !nextSet.has(grp);
        if (willAdd) nextSet.add(grp);
        else nextSet.delete(grp);
        runtime.lastDecGroupAnchor = { key, size: totalLen, code: grp, active: willAdd };
      }
    } else {
      const willAdd = !nextSet.has(grp);
      if (willAdd) nextSet.add(grp);
      else nextSet.delete(grp);
      runtime.lastDecGroupAnchor = { key, size: totalLen, code: grp, active: willAdd };
    }

    if (nextSet.size === allGroups.length) {
      setCustomDecimalGroupPool(cols, rows, null);
    } else {
      setCustomDecimalGroupPool(cols, rows, allGroups.filter((g) => nextSet.has(g)));
    }

    syncAllowedDigitsFromCurrentGroups();
    showWarning('');
    persistConfig();
    renderDecimalPool();
    renderDecGroupsPopover();
    renderIdlePreview();
  }

  // Utilidades Hexadecimales
  function getCurrentHexGroupSize() {
    if (config.hexGrouping === 'free') {
      return Number(config.hexFreeBlockSize) || 2;
    }
    return [1, 2, 3].includes(Number(config.hexCols)) ? Number(config.hexCols) : 2;
  }

  function getCurrentHexRows() {
    if (config.hexGrouping === 'free') {
      return [1, 2, 3].includes(Number(config.hexFreeRows))
        ? Number(config.hexFreeRows)
        : [1, 2, 3].includes(Number(config.hexRows))
          ? Number(config.hexRows)
          : 1;
    }
    return [1, 2, 3].includes(Number(config.hexRows)) ? Number(config.hexRows) : 1;
  }

  function getHexGroupPoolKey(cols = getCurrentHexGroupSize(), rows = getCurrentHexRows()) {
    return `${cols}x${rows}`;
  }

  function getCustomHexGroupPool(cols = getCurrentHexGroupSize(), rows = getCurrentHexRows()) {
    if (cols * rows > 3) return null;
    const key = getHexGroupPoolKey(cols, rows);
    const val = config.allowedHexGroupsByKey?.[key];
    return Array.isArray(val) ? val : null;
  }

  function updateHexGroupsButtonState() {
    if (!els.btnHexGroupsSettings) return;
    const isOpen = runtime.phase === 'GROUPS' && config.discipline === 'hex';
    const hasCustomFilter = getCustomHexGroupPool() !== null;
    els.btnHexGroupsSettings.textContent = 'Ajustes';
    els.btnHexGroupsSettings.classList.toggle('active', isOpen);
    els.btnHexGroupsSettings.classList.toggle('has-custom-filter', hasCustomFilter);
    els.btnHexGroupsSettings.title = hasCustomFilter
      ? 'Filtro personalizado de agrupaciones activo'
      : 'Elegir agrupaciones específicas permitidas';
  }

  function closeHexGroupsPopover() {
    if (!els.hexGroupsPopover) return;
    els.hexGroupsPopover.classList.add('hidden');
    els.hexGroupsPopover.style.maxHeight = '';
    updateHexGroupsButtonState();
  }

  function isHexDigitPartialInCustomMode(
    ch,
    cols = getCurrentHexGroupSize(),
    rows = getCurrentHexRows()
  ) {
    const totalLen = cols * rows;
    if (totalLen > 3) return false;
    const customPool = getCustomHexGroupPool(cols, rows);
    if (customPool === null) return false;
    if (!(config.allowedHex || []).includes(ch)) return false;
    const totalWith = Math.pow(16, totalLen) - Math.pow(15, totalLen);
    const presentCount = customPool.filter((g) => g.includes(ch)).length;
    return presentCount > 0 && presentCount < totalWith;
  }

  function syncAllowedHexFromGroups(
    cols = getCurrentHexGroupSize(),
    rows = getCurrentHexRows()
  ) {
    const customPool = getCustomHexGroupPool(cols, rows);
    if (customPool === null) {
      config.allowedHex = [...HEX_DIGITS];
      return;
    }
    const present = new Set();
    customPool.forEach((grp) => {
      for (let i = 0; i < grp.length; i++) {
        present.add(grp[i]);
      }
    });
    config.allowedHex = HEX_DIGITS.filter((c) => present.has(c));
  }

  function renderHexGroupsPopover() {
    if (!els.hexGroupsGrid || !els.hexGroupsPopover) return;
    const cols = getCurrentHexGroupSize();
    const rows = getCurrentHexRows();
    const totalLen = cols * rows;
    if (totalLen > 3) {
      if (els.hexGroupsTitle) els.hexGroupsTitle.textContent = `Agrupaciones (${rows}×${cols})`;
      if (els.hexGroupsCount) els.hexGroupsCount.textContent = '(>4.096)';
      if (els.inputHexGroupsSearch) els.inputHexGroupsSearch.disabled = true;
      if (els.btnHexGroupsAll) els.btnHexGroupsAll.disabled = true;
      if (els.btnHexGroupsNone) els.btnHexGroupsNone.disabled = true;
      els.hexGroupsGrid.innerHTML =
        '<div class="groups-limit-note">Con ' +
        cols +
        '×' +
        rows +
        ' (' +
        totalLen +
        ' dígitos hex) hay ' +
        Math.pow(16, totalLen).toLocaleString('es-ES') +
        ' combinaciones. Usa los dígitos 0–F o reduce a ≤ 3 dígitos totales por bloque para elegir agrupaciones concretas.</div>';
      if (els.btnHexGroupsMore) els.btnHexGroupsMore.classList.add('hidden');
      updateHexGroupsButtonState();
      return;
    }

    if (els.inputHexGroupsSearch) els.inputHexGroupsSearch.disabled = false;
    if (els.btnHexGroupsAll) els.btnHexGroupsAll.disabled = false;
    if (els.btnHexGroupsNone) els.btnHexGroupsNone.disabled = false;

    const allGroups = generateAllHexGroups(totalLen);
    const customPool = getCustomHexGroupPool(cols, rows);
    const hexSet = new Set(config.allowedHex || HEX_DIGITS);
    const activeSet =
      customPool === null
        ? hexSet.size === 16
          ? null
          : new Set(allGroups.filter((g) => g.split('').every((ch) => hexSet.has(ch))))
        : new Set(customPool);
    const activeCount = activeSet === null ? allGroups.length : activeSet.size;
    const query = (els.inputHexGroupsSearch?.value || '').trim().toUpperCase();

    if (els.hexGroupsTitle) {
      els.hexGroupsTitle.textContent =
        rows > 1 ? `Agrupaciones (${rows}×${cols} hex)` : totalLen === 1 ? 'Dígitos Hex' : `Agrupaciones Hex de ${totalLen}`;
    }
    if (els.hexGroupsCount) els.hexGroupsCount.textContent = `(${activeCount}/${allGroups.length})`;

    const filtered = query ? allGroups.filter((g) => g.includes(query)) : allGroups;
    const visible = filtered.slice(0, runtime.hexGroupsRenderLimit);

    els.hexGroupsGrid.innerHTML = '';
    const frag = document.createDocumentFragment();
    visible.forEach((grp) => {
      const isActive = activeSet === null || activeSet.has(grp);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dec-group-chip ${isActive ? 'active' : ''}`;
      btn.dataset.group = grp;
      if (rows > 1) {
        splitCodeIntoRows(grp, cols).forEach((line) => {
          const lineEl = document.createElement('span');
          lineEl.className = 'bin-chip-line';
          lineEl.textContent = line;
          btn.appendChild(lineEl);
        });
      } else {
        btn.textContent = grp;
      }
      btn.addEventListener('click', (e) => {
        if (performance.now() < hexGroupsDragSuppressClickUntil) return;
        abortTrainingToIdle();
        toggleHexGroupItem(grp, cols, rows, allGroups, e.shiftKey);
      });
      frag.appendChild(btn);
    });

    els.hexGroupsGrid.appendChild(frag);
    if (els.btnHexGroupsMore) {
      els.btnHexGroupsMore.classList.toggle('hidden', filtered.length <= visible.length);
    }
    updateHexGroupsButtonState();
  }

  function toggleHexGroupItem(grp, cols, rows, allGroups, useShift = false) {
    if (cols * rows > 3) return;
    const key = getHexGroupPoolKey(cols, rows);
    const current = getCustomHexGroupPool(cols, rows);
    const hexSet = new Set(config.allowedHex || HEX_DIGITS);
    const initialList =
      current === null
        ? hexSet.size === 16
          ? allGroups
          : allGroups.filter((g) => g.split('').every((ch) => hexSet.has(ch)))
        : current;
    const nextSet = new Set(initialList);

    if (useShift && runtime.lastHexGroupAnchor && runtime.lastHexGroupAnchor.key === key) {
      const anchor = runtime.lastHexGroupAnchor;
      const idxA = allGroups.indexOf(anchor.code);
      const idxB = allGroups.indexOf(grp);
      if (idxA !== -1 && idxB !== -1) {
        const start = Math.min(idxA, idxB);
        const end = Math.max(idxA, idxB);
        for (let i = start; i <= end; i++) {
          if (anchor.active) nextSet.add(allGroups[i]);
          else nextSet.delete(allGroups[i]);
        }
        runtime.lastHexGroupAnchor = { key, code: grp, active: anchor.active };
      } else {
        const willAdd = !nextSet.has(grp);
        if (willAdd) nextSet.add(grp);
        else nextSet.delete(grp);
        runtime.lastHexGroupAnchor = { key, code: grp, active: willAdd };
      }
    } else {
      const willAdd = !nextSet.has(grp);
      if (willAdd) nextSet.add(grp);
      else nextSet.delete(grp);
      runtime.lastHexGroupAnchor = { key, code: grp, active: willAdd };
    }

    if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
    if (nextSet.size === allGroups.length) {
      delete config.allowedHexGroupsByKey[key];
    } else {
      config.allowedHexGroupsByKey[key] = allGroups.filter((g) => nextSet.has(g));
    }

    syncAllowedHexFromGroups(cols, rows);
    showWarning('');
    persistConfig();
    renderHexPool();
    renderHexGroupsPopover();
    renderIdlePreview();
  }

  function getBinaryGroupPoolKey(cols = getCurrentBinaryGroupSize(), rows = getCurrentBinaryRows()) {
    return `${cols}x${rows}`;
  }

  function splitCodeIntoRows(code, cols) {
    const out = [];
    for (let i = 0; i < code.length; i += cols) {
      out.push(code.slice(i, i + cols));
    }
    return out;
  }

  function getCustomBinaryGroupPool(cols = getCurrentBinaryGroupSize(), rows = getCurrentBinaryRows()) {
    const key = getBinaryGroupPoolKey(cols, rows);
    const val = config.allowedBinaryGroupsByBits?.[key];
    return Array.isArray(val) ? val : null;
  }

  function updateBinaryGroupsButtonState() {
    if (!els.btnBinGroupsSettings) return;
    const isOpen = runtime.phase === 'GROUPS' && config.discipline === 'binaries';
    const hasCustomFilter = getCustomBinaryGroupPool() !== null;
    els.btnBinGroupsSettings.textContent = 'Ajustes';
    els.btnBinGroupsSettings.classList.toggle('active', isOpen);
    els.btnBinGroupsSettings.classList.toggle('has-custom-filter', hasCustomFilter);
    els.btnBinGroupsSettings.title = hasCustomFilter
      ? 'Filtro personalizado de agrupaciones activo'
      : 'Elegir agrupaciones específicas permitidas';
  }

  function getOrderedCardSuits() {
    const bits = window.CasilleroManager?.getCardSuitBits?.() || {
      S: '00',
      H: '01',
      D: '10',
      C: '11'
    };
    return [...CARD_SUITS].sort((a, b) => {
      const va = parseInt(bits[a.id] || '00', 2);
      const vb = parseInt(bits[b.id] || '00', 2);
      if (va !== vb) return va - vb;
      return CARD_SUITS.indexOf(a) - CARD_SUITS.indexOf(b);
    });
  }

  function getOrderedCards52() {
    const out = [];
    getOrderedCardSuits().forEach((s) => CARD_RANKS.forEach((r) => out.push(r + s.id)));
    return out;
  }

  function getOrderedCardSuitPairs() {
    const suits = getOrderedCardSuits();
    const out = [];
    suits.forEach((a) => suits.forEach((b) => out.push(a.id + b.id)));
    return out;
  }

  function getOrderedCardSuitTriples() {
    const suits = getOrderedCardSuits();
    const out = [];
    suits.forEach((a) => suits.forEach((b) => suits.forEach((c) => out.push(a.id + b.id + c.id))));
    return out;
  }

  function getOrderedCardSuitQuads() {
    const suits = getOrderedCardSuits();
    const out = [];
    suits.forEach((a) =>
      suits.forEach((b) => suits.forEach((c) => suits.forEach((d) => out.push(a.id + b.id + c.id + d.id))))
    );
    return out;
  }

  function getCardsGroupsContext() {
    const orderedSuits = getOrderedCardSuits();
    if (config.mode !== 'casillero' || config.cardStudyTarget === 'cards') {
      return {
        disc: 'cards',
        subKey: 'cards52',
        key: 'cards:cards52',
        cols: 13,
        rows: 4,
        totalLen: 1,
        supported: true,
        allGroups: getOrderedCards52(),
        configField: 'allowedCards',
        title: 'Cartas',
        gridKind: 'cards',
        switcher: null
      };
    }
    if (config.cardStudyTarget === 'ranks') {
      const unitSize = Number(config.cardRankUnitSize) === 2 ? 2 : 1;
      const isPair = unitSize === 2;
      return {
        disc: 'cards',
        subKey: isPair ? 'ranks169' : 'ranks13',
        key: isPair ? 'cards:ranks169' : 'cards:ranks13',
        cols: 13,
        rows: isPair ? 13 : 1,
        totalLen: unitSize,
        supported: true,
        allGroups: isPair ? ALL_CARD_RANK_PAIRS : CARD_RANKS,
        configField: isPair ? 'allowedCardRankPairs' : 'allowedCardRanks',
        title: 'Números',
        gridKind: isPair ? 'rankPairs' : 'ranks',
        switcher: {
          field: 'cardRankUnitSize',
          options: [
            { val: 1, label: '1 núm.' },
            { val: 2, label: 'Pares' }
          ]
        }
      };
    }
    const suitSize = [1, 2, 3, 4].includes(Number(config.cardSuitUnitSize))
      ? Number(config.cardSuitUnitSize)
      : 1;
    const suitMap = {
      1: {
        subKey: 'suits4',
        allGroups: orderedSuits.map((s) => s.id),
        configField: 'allowedCardSuits'
      },
      2: {
        subKey: 'suits16',
        allGroups: getOrderedCardSuitPairs(),
        configField: 'allowedCardSuitPairs'
      },
      3: {
        subKey: 'suits64',
        allGroups: getOrderedCardSuitTriples(),
        configField: 'allowedCardSuitTriples'
      },
      4: {
        subKey: 'suits256',
        allGroups: getOrderedCardSuitQuads(),
        configField: 'allowedCardSuitQuads'
      }
    };
    const meta = suitMap[suitSize];
    return {
      disc: 'cards',
      subKey: meta.subKey,
      key: `cards:${meta.subKey}`,
      cols: suitSize >= 3 ? 8 : 4,
      rows: Math.ceil(meta.allGroups.length / (suitSize >= 3 ? 8 : 4)),
      totalLen: suitSize,
      supported: true,
      allGroups: meta.allGroups,
      configField: meta.configField,
      title: 'Palos',
      gridKind: 'suits',
      switcher: {
        field: 'cardSuitUnitSize',
        options: [
          { val: 1, label: '1 palo' },
          { val: 2, label: 'Pares' },
          { val: 3, label: 'Tríos' },
          { val: 4, label: 'Cuartetos' }
        ]
      }
    };
  }

  function updateCardsGroupsButtonState() {
    if (!els.btnCardsGroupsSettings) return;
    const isOpen = runtime.phase === 'GROUPS' && config.discipline === 'cards';
    const ctx = getCardsGroupsContext();
    const arr = config[ctx.configField];
    const hasCustomFilter = Array.isArray(arr) && arr.length < ctx.allGroups.length;
    els.btnCardsGroupsSettings.textContent = 'Ajustes';
    els.btnCardsGroupsSettings.classList.toggle('active', isOpen);
    els.btnCardsGroupsSettings.classList.toggle('has-custom-filter', hasCustomFilter);
    els.btnCardsGroupsSettings.title = hasCustomFilter
      ? 'Filtro personalizado activo'
      : 'Elegir elementos específicos permitidos';
  }

  function updateAllGroupsSettingsButtons() {
    updateDecimalGroupsButtonState();
    updateBinaryGroupsButtonState();
    updateHexGroupsButtonState();
    updateCardsGroupsButtonState();
  }

  // --- PANEL DERECHO UNIFICADO DE AGRUPACIONES PERMITIDAS ---
  function getGroupsViewContext() {
    const disc = config.discipline;
    if (disc === 'cards') {
      return getCardsGroupsContext();
    }
    const cols = getCurrentDisciplineCols(disc);
    const rows = getCurrentDisciplineRows(disc);
    const totalLen = cols * rows;
    const key = `${disc}:${cols}x${rows}`;
    if (disc === 'binaries') {
      return {
        disc,
        cols,
        rows,
        totalLen,
        key,
        supported: true,
        allGroups: generateAllBinaryStrings(totalLen)
      };
    }

    if (disc === 'decimals') {
      return {
        disc,
        cols,
        rows,
        totalLen,
        key,
        supported: totalLen <= 3,
        allGroups: totalLen <= 3 ? generateAllDecimalGroups(totalLen) : []
      };
    }
    return {
      disc,
      cols,
      rows,
      totalLen,
      key,
      supported: totalLen <= 3,
      allGroups: totalLen <= 3 ? generateAllHexGroups(totalLen) : []
    };
  }

  function getAssociatedCodesForGroup(disc, cols, code) {
    if (disc !== 'binaries') {
      return { display: code, hexCode: code, numCode: '' };
    }
    const chunks = splitCodeIntoRows(code, cols);
    const hexCode = chunks
      .map((c) => parseInt(c, 2).toString(cols === 4 ? 16 : 10).toUpperCase())
      .join('');
    const mappedParts = chunks.map(
      (c) => window.CasilleroManager?.getBinaryPrimaryNumber?.(c, cols) || ''
    );
    const hasAllMapped = mappedParts.every((p) => p.length > 0);
    const numCode = hasAllMapped
      ? mappedParts.every((p) => p.length === 1)
        ? mappedParts.join('')
        : mappedParts.join('/')
      : '';
    return {
      display: numCode || hexCode,
      hexCode,
      numCode
    };
  }

  function parseRangeEndpointValue(disc, cols, str) {
    const clean = String(str || '').trim().toUpperCase();
    if (!clean) return null;
    if (disc === 'hex' || (disc === 'binaries' && cols === 4)) {
      if (!/^[0-9A-F]+$/.test(clean)) return null;
      return parseInt(clean, 16);
    }

    if (disc === 'decimals') {
      if (!/^\d+$/.test(clean)) return null;
      return parseInt(clean, 10);
    }
    if (!/^\d+$/.test(clean)) return null;
    const radix = 1 << cols;
    let acc = 0;
    for (let i = 0; i < clean.length; i++) {
      const d = Number(clean[i]);
      if (d >= radix) return null;
      acc = acc * radix + d;
    }
    return acc;
  }

  function getCardSuitBitsValue(code, suitBitsMap) {
    const bitsStr = String(code || '')
      .split('')
      .map((sid) => suitBitsMap[sid] || '')
      .join('');
    if (!bitsStr || !/^[01]+$/.test(bitsStr)) return null;
    return parseInt(bitsStr, 2);
  }

  function resolveCardGroupRangeIndex(ctx, endpointRaw, allGroups, suitBitsMap) {
    const ep = String(endpointRaw || '').trim();
    if (!ep) return -1;
    const isSuits = String(ctx.subKey || '').startsWith('suits');
    const cleanBits = ep.replace(/[\s/·|]+/g, '');

    // 1. Binario (solo palos): ej. 00000010 o 0000/0010
    if (isSuits && /^[01]+$/.test(cleanBits)) {
      const targetVal = parseInt(cleanBits, 2);
      const idx = allGroups.findIndex((g) => getCardSuitBitsValue(g, suitBitsMap) === targetVal);
      if (idx !== -1) return idx;
    }

    // 2. Código exacto (ej. HHSC, AS, A|2, A2)
    const compactUp = ep.replace(/[\s/·|]+/g, '').toUpperCase();
    const byCode = allGroups.findIndex(
      (g) => g.replace('|', '').toUpperCase() === compactUp
    );
    if (byCode !== -1) return byCode;

    // 3. Palabra exacta del casillero (o coincidencia única por prefijo)
    const normEp = normalizeSearchText(ep);
    if (normEp) {
      const exactIdx = allGroups.findIndex((g) => {
        const w = normalizeSearchText(
          window.CasilleroManager?.getWordForDrill?.('cards', g, ctx.subKey) || ''
        );
        return w && w === normEp;
      });
      if (exactIdx !== -1) return exactIdx;

      const prefIdx = allGroups.findIndex((g) => {
        const w = normalizeSearchText(
          window.CasilleroManager?.getWordForDrill?.('cards', g, ctx.subKey) || ''
        );
        return w && w.startsWith(normEp);
      });
      if (prefIdx !== -1) return prefIdx;
    }

    return -1;
  }

  function matchesCardGroupSearch(ctx, code, rawQuery) {
    const query = String(rawQuery || '').trim();
    if (!query) return true;
    const suitBitsMap = window.CasilleroManager?.getCardSuitBits?.() || {
      S: '00',
      H: '01',
      D: '10',
      C: '11'
    };
    const isSuits = String(ctx.subKey || '').startsWith('suits');
    const allGroups =
      Array.isArray(ctx.allGroups) && ctx.allGroups.length > 0
        ? ctx.allGroups
        : isSuits
          ? ctx.subKey === 'suits4'
            ? getOrderedCardSuits().map((s) => s.id)
            : ctx.subKey === 'suits16'
              ? getOrderedCardSuitPairs()
              : ctx.subKey === 'suits64'
                ? getOrderedCardSuitTriples()
                : getOrderedCardSuitQuads()
          : ctx.subKey === 'ranks13'
            ? CARD_RANKS
            : ctx.subKey === 'ranks169'
              ? ALL_CARD_RANK_PAIRS
              : getOrderedCards52();
    const word = normalizeSearchText(
      window.CasilleroManager?.getWordForDrill?.('cards', code, ctx.subKey) || ''
    );
    const pao =
      ctx.subKey === 'cards52' ? window.CasilleroManager?.getCardPao?.(code) : null;
    const paoStr = pao ? normalizeSearchText(`${pao.p} ${pao.a} ${pao.o}`) : '';

    const parts = query
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return true;

    let searchable = '';
    if (ctx.subKey === 'cards52') {
      const rank = code.slice(0, -1);
      const suitId = code.slice(-1);
      const suitObj = CARD_SUITS.find((s) => s.id === suitId);
      const suitAliases = suitObj ? suitObj.aliases.join(' ') : suitId;
      searchable = `${rank} ${rank}${suitObj?.symbol || ''} ${rank} ${suitObj?.symbol || ''} ${code} ${suitAliases} ${word} ${paoStr}`;
    } else if (ctx.subKey === 'ranks13' || ctx.subKey === 'ranks169') {
      const compact = code.replace('|', '');
      const spaced = code.replace('|', '·');
      searchable = `${code} ${compact} ${spaced} ${word}`;
    } else {
      const symbols = code
        .split('')
        .map((sid) => CARD_SUITS.find((s) => s.id === sid)?.symbol || sid)
        .join('');
      const suitWords = code
        .split('')
        .map((sid) => CARD_SUITS.find((s) => s.id === sid)?.name || '')
        .join(' ');
      const bitsStr = code
        .split('')
        .map((sid) => suitBitsMap[sid] || '')
        .join('');
      const bitsSlash =
        bitsStr.length >= 6
          ? `${bitsStr.slice(0, bitsStr.length / 2)}/${bitsStr.slice(bitsStr.length / 2)}`
          : '';
      searchable = `${code} ${bitsStr} ${bitsSlash} ${symbols} ${suitWords} ${word}`;
    }
    const normSearch = normalizeSearchText(searchable);
    const codeOrderIdx = allGroups.indexOf(code);

    return parts.some((part) => {
      // Rango de valores de carta (ej. A-K, 2-9, J-Q)
      const rankRangeMatch = /^([AaJjQqKk]|10|[2-9])\s*(?:-|\.\.)\s*([AaJjQqKk]|10|[2-9])$/.exec(part);
      if (rankRangeMatch && (ctx.subKey === 'cards52' || ctx.subKey === 'ranks13')) {
        const aIdx = CARD_RANKS.indexOf(rankRangeMatch[1].toUpperCase());
        const bIdx = CARD_RANKS.indexOf(rankRangeMatch[2].toUpperCase());
        const targetRank = ctx.subKey === 'cards52' ? code.slice(0, -1) : code;
        const cIdx = CARD_RANKS.indexOf(targetRank);
        if (aIdx !== -1 && bIdx !== -1 && cIdx !== -1) {
          const lo = Math.min(aIdx, bIdx);
          const hi = Math.max(aIdx, bIdx);
          if (cIdx >= lo && cIdx <= hi) return true;
        }
      }

      // Rango general por binario, código o palabra del casillero (ej. 00000010-00001111, 0000/0010-0000/1111, roca-ruga)
      const genRangeMatch = /^(.+?)\s*(?:-|\.\.)\s*(.+)$/.exec(part);
      if (genRangeMatch) {
        const leftRaw = genRangeMatch[1].trim();
        const rightRaw = genRangeMatch[2].trim();
        if (isSuits) {
          const leftBits = leftRaw.replace(/[\s/·|]+/g, '');
          const rightBits = rightRaw.replace(/[\s/·|]+/g, '');
          if (/^[01]+$/.test(leftBits) && /^[01]+$/.test(rightBits)) {
            const val = getCardSuitBitsValue(code, suitBitsMap);
            if (val !== null) {
              const lo = Math.min(parseInt(leftBits, 2), parseInt(rightBits, 2));
              const hi = Math.max(parseInt(leftBits, 2), parseInt(rightBits, 2));
              return val >= lo && val <= hi;
            }
          }
        }
        const aPos = resolveCardGroupRangeIndex(ctx, leftRaw, allGroups, suitBitsMap);
        const bPos = resolveCardGroupRangeIndex(ctx, rightRaw, allGroups, suitBitsMap);
        if (aPos !== -1 && bPos !== -1 && codeOrderIdx !== -1) {
          const lo = Math.min(aPos, bPos);
          const hi = Math.max(aPos, bPos);
          return codeOrderIdx >= lo && codeOrderIdx <= hi;
        }
      }

      const normPart = normalizeSearchText(part);
      if (!normPart) return false;
      const tokens = normPart.split(/\s+/).filter(Boolean);
      return tokens.every((tk) => normSearch.includes(tk));
    });
  }

  function matchesGroupViewSearch(ctx, code, rawQuery) {
    if (ctx.disc === 'cards') {
      return matchesCardGroupSearch(ctx, code, rawQuery);
    }
    const query = String(rawQuery || '').trim();
    if (!query) return true;

    const assoc = getAssociatedCodesForGroup(ctx.disc, ctx.cols, code);
    const word = normalizeSearchText(
      window.CasilleroManager?.getWordForDrill?.(ctx.disc, code, ctx.cols, ctx.rows) || ''
    );
    const hexVal = parseRangeEndpointValue(ctx.disc, ctx.cols, assoc.hexCode);
    const numVal = assoc.numCode
      ? parseRangeEndpointValue(ctx.disc, ctx.cols, assoc.numCode)
      : null;

    const parts = query
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return true;

    return parts.some((part) => {
      const rangeMatch = /^([0-9a-fA-F]+)\s*(?:-|\.\.)\s*([0-9a-fA-F]+)$/.exec(part);
      if (rangeMatch) {
        const aHex = parseRangeEndpointValue(ctx.disc, ctx.cols, rangeMatch[1]);
        const bHex = parseRangeEndpointValue(ctx.disc, ctx.cols, rangeMatch[2]);
        if (aHex !== null && bHex !== null && hexVal !== null) {
          const lo = Math.min(aHex, bHex);
          const hi = Math.max(aHex, bHex);
          if (hexVal >= lo && hexVal <= hi) return true;
        }
        if (
          numVal !== null &&
          /^\d+$/.test(rangeMatch[1]) &&
          /^\d+$/.test(rangeMatch[2])
        ) {
          const aNum = parseInt(rangeMatch[1], 10);
          const bNum = parseInt(rangeMatch[2], 10);
          const lo = Math.min(aNum, bNum);
          const hi = Math.max(aNum, bNum);
          if (numVal >= lo && numVal <= hi) return true;
        }
        return false;
      }

      const qUp = part.toUpperCase();
      const qLo = normalizeSearchText(part);
      return (
        code.includes(qUp) ||
        assoc.hexCode.includes(qUp) ||
        (assoc.numCode && assoc.numCode.toUpperCase().includes(qUp)) ||
        (word && word.includes(qLo))
      );
    });
  }

  function getCasilleroStatsSearchContext(discipline, format) {
    if (discipline === 'cards') {
      return { disc: 'cards', subKey: format, cols: 13, rows: 1 };
    }
    if (!['decimals', 'binaries', 'hex'].includes(discipline)) return null;
    const match = /^(\d+)x(\d+)$/.exec(String(format || ''));
    if (!match) return null;
    return { disc: discipline, cols: Number(match[1]), rows: Number(match[2]) };
  }

  function matchesCasilleroStatsSearch(discipline, format, code, query) {
    const searchQuery = String(query || '').trim();
    if (!searchQuery) return true;
    const ctx = getCasilleroStatsSearchContext(discipline, format);
    if (!ctx) {
      const word = window.CasilleroManager?.getWordForDrill?.(discipline, code) || '';
      const searchable = normalizeSearchText(`${code} ${word}`);
      return normalizeSearchText(searchQuery)
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .some((part) => searchable.includes(part));
    }
    return matchesGroupViewSearch(ctx, code, query);
  }

  function isCasilleroStatsCodeActive(discipline, format, code) {
    if (discipline === 'cards') {
      const cardFields = {
        cards52: 'allowedCards',
        ranks13: 'allowedCardRanks',
        ranks169: 'allowedCardRankPairs',
        suits4: 'allowedCardSuits',
        suits16: 'allowedCardSuitPairs',
        suits64: 'allowedCardSuitTriples',
        suits256: 'allowedCardSuitQuads'
      };
      const field = cardFields[format];
      if (!field) return true;
      const allowed = config[field];
      return !Array.isArray(allowed) || allowed.includes(code);
    }

    const ctx = getCasilleroStatsSearchContext(discipline, format);
    if (!ctx) return true;
    if (discipline === 'binaries') {
      const custom = getCustomBinaryGroupPool(ctx.cols, ctx.rows);
      if (custom !== null) return custom.includes(code);
      const allowed = new Set(config.allowedBinariesByBits?.[ctx.cols] || generateAllBinaryStrings(ctx.cols));
      return splitCodeIntoRows(code, ctx.cols).every((part) => allowed.has(part));
    }
    if (discipline === 'decimals') {
      const custom = getCustomDecimalGroupPool(ctx.cols, ctx.rows);
      if (custom !== null) return custom.includes(code);
      const allowed = new Set(config.allowedDecimals || []);
      return [...String(code)].every((digit) => allowed.has(Number(digit)));
    }
    const custom = getCustomHexGroupPool(ctx.cols, ctx.rows);
    if (custom !== null) return custom.includes(code);
    const allowed = new Set(config.allowedHex || HEX_DIGITS);
    return [...String(code).toUpperCase()].every((digit) => allowed.has(digit));
  }

  function computeDivisibleGroupsGridCols(discOrCtx, cols) {
    const ctx = typeof discOrCtx === 'object' && discOrCtx ? discOrCtx : { disc: discOrCtx, cols };
    const availW = Math.max(240, (els.groupsViewGridWrap?.clientWidth || 720) - 36);
    const mobile = isMobileViewport() || availW < 420;
    if (ctx.disc === 'cards') {
      if (ctx.gridKind === 'suits') {
        if (ctx.totalLen >= 3 && !mobile && availW >= 540) return 8;
        return 4;
      }
      return !mobile && availW >= 640 ? 13 : 5;
    }
    if (ctx.disc === 'decimals') {
      return !mobile && availW >= 620 ? 10 : 5;
    }
    const minCardW = ctx.cols === 4 ? 76 : 68;
    if (!mobile && availW >= minCardW * 8 + 7 * 7) return 8;
    return 4;
  }

  function getActiveGroupSetForContext(ctx) {
    if (!ctx.supported) return new Set();
    if (ctx.disc === 'cards') {
      const saved = config[ctx.configField];
      if (!Array.isArray(saved)) return new Set(ctx.allGroups);
      return new Set(saved);
    }
    if (ctx.disc === 'binaries') {
      const custom = getCustomBinaryGroupPool(ctx.cols, ctx.rows);
      if (custom !== null) return new Set(custom);
      const baseSet = new Set(config.allowedBinariesByBits?.[ctx.cols] || []);
      if (baseSet.size === 1 << ctx.cols) return new Set(ctx.allGroups);
      return new Set(
        ctx.allGroups.filter((g) => splitCodeIntoRows(g, ctx.cols).every((c) => baseSet.has(c)))
      );
    }
    if (ctx.disc === 'decimals') {
      const custom = getCustomDecimalGroupPool(ctx.cols, ctx.rows);
      if (custom !== null) return new Set(custom);
      const digitSet = new Set(config.allowedDecimals);
      if (digitSet.size === 10) return new Set(ctx.allGroups);
      return new Set(
        ctx.allGroups.filter((g) => g.split('').every((ch) => digitSet.has(Number(ch))))
      );
    }
    const custom = getCustomHexGroupPool(ctx.cols, ctx.rows);
    if (custom !== null) return new Set(custom);
    const hexSet = new Set(config.allowedHex || HEX_DIGITS);
    if (hexSet.size === 16) return new Set(ctx.allGroups);
    return new Set(ctx.allGroups.filter((g) => g.split('').every((ch) => hexSet.has(ch))));
  }

  function applyActiveGroupSetForContext(ctx, nextSet) {
    if (!ctx.supported) return;
    const isAll = nextSet.size === ctx.allGroups.length;
    const ordered = isAll ? null : ctx.allGroups.filter((g) => nextSet.has(g));

    if (ctx.disc === 'cards') {
      config[ctx.configField] = ordered;
      renderCardsSidebarPool();
    } else if (ctx.disc === 'binaries') {
      const key = getBinaryGroupPoolKey(ctx.cols, ctx.rows);
      if (!config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits = {};
      config.allowedBinaryGroupsByBits[key] = ordered;
      syncAllowedBinaryChainsFromGroups(ctx.cols, ctx.rows);
      renderBinaryPool();
    } else if (ctx.disc === 'decimals') {
      setCustomDecimalGroupPool(ctx.cols, ctx.rows, ordered);
      syncAllowedDigitsFromCurrentGroups();
      renderDecimalPool();
    } else {
      const key = getHexGroupPoolKey(ctx.cols, ctx.rows);
      if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
      if (ordered === null) delete config.allowedHexGroupsByKey[key];
      else config.allowedHexGroupsByKey[key] = ordered;
      syncAllowedHexFromGroups(ctx.cols, ctx.rows);
      renderHexPool();
    }

    if (nextSet.size > 0) showWarning('');
    persistConfig();
    updateAllGroupsSettingsButtons();
    renderIdlePreview();
  }

  function renderGroupsSavedRanges(ctx) {
    if (!els.groupsSavedRangesList || !els.btnSaveGroupRange) return;
    const MAX_SAVED_CONFIGS = 6;
    const list = Array.isArray(config.savedGroupRanges?.[ctx.key])
      ? config.savedGroupRanges[ctx.key]
      : [];
    const curQ = runtime.groupsViewSearch.trim();
    const curUpper = curQ.toUpperCase();
    const alreadySaved = list.some((s) => s.toUpperCase() === curUpper);
    const limitReached = list.length >= MAX_SAVED_CONFIGS;

    els.btnSaveGroupRange.disabled = !ctx.supported || !curQ || alreadySaved || limitReached;
    els.btnSaveGroupRange.title = limitReached
      ? `Máximo ${MAX_SAVED_CONFIGS} configuraciones guardadas (elimina una con ×)`
      : alreadySaved
        ? 'Esta configuración ya está guardada'
        : `Guardar la configuración actual (máx. ${MAX_SAVED_CONFIGS})`;

    els.groupsSavedRangesList.innerHTML = '';
    if (list.length === 0) {
      const hint = document.createElement('span');
      hint.className = 'groups-saved-empty';
      hint.textContent =
        ctx.disc === 'cards'
          ? ctx.gridKind === 'suits'
            ? 'Escribe un rango o filtro (ej. 0000-0011, roca-ruga) y pulsa «+ Guardar configuración»'
            : ctx.gridKind === 'ranks' || ctx.gridKind === 'rankPairs'
              ? 'Escribe un filtro (ej. J-K, roca) y pulsa «+ Guardar configuración»'
              : 'Escribe un filtro (ej. J-K, picas, roca) y pulsa «+ Guardar configuración»'
          : 'Escribe un rango (ej. 20-2F) y pulsa «+ Guardar configuración»';
      els.groupsSavedRangesList.appendChild(hint);
      return;
    }

    const frag = document.createDocumentFragment();
    list.forEach((rangeStr) => {
      const chip = document.createElement('span');
      chip.className = `groups-range-chip${rangeStr.toUpperCase() === curUpper ? ' active' : ''}`;

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'groups-range-chip-apply';
      applyBtn.textContent = rangeStr;
      applyBtn.title = `Aplicar configuración ${rangeStr}`;
      applyBtn.addEventListener('click', () => {
        const nextVal = rangeStr.toUpperCase() === curUpper ? '' : rangeStr;
        runtime.groupsViewSearch = nextVal;
        runtime.groupsViewRenderLimit = 256;
        if (els.inputGroupsSearch) els.inputGroupsSearch.value = nextVal;
        renderGroupsView();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'groups-range-chip-del';
      delBtn.textContent = '×';
      delBtn.title = `Eliminar configuración ${rangeStr}`;
      delBtn.setAttribute('aria-label', `Eliminar configuración ${rangeStr}`);
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!config.savedGroupRanges) config.savedGroupRanges = {};
        const nextList = (config.savedGroupRanges[ctx.key] || []).filter(
          (s) => s.toUpperCase() !== rangeStr.toUpperCase()
        );
        if (nextList.length > 0) config.savedGroupRanges[ctx.key] = nextList;
        else delete config.savedGroupRanges[ctx.key];
        persistConfig();
        renderGroupsSavedRanges(ctx);
      });

      chip.append(applyBtn, delBtn);
      frag.appendChild(chip);
    });
    els.groupsSavedRangesList.appendChild(frag);
  }

  let groupsViewDragSuppressClickUntil = 0;

  function renderGroupsSizeSwitcher(ctx) {
    if (!els.groupsSizeSwitcher) return;
    if (ctx.disc !== 'cards' || !ctx.switcher) {
      els.groupsSizeSwitcher.classList.add('hidden');
      els.groupsSizeSwitcher.innerHTML = '';
      return;
    }
    els.groupsSizeSwitcher.classList.remove('hidden');
    els.groupsSizeSwitcher.innerHTML = '';
    const field = ctx.switcher.field;
    const currentVal = Number(config[field]);
    ctx.switcher.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `groups-size-opt${currentVal === opt.val ? ' active' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        if (Number(config[field]) === opt.val) return;
        abortTrainingToIdle();
        config[field] = opt.val;
        runtime.groupsViewRenderLimit = 256;
        runtime.groupsViewAnchor = null;
        persistConfig();
        renderCardsSidebarPool();
        renderGroupsView();
      });
      els.groupsSizeSwitcher.appendChild(btn);
    });
  }

  function renderGroupsView() {
    if (!els.groupsViewGrid || !els.views.GROUPS) return;
    const ctx = getGroupsViewContext();
    const sysLabel = DISCPLINE_LABEL_SHORT(ctx.disc);

    if (ctx.disc === 'cards') {
      const subTitle = ctx.title === 'Cartas' ? 'Baraja' : ctx.title;
      if (els.groupsViewTitle) {
        els.groupsViewTitle.textContent = `Cartas · ${subTitle}`;
      }
    } else if (els.groupsViewTitle) {
      els.groupsViewTitle.textContent = `Agrupaciones · ${sysLabel} ${ctx.cols}×${ctx.rows}`;
    }
    if (els.inputGroupsSearch) {
      els.inputGroupsSearch.placeholder =
        ctx.disc === 'cards'
          ? ctx.gridKind === 'suits'
            ? 'Ej: 0000, roca...'
            : ctx.gridKind === 'ranks' || ctx.gridKind === 'rankPairs'
              ? 'Ej: J-K, 2-5, roca...'
              : 'Ej: J-K, picas, roca...'
          : 'Ej: 20-2F, roca...';
    }
    renderGroupsSizeSwitcher(ctx);
    if (els.groupsNumbersToggleWrap) {
      els.groupsNumbersToggleWrap.classList.toggle('hidden', ctx.disc !== 'binaries');
    }
    if (els.chkGroupsShowNumbers) {
      els.chkGroupsShowNumbers.checked = config.groupsShowNumbers !== false;
    }
    if (els.chkGroupsShowWords) {
      els.chkGroupsShowWords.checked = config.groupsShowWords !== false;
    }
    if (els.btnClearGroupsSearch) {
      els.btnClearGroupsSearch.classList.toggle('hidden', !runtime.groupsViewSearch);
    }
    els.groupsFilterBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.groupsFilter === runtime.groupsViewFilter);
    });

    renderGroupsSavedRanges(ctx);

    if (!ctx.supported) {
      const totalComb = Math.pow(ctx.disc === 'hex' ? 16 : 10, ctx.totalLen).toLocaleString('es-ES');
      if (els.groupsViewBadge) els.groupsViewBadge.textContent = `>${ctx.disc === 'hex' ? '4.096' : '1.000'}`;
      if (els.groupsViewShown) els.groupsViewShown.textContent = '';
      if (els.inputGroupsSearch) els.inputGroupsSearch.disabled = true;
      if (els.btnGroupsAll) els.btnGroupsAll.disabled = true;
      if (els.btnGroupsNone) els.btnGroupsNone.disabled = true;
      if (els.btnGroupsInvert) els.btnGroupsInvert.disabled = true;
      if (els.btnGroupsViewMore) els.btnGroupsViewMore.classList.add('hidden');
      els.groupsViewGrid.style.gridTemplateColumns = '1fr';
      els.groupsViewGrid.innerHTML = `<div class="groups-limit-note">Con ${ctx.cols}×${ctx.rows} (${ctx.totalLen} dígitos) hay ${totalComb} combinaciones. Usa los dígitos de la barra izquierda o reduce a ≤ 3 dígitos totales por bloque para elegir agrupaciones concretas.</div>`;
      updateAllGroupsSettingsButtons();
      return;
    }

    if (els.inputGroupsSearch) els.inputGroupsSearch.disabled = false;
    if (els.btnGroupsAll) els.btnGroupsAll.disabled = false;
    if (els.btnGroupsNone) els.btnGroupsNone.disabled = false;
    if (els.btnGroupsInvert) els.btnGroupsInvert.disabled = false;

    const activeSet = getActiveGroupSetForContext(ctx);
    const gridCols = computeDivisibleGroupsGridCols(ctx);
    if (els.groupsViewBadge) {
      els.groupsViewBadge.textContent = `${activeSet.size} / ${ctx.allGroups.length} activas`;
    }
    els.groupsViewGrid.style.gridTemplateColumns = `repeat(${gridCols}, minmax(0, 1fr))`;

    const query = runtime.groupsViewSearch.trim();
    const filtered = ctx.allGroups.filter((code) => {
      const isOn = activeSet.has(code);
      if (runtime.groupsViewFilter === 'active' && !isOn) return false;
      if (runtime.groupsViewFilter === 'inactive' && isOn) return false;
      return matchesGroupViewSearch(ctx, code, query);
    });

    const hasQuery = query.length > 0;
    if (els.btnGroupsAll) {
      els.btnGroupsAll.textContent = hasQuery ? `Activar (${filtered.length})` : 'Todos';
    }
    if (els.btnGroupsNone) {
      els.btnGroupsNone.textContent = hasQuery ? `Quitar (${filtered.length})` : 'Ninguno';
    }

    const visible = filtered.slice(0, runtime.groupsViewRenderLimit);
    if (els.groupsViewShown) {
      els.groupsViewShown.textContent =
        filtered.length > visible.length
          ? `Mostrando ${visible.length} de ${filtered.length}`
          : `${filtered.length} ${filtered.length === 1 ? 'resultado' : 'resultados'}`;
    }

    els.groupsViewGrid.innerHTML = '';
    if (visible.length === 0) {
      els.groupsViewGrid.style.gridTemplateColumns = '1fr';
      els.groupsViewGrid.innerHTML =
        '<div class="groups-limit-note">No hay agrupaciones que coincidan con el filtro actual.</div>';
      if (els.btnGroupsViewMore) els.btnGroupsViewMore.classList.add('hidden');
      updateAllGroupsSettingsButtons();
      return;
    }

    const showNumbers = config.groupsShowNumbers !== false;
    const showWords = config.groupsShowWords !== false;
    const frag = document.createDocumentFragment();
    visible.forEach((code, idx) => {
      const isOn = activeSet.has(code);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `groups-stage-chip${ctx.disc === 'cards' ? ' is-card-chip' : ''}${isOn ? ' active' : ''}`;
      btn.dataset.group = code;
      btn.dataset.idx = String(idx);

      if (ctx.disc === 'cards') {
        const tokenEl = document.createElement('span');
        tokenEl.className = 'groups-card-token';
        if (ctx.subKey === 'cards52') {
          tokenEl.innerHTML = formatCardTokenHTML(code, config.cardColorMode);
        } else if (ctx.subKey === 'ranks13') {
          tokenEl.innerHTML = `<span class="card-rank">${escapeHtml(code)}</span>`;
        } else if (ctx.subKey === 'ranks169') {
          const [r1, r2] = code.split('|');
          tokenEl.innerHTML = `<span class="card-rank-pair">${escapeHtml(r1)}<small>·</small>${escapeHtml(r2)}</span>`;
        } else {
          tokenEl.innerHTML = formatCardSuitSeqHTML(code, config.cardColorMode);
        }
        btn.appendChild(tokenEl);
      } else {
        if (ctx.disc === 'binaries' && showNumbers) {
          const assoc = getAssociatedCodesForGroup(ctx.disc, ctx.cols, code);
          const tag = document.createElement('span');
          tag.className = 'groups-chip-assoc';
          tag.textContent = assoc.display;
          btn.appendChild(tag);
        }

        if (ctx.rows > 1) {
          splitCodeIntoRows(code, ctx.cols).forEach((line) => {
            const lineEl = document.createElement('span');
            lineEl.className = 'bin-chip-line';
            lineEl.textContent = line;
            btn.appendChild(lineEl);
          });
        } else {
          const span = document.createElement('span');
          span.textContent = code;
          btn.appendChild(span);
        }
      }

      if (showWords) {
        let word = (
          window.CasilleroManager?.getWordForDrill?.(
            ctx.disc,
            code,
            ctx.disc === 'cards' ? ctx.subKey : ctx.cols,
            ctx.rows
          ) || ''
        ).trim();
        if (!word && ctx.disc === 'cards' && ctx.subKey === 'cards52') {
          const pao = window.CasilleroManager?.getCardPao?.(code);
          if (pao && (pao.p || pao.a || pao.o)) {
            word = [pao.p, pao.a, pao.o].filter(Boolean).join('·');
          }
        }
        if (word) {
          const wEl = document.createElement('span');
          wEl.className = 'groups-chip-word';
          wEl.textContent = word;
          wEl.title = word;
          btn.appendChild(wEl);
        }
      }

      btn.addEventListener('click', (e) => {
        if (performance.now() < groupsViewDragSuppressClickUntil) return;
        abortTrainingToIdle();
        const curSet = getActiveGroupSetForContext(ctx);
        const nextActive = !curSet.has(code);
        if (
          e.shiftKey &&
          runtime.groupsViewAnchor &&
          runtime.groupsViewAnchor.key === ctx.key
        ) {
          const idxA = filtered.indexOf(runtime.groupsViewAnchor.code);
          const idxB = filtered.indexOf(code);
          if (idxA !== -1 && idxB !== -1) {
            const lo = Math.min(idxA, idxB);
            const hi = Math.max(idxA, idxB);
            for (let i = lo; i <= hi; i++) {
              if (runtime.groupsViewAnchor.active) curSet.add(filtered[i]);
              else curSet.delete(filtered[i]);
            }
          }
        } else {
          if (nextActive) curSet.add(code);
          else curSet.delete(code);
          runtime.groupsViewAnchor = { key: ctx.key, code, active: nextActive };
        }
        applyActiveGroupSetForContext(ctx, curSet);
        renderGroupsView();
      });

      frag.appendChild(btn);
    });

    els.groupsViewGrid.appendChild(frag);
    if (els.btnGroupsViewMore) {
      els.btnGroupsViewMore.classList.toggle('hidden', filtered.length <= visible.length);
    }
    updateAllGroupsSettingsButtons();
  }

  function DISCPLINE_LABEL_SHORT(disc) {
    if (disc === 'binaries') return 'Binario';
    if (disc === 'hex') return 'Hex';
    if (disc === 'cards') return 'Cartas';
    return 'Decimal';
  }

  function openGroupsView() {
    closeMobileDrawers();
    closeHotkeysPopover();
    closePresetsPopover();
    if (isTrainingPhase()) abortTrainingToIdle();
    clearTimers();
    runtime.phase = 'GROUPS';
    runtime.zenPinned = false;
    runtime.groupsViewRenderLimit = 256;
    runtime.groupsViewAnchor = null;
    if (els.inputGroupsSearch) els.inputGroupsSearch.value = runtime.groupsViewSearch;
    setView('GROUPS');
    updateEditorToggleButtons();
    updateAllGroupsSettingsButtons();
    updateZenState();
    renderGroupsView();
  }

  function closeGroupsView() {
    if (runtime.phase === 'GROUPS') {
      goToIdle();
    }
  }

  function toggleGroupsView() {
    if (runtime.phase === 'GROUPS') {
      closeGroupsView();
    } else {
      openGroupsView();
    }
  }

  function closeBinGroupsPopover() {
    if (!els.binGroupsPopover) return;
    els.binGroupsPopover.classList.add('hidden');
    els.binGroupsPopover.style.maxHeight = '';
    updateBinaryGroupsButtonState();
  }

  function isBinaryChainPartialInCustomMode(
    chain,
    cols = getCurrentBinaryGroupSize(),
    rows = getCurrentBinaryRows()
  ) {
    const customPool = getCustomBinaryGroupPool(cols, rows);
    if (customPool === null) return false;
    const activeBase = new Set(config.allowedBinariesByBits?.[cols] || []);
    if (!activeBase.has(chain)) return false;
    const allGroups = generateAllBinaryStrings(cols * rows);
    const totalWith = allGroups.filter((g) => splitCodeIntoRows(g, cols).includes(chain)).length;
    const presentNow = customPool.filter((g) => splitCodeIntoRows(g, cols).includes(chain)).length;
    return presentNow > 0 && presentNow < totalWith;
  }

  function syncAllowedBinaryChainsFromGroups(
    cols = getCurrentBinaryGroupSize(),
    rows = getCurrentBinaryRows()
  ) {
    const customPool = getCustomBinaryGroupPool(cols, rows);
    if (customPool === null) {
      config.allowedBinariesByBits[cols] = generateAllBinaryStrings(cols);
      return;
    }
    const present = new Set();
    customPool.forEach((grp) => {
      splitCodeIntoRows(grp, cols).forEach((chunk) => present.add(chunk));
    });
    const allChains = generateAllBinaryStrings(cols);
    config.allowedBinariesByBits[cols] = allChains.filter((c) => present.has(c));
  }

  function renderBinGroupsPopover() {
    if (!els.binGroupsGrid || !els.binGroupsPopover) return;
    const cols = getCurrentBinaryGroupSize();
    const rows = getCurrentBinaryRows();
    const allGroups = generateAllBinaryStrings(cols * rows);
    const customPool = getCustomBinaryGroupPool(cols, rows);
    const baseSet = new Set(config.allowedBinariesByBits?.[cols] || []);
    const activeSet =
      customPool === null
        ? baseSet.size === 1 << cols
          ? null
          : new Set(allGroups.filter((g) => splitCodeIntoRows(g, cols).every((c) => baseSet.has(c))))
        : new Set(customPool);
    const activeCount = activeSet === null ? allGroups.length : activeSet.size;
    const query = (els.inputBinGroupsSearch?.value || '').trim().toLowerCase();

    if (els.binGroupsTitle) {
      els.binGroupsTitle.textContent =
        rows === 1 ? `Cadenas de ${cols} bits` : `Agrupaciones (${rows}×${cols} bits)`;
    }
    if (els.binGroupsCount) els.binGroupsCount.textContent = `(${activeCount}/${allGroups.length})`;

    const filtered = query
      ? allGroups.filter((grp) => {
          if (grp.includes(query)) return true;
          const nums = splitCodeIntoRows(grp, cols)
            .map((c) => window.CasilleroManager?.getBinaryPrimaryNumber?.(c, cols) || '')
            .join(' ');
          return nums.toLowerCase().includes(query);
        })
      : allGroups;
    const visible = filtered.slice(0, runtime.binGroupsRenderLimit);

    els.binGroupsGrid.innerHTML = '';
    const frag = document.createDocumentFragment();
    visible.forEach((grp) => {
      const isActive = activeSet === null || activeSet.has(grp);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dec-group-chip ${isActive ? 'active' : ''}`;
      btn.dataset.group = grp;
      if (rows > 1) {
        splitCodeIntoRows(grp, cols).forEach((line) => {
          const lineEl = document.createElement('span');
          lineEl.className = 'bin-chip-line';
          lineEl.textContent = line;
          btn.appendChild(lineEl);
        });
      } else {
        btn.textContent = grp;
      }
      btn.addEventListener('click', (e) => {
        if (performance.now() < binGroupsDragSuppressClickUntil) return;
        abortTrainingToIdle();
        toggleBinaryGroupItem(grp, cols, rows, allGroups, e.shiftKey);
      });
      frag.appendChild(btn);
    });

    els.binGroupsGrid.appendChild(frag);
    if (els.btnBinGroupsMore) {
      els.btnBinGroupsMore.classList.toggle('hidden', filtered.length <= visible.length);
    }
    updateBinaryGroupsButtonState();
  }

  function toggleBinaryGroupItem(grp, cols, rows, allGroups, useShift = false) {
    const key = getBinaryGroupPoolKey(cols, rows);
    const current = getCustomBinaryGroupPool(cols, rows);
    const baseSet = new Set(config.allowedBinariesByBits?.[cols] || []);
    const initialList =
      current === null
        ? allGroups.filter((g) => splitCodeIntoRows(g, cols).every((c) => baseSet.has(c)))
        : current;
    const nextSet = new Set(initialList);

    if (useShift && runtime.lastBinGroupAnchor && runtime.lastBinGroupAnchor.key === key) {
      const anchor = runtime.lastBinGroupAnchor;
      const idxA = allGroups.indexOf(anchor.code);
      const idxB = allGroups.indexOf(grp);
      if (idxA !== -1 && idxB !== -1) {
        const start = Math.min(idxA, idxB);
        const end = Math.max(idxA, idxB);
        for (let i = start; i <= end; i++) {
          if (anchor.active) nextSet.add(allGroups[i]);
          else nextSet.delete(allGroups[i]);
        }
        runtime.lastBinGroupAnchor = { key, code: grp, active: anchor.active };
      } else {
        const willAdd = !nextSet.has(grp);
        if (willAdd) nextSet.add(grp);
        else nextSet.delete(grp);
        runtime.lastBinGroupAnchor = { key, code: grp, active: willAdd };
      }
    } else {
      const willAdd = !nextSet.has(grp);
      if (willAdd) nextSet.add(grp);
      else nextSet.delete(grp);
      runtime.lastBinGroupAnchor = { key, code: grp, active: willAdd };
    }

    if (!config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits = {};
    if (nextSet.size === allGroups.length) {
      config.allowedBinaryGroupsByBits[key] = null;
    } else {
      config.allowedBinaryGroupsByBits[key] = allGroups.filter((g) => nextSet.has(g));
    }

    syncAllowedBinaryChainsFromGroups(cols, rows);
    showWarning('');
    persistConfig();
    renderBinaryPool();
    renderBinGroupsPopover();
    renderIdlePreview();
  }

  // --- GESTIÓN DE ATAJOS PERSONALIZABLES ---
  function renderHotkeySettings() {
    const counts = new Map();
    Object.values(config.hotkeys).forEach((k) => {
      counts.set(k, (counts.get(k) || 0) + 1);
    });

    els.triggerBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.trigger === config.startTrigger)
    );

    els.hotkeysList.innerHTML = '';

    HOTKEY_META.forEach((item) => {
      const currentKey = config.hotkeys[item.id] || DEFAULT_HOTKEYS[item.id];
      const isCapturing = runtime.capturingHotkey === item.id;
      const isDup = !isCapturing && (counts.get(currentKey) || 0) > 1;

      const row = document.createElement('div');
      row.className = 'hotkey-row';

      const lbl = document.createElement('span');
      lbl.textContent = item.label;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hotkey-bind-btn${isCapturing ? ' capturing' : ''}${isDup ? ' duplicate' : ''}`;
      btn.textContent = isCapturing ? 'Pulsa tecla...' : formatHotkeyLabel(currentKey);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        runtime.capturingHotkey = isCapturing ? null : item.id;
        renderHotkeySettings();
      });

      row.append(lbl, btn);
      els.hotkeysList.appendChild(row);
    });
  }

  function syncHotkeyLabels() {
    const hk = config.hotkeys;
    const startLbl = formatHotkeyLabel(hk.start);
    const submitLbl = formatHotkeyLabel(hk.submit);
    const reviewLbl = formatHotkeyLabel(hk.review || 'r');
    const casFailLbl = formatHotkeyLabel(hk.casFail || 'x');
    const zenLbl = formatHotkeyLabel(hk.zen);
    const casLbl = formatHotkeyLabel(hk.casillero);
    const statsLbl = formatHotkeyLabel(hk.stats || 'e');
    const histLbl = formatHotkeyLabel(hk.history);
    const cancelLbl = formatHotkeyLabel(hk.cancel);

    els.kbdZen.textContent = zenLbl;
    els.kbdCasillero.textContent = casLbl;
    if (els.kbdStats) els.kbdStats.textContent = statsLbl;
    els.kbdHistory.textContent = histLbl;
    els.kbdStart.textContent = startLbl;
    els.kbdEditorClose.textContent = cancelLbl;
    els.kbdHistoryClose.textContent = histLbl;
    els.kbdHistoryNext.textContent = startLbl;
    els.kbdCancelSlow.textContent = cancelLbl;
    els.kbdSubmitSlow.textContent = submitLbl;
    if (els.kbdReviewResult) els.kbdReviewResult.textContent = reviewLbl;
    if (els.kbdCasDrillFail) els.kbdCasDrillFail.textContent = casFailLbl;
    if (els.kbdCasDrillNext) els.kbdCasDrillNext.textContent = startLbl;
    if (els.kbdCasDrillExit) els.kbdCasDrillExit.textContent = cancelLbl;
    els.kbdNextRound.textContent = startLbl;
  }

  // --- MÉTRICA UNIFICADA DE REJILLA Y DISTRIBUCIÓN CONSISTENTE ---
  function isFreeModeActive() {
    if (config.discipline === 'cards') return Boolean(config.cardPanelFree);
    if (config.discipline === 'decimals') return config.decimalGrouping === 'free';
    if (config.discipline === 'hex') return config.hexGrouping === 'free';
    return config.binaryGrouping === 'free';
  }

  function getCurrentBinaryGroupSize() {
    if (config.binaryGrouping === 'free') {
      return config.binaryFreeBlockSize || 3;
    }
    return config.binaryCols || 3;
  }

  function getCurrentBinaryRows() {
    if (config.binaryGrouping === 'free') {
      return [1, 2, 3].includes(Number(config.binaryFreeRows))
        ? Number(config.binaryFreeRows)
        : [1, 2, 3].includes(Number(config.binaryRows))
          ? Number(config.binaryRows)
          : 1;
    }
    return [1, 2, 3].includes(Number(config.binaryRows)) ? Number(config.binaryRows) : 1;
  }

  function getCurrentDisciplineCols(disc = config.discipline) {
    if (disc === 'cards') return Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
    if (disc === 'decimals') return getCurrentDecimalGroupSize();
    if (disc === 'hex') return getCurrentHexGroupSize();
    return getCurrentBinaryGroupSize();
  }

  function getCurrentDisciplineRows(disc = config.discipline) {
    if (disc === 'cards') return 1;
    if (disc === 'decimals') return getCurrentDecimalRows();
    if (disc === 'hex') return getCurrentHexRows();
    return getCurrentBinaryRows();
  }

  function getStandardLayoutForRows(rows) {
    return rows === 2 ? 'stack2' : rows === 3 ? 'stack3' : 'inline';
  }

  function getBinaryStandardLayout() {
    return getStandardLayoutForRows(getCurrentBinaryRows());
  }

  function getCurrentDisciplineLayout(disc = config.discipline) {
    if (isFreeModeActive() && disc === config.discipline) return 'free';
    return getStandardLayoutForRows(getCurrentDisciplineRows(disc));
  }

  function getCurrentBinaryLayout() {
    if (config.binaryGrouping === 'free') return 'free';
    return getBinaryStandardLayout();
  }

  function getActivePanelIdKey(disc = config.discipline) {
    if (disc === 'decimals') return 'activeDecimalPanelId';
    if (disc === 'hex') return 'activeHexPanelId';
    if (disc === 'cards') return 'activeCardsPanelId';
    return 'activeBinaryPanelId';
  }

  function getPanelsForDiscipline(disc = config.discipline) {
    return panels.filter((p) => p.discipline === disc);
  }

  function getActivePanel(disc = config.discipline) {
    const activeId = config[getActivePanelIdKey(disc)];
    if (!activeId) return null;
    return getPanelsForDiscipline(disc).find((p) => p.id === activeId) || null;
  }

  function getComparableSlotsKey(slots, count) {
    if (!Array.isArray(slots) || count <= 0 || slots.length < count) return '';
    return JSON.stringify(
      slots.slice(0, count).map((s) => [
        roundCoord(Number(s.x) || 0),
        roundCoord(Number(s.y) || 0),
        Number.isInteger(s.size) ? s.size : null,
        Number.isInteger(s.cols) ? s.cols : null,
        Number.isInteger(s.rows) ? s.rows : null,
        s.ignoreFilter === true ? 1 : 0
      ])
    );
  }

  function getPanelTargetCount(panel, disc = panel?.discipline || config.discipline) {
    if (!panel || !Array.isArray(panel.slots) || panel.slots.length === 0) {
      if (disc === 'decimals') return config.decimalLength;
      if (disc === 'hex') return config.hexLength;
      if (disc === 'cards') return config.cardCount;
      return config.binaryLength;
    }
    if (disc === 'cards') {
      const storedCnt = Number(panel.cardCount);
      if (Number.isInteger(storedCnt) && storedCnt >= 1) {
        return Math.min(208, storedCnt);
      }
      const fallbackGrp = [1, 2, 3, 4].includes(Number(panel.cardGrouping))
        ? Number(panel.cardGrouping)
        : Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
      const totalC = panel.slots.reduce((acc, s) => {
        const sz = Number(s?.size);
        return acc + (Number.isInteger(sz) && sz >= 1 ? sz : fallbackGrp);
      }, 0);
      return Math.min(208, Math.max(1, totalC));
    }

    if (disc === 'decimals') {
      const storedLen = Number(panel.decimalLength);
      if (Number.isInteger(storedLen) && storedLen >= 1) {
        return Math.min(200, storedLen);
      }
      const fallbackBlock = [1, 2, 3].includes(Number(panel.decimalFreeBlockSize))
        ? Number(panel.decimalFreeBlockSize)
        : config.decimalFreeBlockSize;
      const fallbackRows = [1, 2, 3].includes(Number(panel.decimalFreeRows))
        ? Number(panel.decimalFreeRows)
        : 1;
      const total = panel.slots.reduce((acc, s) => {
        const sz = Number(s?.size);
        return acc + (Number.isInteger(sz) && sz >= 1 ? sz : fallbackBlock * fallbackRows);
      }, 0);
      return Math.min(200, Math.max(1, total));
    }
    if (disc === 'hex') {
      const storedLen = Number(panel.hexLength);
      if (Number.isInteger(storedLen) && storedLen >= 1) {
        return Math.min(200, storedLen);
      }
      const fallbackBlock = [1, 2, 3].includes(Number(panel.hexFreeBlockSize))
        ? Number(panel.hexFreeBlockSize)
        : config.hexFreeBlockSize;
      const fallbackRows = [1, 2, 3].includes(Number(panel.hexFreeRows))
        ? Number(panel.hexFreeRows)
        : 1;
      const total = panel.slots.reduce((acc, s) => {
        const sz = Number(s?.size);
        return acc + (Number.isInteger(sz) && sz >= 1 ? sz : fallbackBlock * fallbackRows);
      }, 0);
      return Math.min(200, Math.max(1, total));
    }
    const storedBinLen = Number(panel.binaryLength);
    if (Number.isInteger(storedBinLen) && storedBinLen >= 1) {
      return Math.min(504, storedBinLen);
    }
    const storedChains = Number(panel.binaryChainCount);
    if (Number.isInteger(storedChains) && storedChains >= 1) {
      return Math.min(80, storedChains);
    }
    return Math.min(80, Math.max(1, panel.slots.length));
  }

  function findMatchingPanelId(disc, slots, count, preferredId = null) {
    const list = getPanelsForDiscipline(disc);
    if (list.length === 0 || !Array.isArray(slots) || count <= 0) return null;
    const targetKey = getComparableSlotsKey(slots, count);
    if (!targetKey) return null;

    const matchesPanel = (p) => {
      if (!p || !Array.isArray(p.slots) || p.slots.length !== count) return false;
      if (disc === 'decimals' && Number.isInteger(p.decimalLength) && p.decimalLength !== config.decimalLength) {
        return false;
      }
      if (disc === 'hex' && Number.isInteger(p.hexLength) && p.hexLength !== config.hexLength) {
        return false;
      }
      if (disc === 'binaries' && Number.isInteger(p.binaryLength) && p.binaryLength !== config.binaryLength) {
        return false;
      }
      if (disc === 'binaries' && Number.isInteger(p.binaryChainCount) && p.binaryChainCount !== config.binaryChainCount) {
        return false;
      }
      return getComparableSlotsKey(p.slots, count) === targetKey;
    };

    if (preferredId) {
      const pref = list.find((p) => p.id === preferredId);
      if (matchesPanel(pref)) {
        return pref.id;
      }
    }

    const match = list.find(matchesPanel);
    return match ? match.id : null;
  }

  function syncActivePanelMatch(disc = config.discipline) {
    const count = getSlotCountForCurrentConfig();
    const idKey = getActivePanelIdKey(disc);
    const working = config.freeDraftSlotsByDiscipline?.[disc];
    if (!Array.isArray(working) || working.length === 0) {
      const curPanel = getActivePanel(disc);
      if (!curPanel) config[idKey] = null;
      return config[idKey];
    }
    const matchedId = findMatchingPanelId(disc, working, count, config[idKey]);
    config[idKey] = matchedId;
    return matchedId;
  }

  function getWorkingFreeSlots(disc = config.discipline, neededCount = getSlotCountForCurrentConfig()) {
    const draft = config.freeDraftSlotsByDiscipline?.[disc];
    if (Array.isArray(draft) && draft.length > 0) {
      const ensured = ensureSlotsLength(cloneSlots(draft), neededCount);
      return ensured.slice(0, neededCount);
    }
    const activePanel = getActivePanel(disc);
    if (activePanel && Array.isArray(activePanel.slots) && activePanel.slots.length > 0) {
      return ensureSlotsLength(cloneSlots(activePanel.slots), neededCount).slice(0, neededCount);
    }
    return null;
  }

  function getRawFreeSlots(disc = config.discipline) {
    const draft = config.freeDraftSlotsByDiscipline?.[disc];
    if (Array.isArray(draft) && draft.length > 0) return draft;
    const activePanel = getActivePanel(disc);
    if (activePanel && Array.isArray(activePanel.slots) && activePanel.slots.length > 0) {
      return activePanel.slots;
    }
    return null;
  }

  function getBinarySlotShape(
    slot,
    defCols = getCurrentDisciplineCols(),
    defRows = getCurrentDisciplineRows()
  ) {
    const safeDefCols = [1, 2, 3, 4].includes(Number(defCols)) ? Number(defCols) : 2;
    const safeDefRows = [1, 2, 3].includes(Number(defRows)) ? Number(defRows) : 1;
    const hasRows = Number.isInteger(Number(slot?.rows)) && Number(slot?.rows) >= 1;
    const hasCols = Number.isInteger(Number(slot?.cols)) && Number(slot?.cols) >= 1;
    const hasSize = Number.isInteger(Number(slot?.size)) && Number(slot?.size) >= 1;
    const rows = hasRows ? Number(slot.rows) : hasSize && !hasCols ? 1 : safeDefRows;
    const cols = hasCols
      ? Number(slot.cols)
      : hasSize
        ? Math.max(1, Math.ceil(Number(slot.size) / rows))
        : safeDefCols;
    const size = hasSize ? Number(slot.size) : cols * rows;
    return { cols, rows, size };
  }

  function isLegacyFlatBinarySlots(slots, totalDigits, defCols, defRows) {
    if (defRows <= 1 || !Array.isArray(slots) || slots.length === 0) return false;
    if (slots.some((s) => Number.isInteger(s?.rows) || Number.isInteger(s?.cols))) return false;
    return slots.length > Math.ceil(totalDigits / (defCols * defRows));
  }

  function getFreeSlotSizesForDiscipline(slots, totalDigits, defaultCols, defaultRows) {
    const safeTotal = Math.max(1, Number(totalDigits) || 1);
    const safeDefCols = [1, 2, 3, 4].includes(Number(defaultCols)) ? Number(defaultCols) : 2;
    const safeDefRows = [1, 2, 3].includes(Number(defaultRows)) ? Number(defaultRows) : 1;
    const effDefRows = isLegacyFlatBinarySlots(slots, safeTotal, safeDefCols, safeDefRows)
      ? 1
      : safeDefRows;
    const sizes = [];
    let used = 0;
    let idx = 0;
    while (used < safeTotal) {
      const shape = getBinarySlotShape(slots?.[idx], safeDefCols, effDefRows);
      const take = Math.min(shape.size, safeTotal - used);
      sizes.push(take);
      used += take;
      idx++;
    }
    return sizes;
  }

  function getDecimalFreeSlotSizes(
    slots = null,
    totalDigits = config.decimalLength,
    defaultSize = config.decimalFreeBlockSize,
    defaultRows = config.decimalFreeRows
  ) {
    return getFreeSlotSizesForDiscipline(slots, totalDigits, defaultSize, defaultRows);
  }

  function getHexFreeSlotSizes(
    slots = null,
    totalDigits = config.hexLength,
    defaultSize = config.hexFreeBlockSize,
    defaultRows = config.hexFreeRows
  ) {
    return getFreeSlotSizesForDiscipline(slots, totalDigits, defaultSize, defaultRows);
  }

  function getBinaryFreeSlotSizes(
    slots = null,
    totalDigits = config.binaryLength,
    defaultCols = config.binaryFreeBlockSize,
    defaultRows = config.binaryFreeRows
  ) {
    return getFreeSlotSizesForDiscipline(slots, totalDigits, defaultCols, defaultRows);
  }

  function getActiveFreeDefaultSize() {
    if (config.discipline === 'decimals') {
      return config.decimalFreeBlockSize * (config.decimalFreeRows || 1);
    }
    if (config.discipline === 'hex') {
      return config.hexFreeBlockSize * (config.hexFreeRows || 1);
    }
    if (config.discipline === 'cards') {
      return Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
    }
    return config.binaryFreeBlockSize * (config.binaryFreeRows || 1);
  }

  function getActiveFreeSlotSizes(slots = null, totalDigits = null, defaultSize = null) {
    if (config.discipline === 'decimals') {
      return getDecimalFreeSlotSizes(
        slots,
        totalDigits ?? config.decimalLength,
        defaultSize ?? config.decimalFreeBlockSize,
        config.decimalFreeRows
      );
    }
    if (config.discipline === 'hex') {
      return getHexFreeSlotSizes(
        slots,
        totalDigits ?? config.hexLength,
        defaultSize ?? config.hexFreeBlockSize,
        config.hexFreeRows
      );
    }
    if (config.discipline === 'cards') {
      return getFreeSlotSizesForDiscipline(
        slots,
        totalDigits ?? config.cardCount,
        defaultSize ?? config.cardGrouping,
        1
      );
    }
    return getBinaryFreeSlotSizes(
      slots,
      totalDigits ?? config.binaryLength,
      defaultSize ?? config.binaryFreeBlockSize,
      config.binaryFreeRows
    );
  }

  function getSlotCountForCurrentConfig() {
    const disc = config.discipline;
    if (disc === 'cards') {
      if (isFreeModeActive()) {
        const rawSlots = getRawFreeSlots('cards');
        if (rawSlots && rawSlots.length > 0) {
          return getActiveFreeSlotSizes(rawSlots).length;
        }
      }
      return Math.ceil(
        Math.max(1, Number(config.cardCount) || 12) /
          Math.max(1, Math.min(4, Number(config.cardGrouping) || 2))
      );
    }
    const totalLen =
      disc === 'decimals' ? config.decimalLength : disc === 'hex' ? config.hexLength : config.binaryLength;
    if (isFreeModeActive()) {
      const rawSlots = getRawFreeSlots(disc);
      if (rawSlots && rawSlots.length > 0) {
        return getActiveFreeSlotSizes(rawSlots).length;
      }
    }
    const cols = getCurrentDisciplineCols(disc);
    const rows = getCurrentDisciplineRows(disc);
    return Math.ceil(totalLen / (cols * rows));
  }

  function getCurrentCharsPerItem() {
    return getCurrentDisciplineCols(config.discipline);
  }

  function getStageReferenceDimensions() {
    const fallbackW = isMobileViewport()
      ? Math.max(280, window.innerWidth - 24)
      : Math.max(800, window.innerWidth - 390);
    const fallbackH = isMobileViewport()
      ? Math.max(400, window.innerHeight - 84)
      : Math.max(540, window.innerHeight - 90);
    const stageW = els.stage.clientWidth || fallbackW;
    const stageH = els.stage.clientHeight || fallbackH;
    return { refW: stageW, refH: stageH };
  }

  function getUniformGridMetrics(charsPerSlot = getCurrentCharsPerItem(), refDims = null) {
    const baseDims = getStageReferenceDimensions();
    const refW = refDims?.refW || baseDims.refW;
    const refH = refDims?.refH || baseDims.refH;
    const fontSize = refDims?.fontSize || getEffectiveFontSize(config.fontSize, false);

    const blockWidthPx = charsPerSlot * 0.6 * fontSize;
    const gapXPx = 0.45 * fontSize;
    const stepXPx = blockWidthPx + gapXPx;

    const maxRowWidthPx = refW * (isMobileViewport() ? 0.86 : 0.74);
    const computedCols = Math.min(10, Math.max(1, Math.floor((maxRowWidthPx + gapXPx) / stepXPx)));
    const maxCols =
      Number.isInteger(refDims?.fixedMaxCols) && refDims.fixedMaxCols >= 1
        ? refDims.fixedMaxCols
        : computedCols;

    const stepXPct = (stepXPx / refW) * 100;
    const stepYPx = (1.2 + 0.55) * fontSize;
    const minRowPx = refDims?.minRowHeightPx || (1.36 * fontSize + 10);
    const minStepYPct = refDims?.minVerticalRoom ? (minRowPx / refH) * 100 : 6.5;
    const maxStepYPct = refDims?.minVerticalRoom ? 40 : 28;
    const stepYPct = Math.max(minStepYPct, Math.min(maxStepYPct, (stepYPx / refH) * 100));

    return { maxCols, stepXPct, stepYPct };
  }

  function buildCompactRowSlots(count, charsPerSlot = getCurrentCharsPerItem(), refDims = null) {
    if (count <= 0) return [];
    const baseDims = getStageReferenceDimensions();
    const refW = refDims?.refW || baseDims.refW;
    const refH = refDims?.refH || baseDims.refH;
    const fontSize = refDims?.fontSize || getEffectiveFontSize(config.fontSize, false);
    const { maxCols } = getUniformGridMetrics(charsPerSlot, refDims);

    const aspect = refDims?.refW && refDims?.refH ? refW / refH : getEditorAspectRatio();
    const gridStepX = 1;
    const gridStepY = gridStepX * aspect;
    const cellPx = refW / 100;

    const boxWPx =
      (charsPerSlot * 0.6 + Math.max(0, charsPerSlot - 1) * 0.04) * fontSize + 8;
    const boxHPx = 1.2 * fontSize + 2;
    const boxCols = Math.max(1, Math.ceil(boxWPx / cellPx - 0.02));
    const boxRows = Math.max(1, Math.ceil(boxHPx / cellPx - 0.02));

    const stepXPx = charsPerSlot * 0.6 * fontSize + 0.45 * fontSize;
    const minRowPx = refDims?.minRowHeightPx || (1.36 * fontSize + 10);
    const stepYPx = Math.max(refDims?.minVerticalRoom ? minRowPx : 0, 1.75 * fontSize);

    const colStride = Math.max(boxCols + 1, Math.round(stepXPx / cellPx));
    let rowStride = Math.max(boxRows + 2, Math.round(stepYPx / cellPx));

    const rows = Math.ceil(count / maxCols);
    const maxGridRows = Math.max(boxRows, Math.floor(86 / gridStepY));
    if ((rows - 1) * rowStride + boxRows > maxGridRows && rows > 1) {
      rowStride = Math.max(boxRows + 1, Math.floor((maxGridRows - boxRows) / (rows - 1)));
    }

    const matrixCols = Math.min(count, maxCols);
    const totalGridCols = (matrixCols - 1) * colStride + boxCols;
    const totalGridRows = (rows - 1) * rowStride + boxRows;
    const startColK = -Math.floor(totalGridCols / 2);
    const minTopM = Math.ceil((6 - 50) / gridStepY);
    const startRowM = Math.max(minTopM, -Math.floor(totalGridRows / 2));

    const overflowsVertical = rows > 1 && totalGridRows > maxGridRows;

    const slots = [];
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / maxCols);
      const c = i % maxCols;

      const x = roundCoord(
        Math.max(4, Math.min(96, 50 + (startColK + c * colStride + boxCols / 2) * gridStepX))
      );
      const y = overflowsVertical
        ? roundCoord(6 + (r / (rows - 1)) * 88)
        : roundCoord(
            Math.max(8, Math.min(92, 50 + (startRowM + r * rowStride + boxRows / 2) * gridStepY))
          );
      slots.push({ x, y });
    }
    return slots;
  }

  function buildStackedGridSlots(matrixCount, charsPerSlot, rowsPerStack = 2, refDims = null) {
    if (matrixCount <= 0) return [];
    const baseDims = getStageReferenceDimensions();
    const refW = refDims?.refW || baseDims.refW;
    const refH = refDims?.refH || baseDims.refH;
    const fontSize = refDims?.fontSize || getEffectiveFontSize(config.fontSize, false);
    const { maxCols } = getUniformGridMetrics(charsPerSlot, refDims);

    const stackRows = Math.ceil(matrixCount / maxCols);
    const minItemPx = refDims?.minVerticalRoom ? 1.12 * fontSize + 2 : 1.02 * fontSize;
    const groupGapPx = refDims?.minVerticalRoom
      ? Math.max(6, 0.55 * fontSize)
      : Math.max(12, 0.8 * fontSize);
    const groupStepPx = rowsPerStack * minItemPx + groupGapPx;

    const aspect = refDims?.refW && refDims?.refH ? refW / refH : getEditorAspectRatio();
    const gridStepX = 1;
    const gridStepY = gridStepX * aspect;
    const cellPx = refW / 100;

    const boxWPx =
      (charsPerSlot * 0.6 + Math.max(0, charsPerSlot - 1) * 0.04) * fontSize + 8;
    const boxHPx = rowsPerStack * 1.02 * fontSize + 6;
    const boxCols = Math.max(1, Math.ceil(boxWPx / cellPx - 0.02));
    const boxRows = Math.max(1, Math.ceil(boxHPx / cellPx - 0.02));

    const stepXPx = charsPerSlot * 0.6 * fontSize + 0.45 * fontSize;
    const colStride = Math.max(boxCols + 1, Math.round(stepXPx / cellPx));
    let rowStride = Math.max(boxRows + 2, Math.round(groupStepPx / cellPx));

    const maxGridRows = Math.max(boxRows, Math.floor(86 / gridStepY));
    if ((stackRows - 1) * rowStride + boxRows > maxGridRows && stackRows > 1) {
      rowStride = Math.max(boxRows + 1, Math.floor((maxGridRows - boxRows) / (stackRows - 1)));
    }

    const matrixCols = Math.min(matrixCount, maxCols);
    const totalGridCols = (matrixCols - 1) * colStride + boxCols;
    const totalGridRows = (stackRows - 1) * rowStride + boxRows;
    const startColK = -Math.floor(totalGridCols / 2);
    const minTopM = Math.ceil((6 - 50) / gridStepY);
    const startRowM = Math.max(minTopM, -Math.floor(totalGridRows / 2));

    const overflowsVertical = stackRows > 1 && totalGridRows > maxGridRows;

    const slots = [];
    for (let s = 0; s < matrixCount; s++) {
      const sr = Math.floor(s / maxCols);
      const sc = s % maxCols;

      const x = roundCoord(
        Math.max(4, Math.min(96, 50 + (startColK + sc * colStride + boxCols / 2) * gridStepX))
      );
      const y = overflowsVertical
        ? roundCoord(8 + (sr / (stackRows - 1)) * 84)
        : roundCoord(
            Math.max(6, Math.min(94, 50 + (startRowM + sr * rowStride + boxRows / 2) * gridStepY))
          );
      slots.push({ x, y, cols: charsPerSlot, rows: rowsPerStack });
    }
    return slots;
  }

  function computeStandardDesktopFontSize(
    disc,
    count,
    charsPerSlot,
    layoutOrGroup,
    availW,
    availH,
    baseFs,
    { minVerticalRoom = false } = {}
  ) {
    if (count <= 0) return baseFs;
    const safeW = Math.max(240, Number(availW) || 800);
    const safeH = Math.max(180, Number(availH) || 540);
    const isStacked =
      layoutOrGroup === 'stack2' || layoutOrGroup === 'stack3';
    const rowsPerStack = layoutOrGroup === 'stack2' ? 2 : layoutOrGroup === 'stack3' ? 3 : 1;
    const maxRowWidthPx = safeW * 0.74;
    const maxAllowedH = safeH * (minVerticalRoom ? 0.88 : 0.86);

    const fitsAt = (fs) => {
      const blockW = charsPerSlot * 0.6 * fs;
      const gapX = 0.45 * fs;
      const stepX = blockW + gapX;
      const maxCols = Math.min(10, Math.max(1, Math.floor((maxRowWidthPx + gapX) / stepX)));
      const usedCols = Math.min(count, maxCols);
      const neededW = usedCols * blockW + Math.max(0, usedCols - 1) * gapX;
      if (neededW > safeW * 0.92) return false;

      const numRows = Math.ceil(count / maxCols);
      if (numRows <= 1) {
        const singleH = isStacked ? rowsPerStack * 1.05 * fs : 1.25 * fs;
        return singleH <= maxAllowedH;
      }

      if (isStacked) {
        const itemH = minVerticalRoom ? 1.14 * fs + 2 : 1.04 * fs;
        const groupGap = minVerticalRoom ? Math.max(6, 0.55 * fs) : Math.max(10, 0.72 * fs);
        const totalH = numRows * (rowsPerStack * itemH) + (numRows - 1) * groupGap;
        return totalH <= maxAllowedH;
      }
      const rowH = minVerticalRoom ? Math.max(1.36 * fs + 10, 1.65 * fs) : 1.68 * fs;
      const totalH = (numRows - 1) * rowH + 1.2 * fs;
      return totalH <= maxAllowedH;
    };

    if (fitsAt(baseFs)) return baseFs;

    let lo = 10;
    let hi = baseFs;
    for (let iter = 0; iter < 14; iter++) {
      const mid = (lo + hi) / 2;
      if (fitsAt(mid)) lo = mid;
      else hi = mid;
    }
    return Math.max(10, Math.floor(lo * 2) / 2);
  }

  function computeCardsStandardLayout(groupCount, groupSize = 2, boardW = null, boardH = null, baseFs = null) {
    const safeCount = Math.max(1, Number(groupCount) || 1);
    const grp = Math.max(1, Math.min(4, Number(groupSize) || 2));
    const baseDims = getStageReferenceDimensions();
    const refW = Math.max(220, boardW || baseDims.refW);
    const refH = Math.max(160, boardH || baseDims.refH);
    const maxFs = Math.max(10, Number(baseFs) || getEffectiveFontSize(config.fontSize, false));
    const slotEmW = grp * 1.82 + Math.max(0, grp - 1) * 0.16 + 0.52;
    const slotEmH = 1.48;
    const gapEmX = 0.72;
    const gapEmY = 0.42;
    const mobile = isMobileViewport();
    const maxColsByGrp = mobile
      ? (grp === 1 ? 4 : grp === 4 ? 3 : 2)
      : (grp === 1 ? 12 : grp === 2 ? 6 : grp === 3 ? 5 : 3);
    const maxColsAllowed = Math.min(maxColsByGrp, safeCount);
    let best = null;
    for (let cols = 1; cols <= maxColsAllowed; cols++) {
      const rows = Math.ceil(safeCount / cols);
      const totalEmW = cols * slotEmW + Math.max(0, cols - 1) * gapEmX;
      const totalEmH = rows * slotEmH + Math.max(0, rows - 1) * gapEmY;
      const fsFitW = (refW * 0.9) / totalEmW;
      const fsFitH = (refH * 0.84) / totalEmH;
      const fs = Math.max(10, Math.min(maxFs, Math.floor(Math.min(fsFitW, fsFitH) * 2) / 2));
      if (!best || fs > best.fontSize + 0.25 || (Math.abs(fs - best.fontSize) <= 0.25 && cols > best.numCols)) {
        best = { numCols: cols, numRows: rows, fontSize: fs };
      }
    }
    const { numRows, fontSize } = best;
    const numCols = Math.max(1, Math.ceil(safeCount / numRows));
    const pitchXPct = (((slotEmW + gapEmX) * fontSize) / refW) * 100;
    const pitchYPct = (((slotEmH + gapEmY) * fontSize) / refH) * 100;
    const halfW = (((slotEmW * fontSize) / refW) * 100) / 2;
    const halfH = (((slotEmH * fontSize) / refH) * 100) / 2;
    const totalW = (numCols - 1) * pitchXPct;
    const totalH = (numRows - 1) * pitchYPct;
    const startX = 50 - totalW / 2;
    const startY = 50 - totalH / 2;
    const minX = Math.min(48, Math.max(4, halfW + 2));
    const maxX = Math.max(52, Math.min(96, 100 - halfW - 2));
    const minY = Math.min(48, Math.max(5, halfH + 2));
    const maxY = Math.max(52, Math.min(95, 100 - halfH - 2));
    const slots = [];
    for (let i = 0; i < safeCount; i++) {
      const col = Math.floor(i / numRows);
      const row = i % numRows;
      slots.push({
        x: roundCoord(Math.max(minX, Math.min(maxX, startX + col * pitchXPct))),
        y: roundCoord(Math.max(minY, Math.min(maxY, startY + row * pitchYPct)))
      });
    }
    return { numCols, numRows, fontSize, slots };
  }

  function getCardsStandardLayoutForViewport(cardCount, baseFs = getEffectiveFontSize(config.fontSize, false), refDims = getStageReferenceDimensions()) {
    const groupSize = Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
    const groupCount = Math.ceil(Math.max(1, Number(cardCount) || 1) / groupSize);
    return computeCardsStandardLayout(groupCount, groupSize, refDims.refW, refDims.refH, baseFs);
  }

  function buildCardsStandardSlots(count, groupSize = 2, refDims = null) {
    return computeCardsStandardLayout(
      count,
      groupSize,
      refDims?.refW,
      refDims?.refH,
      refDims?.fontSize || getEffectiveFontSize(config.fontSize, true)
    ).slots;
  }

  function buildStandardSlots(
    disc,
    count,
    charsPerSlot = getCurrentDisciplineCols(disc),
    layoutOrGroup = getStandardLayoutForRows(getCurrentDisciplineRows(disc)),
    refDims = null
  ) {
    if (disc === 'cards') {
      return buildCardsStandardSlots(count, charsPerSlot, refDims);
    }
    if (layoutOrGroup === 'stack2' || layoutOrGroup === 'stack3') {
      return buildStackedGridSlots(count, charsPerSlot, layoutOrGroup === 'stack2' ? 2 : 3, refDims);
    }
    return buildCompactRowSlots(count, charsPerSlot, refDims);
  }

  function computeStandardMobileFontSize(
    disc,
    count,
    charsPerSlot,
    layoutOrGroup,
    boardW,
    boardH,
    baseFs,
    opts = {}
  ) {
    const targetCols =
      Number.isInteger(opts?.fixedMaxCols) && opts.fixedMaxCols >= 1
        ? opts.fixedMaxCols
        : getUniformGridMetrics(charsPerSlot, { fontSize: baseFs }).maxCols;
    let effectiveFs = Math.max(10, Math.min(baseFs, 36));
    const isStacked =
      layoutOrGroup === 'stack2' || layoutOrGroup === 'stack3';
    const rowsPerStack = layoutOrGroup === 'stack2' ? 2 : 3;

    while (effectiveFs > 8) {
      const neededW =
        targetCols * (charsPerSlot * 0.62 * effectiveFs) +
        Math.max(0, targetCols - 1) * (0.45 * effectiveFs);
      let neededH;
      if (isStacked) {
        const stackRows = Math.ceil(count / targetCols);
        neededH = stackRows * (rowsPerStack * (1.12 * effectiveFs) + Math.max(6, 0.55 * effectiveFs));
      } else {
        const rows = Math.ceil(count / targetCols);
        neededH = rows * (1.28 * effectiveFs + Math.max(5, 0.4 * effectiveFs));
      }
      if (neededW <= boardW * 0.92 && neededH <= boardH * 0.94) break;
      effectiveFs = Math.max(8, effectiveFs - 1);
    }
    return effectiveFs;
  }

  function getMobileTrainingMaxCols(disc, count, charsPerSlot, layoutOrGroup, baseFs) {
    const { refW, refH } = getStageReferenceDimensions();
    const trainFs = computeStandardMobileFontSize(
      disc,
      count,
      charsPerSlot,
      layoutOrGroup,
      refW,
      refH,
      baseFs
    );
    return getUniformGridMetrics(charsPerSlot, { refW, refH, fontSize: trainFs }).maxCols;
  }

  function getDecimalSlotAlignMissingChars(
    itemLen,
    slotObj,
    baseSize = getCurrentCharsPerItem(),
    disc = config.discipline
  ) {
    if (disc === 'cards') return 0;
    if (baseSize <= 1) return 0;
    if (itemLen <= 0 || itemLen >= baseSize) return 0;
    if (slotObj && Number.isInteger(slotObj.size) && slotObj.size < baseSize) return 0;
    return baseSize - itemLen;
  }

  function getSlotDisplayMatrix(
    pos,
    disc = config.discipline,
    fallbackCols = getCurrentDisciplineCols(disc),
    fallbackRows = getCurrentDisciplineRows(disc)
  ) {
    const shape = getBinarySlotShape(pos, fallbackCols, fallbackRows);
    return { cols: shape.cols, rows: shape.rows };
  }

  function packCardsForSlots(items, slots) {
    const sizes = getActiveFreeSlotSizes(slots, items.length, config.cardGrouping);
    const out = [];
    let cursor = 0;
    for (let i = 0; i < sizes.length && cursor < items.length; i++) {
      const take = Math.max(1, sizes[i] || 1);
      out.push(items.slice(cursor, cursor + take).join(' '));
      cursor += take;
    }
    while (cursor < items.length) {
      const grp = Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
      out.push(items.slice(cursor, cursor + grp).join(' '));
      cursor += grp;
    }
    return out;
  }

  function getCardsSequenceDisplayLayout(items, { baseFs, refDims } = {}) {
    const list = Array.isArray(items) ? items : [];
    const isPanelLayout = isFreeModeActive();
    const measuredRef = refDims || getStageReferenceDimensions();
    let standard = null;
    let slots = null;

    if (isPanelLayout) {
      slots = getWorkingFreeSlots('cards');
    } else {
      standard = getCardsStandardLayoutForViewport(list.length, baseFs, measuredRef);
      slots = standard.slots;
    }

    const targetWidth = isMobileViewport()
      ? Math.min(760, Math.max(220, measuredRef.refW - 24))
      : Math.max(220, measuredRef.refW);
    let trainingFontSize = standard?.fontSize || getEffectiveFontSize(config.fontSize, true);
    let trainingFrameWidth = measuredRef.refW;
    if (isPanelLayout && !isMobileViewport()) {
      const frame = getDesktopFreeFrameMetrics(measuredRef.refW, measuredRef.refH, config.fontSize);
      trainingFontSize = frame.fontSize;
      trainingFrameWidth = frame.frameW;
    }
    const displayFontSize = Math.max(8, trainingFontSize * Math.min(1, targetWidth / Math.max(1, trainingFrameWidth)));

    if (!Array.isArray(slots) || slots.length === 0) {
      return {
        isPanelLayout,
        groupSize: Math.max(1, Math.min(4, Number(config.cardGrouping) || 2)),
        groups: [],
        slots: [],
        standard,
        refDims: measuredRef,
        displayFontSize,
        panelAspect: isMobileViewport()
          ? measuredRef.refW / measuredRef.refH
          : DESKTOP_FREE_REF_W / DESKTOP_FREE_REF_H
      };
    }

    const groups = packCardsForSlots(list, slots)
      .map((group) => group.trim().split(/\s+/).filter(Boolean))
      .filter((group) => group.length > 0);

    return {
      isPanelLayout,
      groupSize: Math.max(1, Math.min(4, Number(config.cardGrouping) || 2)),
      groups,
      slots: slots.slice(0, groups.length),
      standard,
      refDims: measuredRef,
      displayFontSize,
      panelAspect: isMobileViewport()
        ? measuredRef.refW / measuredRef.refH
        : DESKTOP_FREE_REF_W / DESKTOP_FREE_REF_H
    };
  }

  function formatSlotContentHTML(
    text,
    pos,
    disc = config.discipline,
    fallbackCols = getCurrentDisciplineCols(disc),
    fallbackRows = getCurrentDisciplineRows(disc)
  ) {
    if (disc === 'cards') {
      const tokens = String(text || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const plannedCols = Math.max(
        tokens.length || 1,
        Number.isInteger(pos?.size) ? pos.size : Number(fallbackCols) || 1
      );
      const html = tokens.map((cid) => formatCardTokenHTML(cid, config.cardColorMode)).join('');
      return {
        html: `<span class="cards-slot-group" style="--cards-group-size:${plannedCols};">${html}</span>`,
        isMatrix: false,
        cols: plannedCols,
        rows: 1
      };
    }
    const mat = getSlotDisplayMatrix(pos, disc, fallbackCols, fallbackRows);
    if (mat.rows <= 1) {
      return { html: escapeHtml(text), isMatrix: false, cols: mat.cols, rows: 1 };
    }
    const actualRows = Math.max(1, Math.min(mat.rows, Math.ceil(text.length / Math.max(1, mat.cols))));
    let rowsHtml = '';
    for (let r = 0; r < actualRows; r++) {
      const slice = text.slice(r * mat.cols, (r + 1) * mat.cols);
      if (slice.length > 0) {
        rowsHtml += `<span class="slot-matrix-row">${escapeHtml(slice)}</span>`;
      }
    }
    return {
      html: `<span class="slot-matrix" style="--matrix-cols:${mat.cols};">${rowsHtml}</span>`,
      isMatrix: true,
      cols: mat.cols,
      rows: actualRows
    };
  }

  function buildPositionedItemsHTML(items, slots) {
    const safeCoords = [];
    const baseSize = getCurrentCharsPerItem();
    const baseRows = getCurrentDisciplineRows(config.discipline);
    const totalChars = items.reduce((a, s) => a + s.length, 0);
    const legacyFlat =
      isFreeModeActive() &&
      isLegacyFlatBinarySlots(slots, totalChars, baseSize, baseRows);
    const effRows = legacyFlat ? 1 : baseRows;
    const html = items
      .map((text, idx) => {
        const pos = slots[idx];
        const safeX = roundCoord(Math.max(0, Math.min(100, Number(pos?.x) || 0)));
        const safeY = roundCoord(Math.max(0, Math.min(100, Number(pos?.y) || 0)));
        const coord = { x: safeX, y: safeY };
        if (pos && Number.isInteger(pos.size)) coord.size = pos.size;
        const formatted = formatSlotContentHTML(text, pos, config.discipline, baseSize, effRows);
        if (formatted.isMatrix) {
          coord.cols = formatted.cols;
          coord.rows = formatted.rows;
        }
        safeCoords.push(coord);
        const missing = formatted.isMatrix || config.discipline === 'cards'
          ? 0
          : getDecimalSlotAlignMissingChars(text.length, pos, baseSize);
        const alignStyle = missing > 0 ? ` --slot-align-missing:${missing};` : '';
        const extraClass = formatted.isMatrix ? ' is-matrix' : '';
        return `<div class="free-item${extraClass}" style="left:${safeX}%; top:${safeY}%;${alignStyle}">${formatted.html}</div>`;
      })
      .join('');
    return { html, safeCoords };
  }

  function renderLinearRowChunksHTML(items, charsPerSlot = getCurrentCharsPerItem()) {
    const { maxCols } = getUniformGridMetrics(charsPerSlot);
    let html = '';
    for (let i = 0; i < items.length; i += maxCols) {
      const rowItems = items.slice(i, i + maxCols);
      html += `<div class="seq-row">${rowItems.map((chunk) => `<span class="chunk">${escapeHtml(chunk)}</span>`).join('')}</div>`;
    }
    return html;
  }

  function ensureSlotsLength(slots, neededCount) {
    const freshLayout = buildStandardSlots(
      config.discipline,
      neededCount,
      undefined,
      undefined,
      getEditorStandardRefDims(neededCount)
    );
    if (!Array.isArray(slots) || slots.length === 0) {
      return freshLayout;
    }
    if (slots.length < neededCount) {
      for (let i = slots.length; i < neededCount; i++) {
        slots.push(freshLayout[i]);
      }
    }
    return slots;
  }

  function ensurePanelSlots(panel, neededCount) {
    panel.slots = ensureSlotsLength(panel.slots, neededCount);
    return panel.slots.slice(0, neededCount);
  }

  function getEditorTargetSlots() {
    const disc = config.discipline;
    const count = getSlotCountForCurrentConfig();
    if (!config.freeDraftSlotsByDiscipline) {
      config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
    }
    let working = config.freeDraftSlotsByDiscipline[disc];
    if (!Array.isArray(working) || working.length === 0) {
      const activePanel = getActivePanel(disc);
      if (activePanel && Array.isArray(activePanel.slots) && activePanel.slots.length > 0) {
        working = cloneSlots(activePanel.slots);
      } else {
        working = buildStandardSlots(disc, count, undefined, undefined, getEditorStandardRefDims(count));
      }
      config.freeDraftSlotsByDiscipline[disc] = working;
    }
    config.freeDraftSlotsByDiscipline[disc] = ensureSlotsLength(working, count);
    return config.freeDraftSlotsByDiscipline[disc];
  }

  function setEditorTargetSlots(newSlots, { markDirty = true } = {}) {
    const disc = config.discipline;
    if (!config.freeDraftSlotsByDiscipline) {
      config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
    }
    if (markDirty && runtime.phase === 'EDITOR') {
      runtime.editorDirty = true;
    }
    config.freeDraftSlotsByDiscipline[disc] = cloneSlots(newSlots);
    syncActivePanelMatch(disc);
    persistConfig();
    updateEditorPanelHeaderUI();
    if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden') && !runtime.renamingPanelId) {
      renderPanelsPopover();
    }
  }

  // --- GENERADORES ALEATORIOS Y VISTA PREVIA ---
  function getActiveBinaryPool() {
    return config.allowedBinariesByBits[getCurrentBinaryGroupSize()] || [];
  }

  function getActiveHexPool() {
    return Array.isArray(config.allowedHex) ? config.allowedHex : [...HEX_DIGITS];
  }

  function cryptoRandomInt(max) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  }

  function chunkBinarySequence(seq) {
    if (isFreeModeActive()) {
      const slotSizes = getBinaryFreeSlotSizes(getRawFreeSlots('binaries'), seq.length);
      const items = [];
      let pos = 0;
      slotSizes.forEach((len) => {
        if (pos < seq.length) {
          items.push(seq.slice(pos, pos + len));
          pos += len;
        }
      });
      return items;
    }
    const chunkSize = getCurrentBinaryGroupSize() * getCurrentBinaryRows();
    const items = [];
    for (let i = 0; i < seq.length; i += chunkSize) {
      items.push(seq.slice(i, i + chunkSize));
    }
    return items;
  }

  function chunkDecimalSequence(seq) {
    if (isFreeModeActive()) {
      const slotSizes = getDecimalFreeSlotSizes(getRawFreeSlots('decimals'), seq.length);
      const items = [];
      let pos = 0;
      slotSizes.forEach((len) => {
        if (pos < seq.length) {
          items.push(seq.slice(pos, pos + len));
          pos += len;
        }
      });
      return items;
    }
    const chunkSize = getCurrentDecimalGroupSize() * getCurrentDecimalRows();
    const items = [];
    for (let i = 0; i < seq.length; i += chunkSize) {
      items.push(seq.slice(i, i + chunkSize));
    }
    return items;
  }

  function chunkHexSequence(seq) {
    if (isFreeModeActive()) {
      const slotSizes = getHexFreeSlotSizes(getRawFreeSlots('hex'), seq.length);
      const items = [];
      let pos = 0;
      slotSizes.forEach((len) => {
        if (pos < seq.length) {
          items.push(seq.slice(pos, pos + len));
          pos += len;
        }
      });
      return items;
    }
    const chunkSize = getCurrentHexGroupSize() * getCurrentHexRows();
    const items = [];
    for (let i = 0; i < seq.length; i += chunkSize) {
      items.push(seq.slice(i, i + chunkSize));
    }
    return items;
  }

  function getActiveCardsPool() {
    const ordered = getOrderedCards52();
    if (!Array.isArray(config.allowedCards)) return ordered;
    const allowedSet = new Set(config.allowedCards);
    return ordered.filter((c) => allowedSet.has(c));
  }

  function buildCardsClusteredHTML(
    items,
    groupSize = config.cardGrouping,
    colorMode = config.cardColorMode
  ) {
    const size = Math.max(1, Math.min(4, Number(groupSize) || 2));
    let html = '';
    for (let i = 0; i < items.length; i += size) {
      let inner = '';
      for (let g = 0; g < size && i + g < items.length; g++) {
        inner += formatCardTokenHTML(items[i + g], colorMode);
      }
      html += `<span class="card-group-pill">${inner}</span>`;
    }
    return html;
  }

  function computeCardsStageFontSize(count, groupSize, boardW, boardH, baseFs) {
    const mobile = isMobileViewport();
    const safeW = Math.max(220, boardW || (mobile ? 320 : 760));
    const safeH = Math.max(160, boardH || (mobile ? 360 : 480));
    const maxFs = mobile ? Math.min(34, baseFs * 0.56) : Math.min(54, baseFs * 0.85);
    const minFs = mobile ? 14 : 18;
    let fs = Math.max(minFs, maxFs);
    const groups = Math.max(1, Math.ceil(count / Math.max(1, groupSize)));
    const colsGuess = Math.max(1, Math.min(groups, mobile ? 2 : Math.min(5, Math.ceil(Math.sqrt(groups * 1.4)))));
    const rowsGuess = Math.ceil(groups / colsGuess);
    while (fs > minFs) {
      const estRowH = fs * 1.9;
      if (rowsGuess * estRowH <= safeH * 0.88 && colsGuess * groupSize * fs * 2.2 <= safeW * 1.35) {
        break;
      }
      fs = Math.max(minFs, fs - 2);
    }
    return Math.round(fs * 10) / 10;
  }

  function generateRoundData() {
    if (config.discipline === 'cards') {
      const pool = getActiveCardsPool();
      if (pool.length === 0) return { items: [], fullSequence: '' };
      const count = Math.max(1, Math.min(208, Number(config.cardCount) || 12));
      const items = [];
      if (config.cardNoRepeat) {
        const bag = [...pool];
        for (let i = bag.length - 1; i > 0; i--) {
          const j = cryptoRandomInt(i + 1);
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        for (let i = 0; i < count && i < bag.length; i++) {
          items.push(bag[i]);
        }
      } else {
        for (let i = 0; i < count; i++) {
          items.push(pool[cryptoRandomInt(pool.length)]);
        }
      }
      return { items, fullSequence: items.join(' ') };
    }

    if (config.discipline === 'decimals') {
      const cols = getCurrentDecimalGroupSize();
      const rows = getCurrentDecimalRows();
      const chunkSize = cols * rows;
      const customGroups = getCustomDecimalGroupPool(cols, rows);
      const freeSlots = isFreeModeActive() ? getRawFreeSlots('decimals') : null;
      const hasIgnore = Array.isArray(freeSlots) && freeSlots.some((s) => s?.ignoreFilter === true);

      if (hasIgnore) {
        const slotSizes = getDecimalFreeSlotSizes(freeSlots, config.decimalLength);
        const items = [];
        let fullSequence = '';
        slotSizes.forEach((len, idx) => {
          let part = '';
          if (freeSlots[idx]?.ignoreFilter === true) {
            for (let i = 0; i < len; i++) {
              part += String(cryptoRandomInt(10));
            }
          } else if (customGroups !== null) {
            while (part.length < len) {
              part += customGroups[cryptoRandomInt(customGroups.length)];
            }
            part = part.slice(0, len);
          } else {
            const pool = config.allowedDecimals;
            for (let i = 0; i < len; i++) {
              part += String(pool[cryptoRandomInt(pool.length)]);
            }
          }
          items.push(part);
          fullSequence += part;
        });
        return { items, fullSequence };
      }

      let seq = '';

      if (customGroups !== null) {
        const neededGroups = Math.ceil(config.decimalLength / chunkSize);
        for (let i = 0; i < neededGroups; i++) {
          seq += customGroups[cryptoRandomInt(customGroups.length)];
        }
        seq = seq.slice(0, config.decimalLength);
      } else {
        const pool = config.allowedDecimals;
        for (let i = 0; i < config.decimalLength; i++) {
          seq += pool[cryptoRandomInt(pool.length)];
        }
      }

      return { items: chunkDecimalSequence(seq), fullSequence: seq };
    }

    if (config.discipline === 'hex') {
      const cols = getCurrentHexGroupSize();
      const rows = getCurrentHexRows();
      const chunkSize = cols * rows;
      const customGroups = getCustomHexGroupPool(cols, rows);
      const freeSlots = isFreeModeActive() ? getRawFreeSlots('hex') : null;
      const hasIgnore = Array.isArray(freeSlots) && freeSlots.some((s) => s?.ignoreFilter === true);

      if (hasIgnore) {
        const slotSizes = getHexFreeSlotSizes(freeSlots, config.hexLength);
        const items = [];
        let fullSequence = '';
        slotSizes.forEach((len, idx) => {
          let part = '';
          if (freeSlots[idx]?.ignoreFilter === true) {
            for (let i = 0; i < len; i++) {
              part += HEX_DIGITS[cryptoRandomInt(16)];
            }
          } else if (customGroups !== null) {
            while (part.length < len) {
              part += customGroups[cryptoRandomInt(customGroups.length)];
            }
            part = part.slice(0, len);
          } else {
            const pool = getActiveHexPool();
            for (let i = 0; i < len; i++) {
              part += pool[cryptoRandomInt(pool.length)];
            }
          }
          items.push(part);
          fullSequence += part;
        });
        return { items, fullSequence };
      }

      let seq = '';
      if (customGroups !== null) {
        const neededGroups = Math.ceil(config.hexLength / chunkSize);
        for (let i = 0; i < neededGroups; i++) {
          seq += customGroups[cryptoRandomInt(customGroups.length)];
        }
        seq = seq.slice(0, config.hexLength);
      } else {
        const pool = getActiveHexPool();
        for (let i = 0; i < config.hexLength; i++) {
          seq += pool[cryptoRandomInt(pool.length)];
        }
      }
      return { items: chunkHexSequence(seq), fullSequence: seq };
    }

    const chunkSize = getCurrentBinaryGroupSize();
    const rows = getCurrentBinaryRows();
    const customGroups = getCustomBinaryGroupPool(chunkSize, rows);
    const freeSlots = isFreeModeActive() ? getRawFreeSlots('binaries') : null;
    const hasIgnore = Array.isArray(freeSlots) && freeSlots.some((s) => s?.ignoreFilter === true);

    if (hasIgnore) {
      const slotSizes = getBinaryFreeSlotSizes(freeSlots, config.binaryLength);
      const items = [];
      let fullSequence = '';
      slotSizes.forEach((len, idx) => {
        let part = '';
        if (freeSlots[idx]?.ignoreFilter === true) {
          for (let i = 0; i < len; i++) {
            part += String(cryptoRandomInt(2));
          }
        } else if (customGroups !== null) {
          while (part.length < len) {
            part += customGroups[cryptoRandomInt(customGroups.length)];
          }
          part = part.slice(0, len);
        } else {
          const pool = getActiveBinaryPool();
          while (part.length < len) {
            part += pool[cryptoRandomInt(pool.length)];
          }
          part = part.slice(0, len);
        }
        items.push(part);
        fullSequence += part;
      });
      return { items, fullSequence };
    }

    if (customGroups !== null) {
      const neededGroups = Math.ceil(config.binaryLength / (chunkSize * rows));
      let seq = '';
      for (let i = 0; i < neededGroups; i++) {
        seq += customGroups[cryptoRandomInt(customGroups.length)];
      }
      seq = seq.slice(0, config.binaryLength);
      return { items: chunkBinarySequence(seq), fullSequence: seq };
    }
    const pool = getActiveBinaryPool();
    const neededGroups = Math.ceil(config.binaryLength / chunkSize);
    let seq = '';
    for (let i = 0; i < neededGroups; i++) {
      seq += pool[cryptoRandomInt(pool.length)];
    }
    seq = seq.slice(0, config.binaryLength);
    return { items: chunkBinarySequence(seq), fullSequence: seq };
  }

  function generatePreviewItems() {
    if (config.discipline === 'cards') {
      const pool = getActiveCardsPool();
      if (pool.length === 0) return [];
      const count = Math.max(1, Math.min(208, Number(config.cardCount) || 12));
      const target = config.cardNoRepeat ? Math.min(count, pool.length) : count;
      const items = [];
      for (let i = 0; i < target; i++) {
        items.push(pool[i % pool.length]);
      }
      return items;
    }

    if (config.discipline === 'decimals') {
      const cols = getCurrentDecimalGroupSize();
      const rows = getCurrentDecimalRows();
      const chunkSize = cols * rows;
      const customGroups = getCustomDecimalGroupPool(cols, rows);
      const freeSlots = isFreeModeActive() ? getRawFreeSlots('decimals') : null;
      const hasIgnore = Array.isArray(freeSlots) && freeSlots.some((s) => s?.ignoreFilter === true);

      if (hasIgnore) {
        const slotSizes = getDecimalFreeSlotSizes(freeSlots, config.decimalLength);
        const pool = config.allowedDecimals;
        let cursor = 0;
        return slotSizes
          .map((len, idx) => {
            let part = '';
            if (freeSlots[idx]?.ignoreFilter === true) {
              for (let i = 0; i < len; i++) {
                part += String((cursor + i) % 10);
              }
              cursor += len;
            } else if (customGroups !== null && customGroups.length > 0) {
              while (part.length < len) {
                part += customGroups[cursor % customGroups.length];
                cursor++;
              }
              part = part.slice(0, len);
            } else if (pool.length > 0) {
              for (let i = 0; i < len; i++) {
                part += String(pool[(cursor + i) % pool.length]);
              }
              cursor += len;
            }
            return part;
          })
          .filter((p) => p.length > 0);
      }

      let seq = '';

      if (customGroups !== null) {
        if (customGroups.length === 0) return [];
        const neededGroups = Math.ceil(config.decimalLength / chunkSize);
        for (let i = 0; i < neededGroups; i++) {
          seq += customGroups[i % customGroups.length];
        }
        seq = seq.slice(0, config.decimalLength);
      } else {
        const pool = config.allowedDecimals;
        if (pool.length === 0) return [];
        for (let i = 0; i < config.decimalLength; i++) {
          seq += pool[i % pool.length];
        }
      }

      return chunkDecimalSequence(seq);
    }

    if (config.discipline === 'hex') {
      const cols = getCurrentHexGroupSize();
      const rows = getCurrentHexRows();
      const chunkSize = cols * rows;
      const customGroups = getCustomHexGroupPool(cols, rows);
      const freeSlots = isFreeModeActive() ? getRawFreeSlots('hex') : null;
      const hasIgnore = Array.isArray(freeSlots) && freeSlots.some((s) => s?.ignoreFilter === true);

      if (hasIgnore) {
        const slotSizes = getHexFreeSlotSizes(freeSlots, config.hexLength);
        const pool = getActiveHexPool();
        let cursor = 0;
        return slotSizes
          .map((len, idx) => {
            let part = '';
            if (freeSlots[idx]?.ignoreFilter === true) {
              for (let i = 0; i < len; i++) {
                part += HEX_DIGITS[(cursor + i) % 16];
              }
              cursor += len;
            } else if (customGroups !== null && customGroups.length > 0) {
              while (part.length < len) {
                part += customGroups[cursor % customGroups.length];
                cursor++;
              }
              part = part.slice(0, len);
            } else if (pool.length > 0) {
              for (let i = 0; i < len; i++) {
                part += pool[(cursor + i) % pool.length];
              }
              cursor += len;
            }
            return part;
          })
          .filter((p) => p.length > 0);
      }

      let seq = '';
      if (customGroups !== null) {
        if (customGroups.length === 0) return [];
        const neededGroups = Math.ceil(config.hexLength / chunkSize);
        for (let i = 0; i < neededGroups; i++) {
          seq += customGroups[i % customGroups.length];
        }
        seq = seq.slice(0, config.hexLength);
      } else {
        const pool = getActiveHexPool();
        if (pool.length === 0) return [];
        for (let i = 0; i < config.hexLength; i++) {
          seq += pool[i % pool.length];
        }
      }
      return chunkHexSequence(seq);
    }

    const chunkSize = getCurrentBinaryGroupSize();
    const rows = getCurrentBinaryRows();
    const customGroups = getCustomBinaryGroupPool(chunkSize, rows);
    const freeSlots = isFreeModeActive() ? getRawFreeSlots('binaries') : null;
    const hasIgnore = Array.isArray(freeSlots) && freeSlots.some((s) => s?.ignoreFilter === true);

    if (hasIgnore) {
      const slotSizes = getBinaryFreeSlotSizes(freeSlots, config.binaryLength);
      const pool = getActiveBinaryPool();
      let cursor = 0;
      return slotSizes
        .map((len, idx) => {
          let part = '';
          if (freeSlots[idx]?.ignoreFilter === true) {
            for (let i = 0; i < len; i++) {
              part += String((idx + i) % 2);
            }
          } else if (customGroups !== null && customGroups.length > 0) {
            while (part.length < len) {
              part += customGroups[cursor % customGroups.length];
              cursor++;
            }
            part = part.slice(0, len);
          } else if (pool.length > 0) {
            while (part.length < len) {
              part += pool[cursor % pool.length];
              cursor++;
            }
            part = part.slice(0, len);
          }
          return part;
        })
        .filter((p) => p.length > 0);
    }

    if (customGroups !== null) {
      if (customGroups.length === 0) return [];
      const neededGroups = Math.ceil(config.binaryLength / (chunkSize * rows));
      let seq = '';
      for (let i = 0; i < neededGroups; i++) {
        seq += customGroups[i % customGroups.length];
      }
      seq = seq.slice(0, config.binaryLength);
      return chunkBinarySequence(seq);
    }
    const pool = getActiveBinaryPool();
    if (pool.length === 0) return [];
    const neededGroups = Math.ceil(config.binaryLength / chunkSize);
    let seq = '';
    for (let i = 0; i < neededGroups; i++) {
      seq += pool[i % pool.length];
    }
    seq = seq.slice(0, config.binaryLength);
    return chunkBinarySequence(seq);
  }

  const EYE_OPEN_SVG =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/></svg>';
  const EYE_CLOSED_SVG =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10c2.5 4 5.5 5.5 9 5.5s6.5-1.5 9-5.5"/><line x1="12" y1="15.5" x2="12" y2="18.5"/><line x1="7.5" y1="14.2" x2="6" y2="17"/><line x1="16.5" y1="14.2" x2="18" y2="17"/></svg>';

  function updatePreviewToggleUI() {
    const isVisible = Boolean(config.showPreview);
    if (els.idlePreviewWrap) {
      els.idlePreviewWrap.classList.toggle('preview-hidden', !isVisible);
    }
    if (els.btnTogglePreview) {
      els.btnTogglePreview.classList.toggle('active', isVisible);
      els.btnTogglePreview.innerHTML = isVisible ? EYE_OPEN_SVG : EYE_CLOSED_SVG;
      const label = isVisible ? 'Ocultar vista previa' : 'Mostrar vista previa';
      els.btnTogglePreview.title = label;
      els.btnTogglePreview.setAttribute('aria-label', label);
    }
  }

  const PREVIEW_CACHE_KEY = 'speed_memory_preview_v2';

  function writePreviewCache(snapshot) {
    try {
      localStorage.setItem(PREVIEW_CACHE_KEY, JSON.stringify(snapshot));
    } catch {}
  }

  function renderIdlePreview() {
    updatePreviewToggleUI();
    const box = els.idlePreviewBox;
    if (!box || !config.showPreview) return;

    const setPreviewHtml = (html, snapshot) => {
      box.innerHTML = html;
      if (snapshot) writePreviewCache(snapshot);
    };

    if (isFreeModeActive() && !getWorkingFreeSlots()) {
      const msg = 'Sin configuración personalizada de panel';
      setPreviewHtml(`<span class="idle-preview-empty">${msg}</span>`, {
        type: 'empty',
        text: msg
      });
      return;
    }

    const items = generatePreviewItems();
    if (items.length === 0) {
      const msg = 'Sin elementos seleccionados';
      setPreviewHtml(`<span class="idle-preview-empty">${msg}</span>`, {
        type: 'empty',
        text: msg
      });
      return;
    }

    if (config.discipline === 'cards' && !isFreeModeActive()) {
      const boxWidth = box.clientWidth || 440;
      const boxHeight = box.clientHeight || Math.round(boxWidth / CANVAS_ASPECT_RATIO);
      const { refW, refH } = getStageReferenceDimensions();
      const previewScale = Math.min(boxWidth / refW, boxHeight / refH);
      const baseFs = getEffectiveFontSize(config.fontSize, false);
      const std = getCardsStandardLayoutForViewport(items.length, baseFs, { refW, refH });
      const scaledSize = Math.max(6, Math.round(std.fontSize * previewScale * 10) / 10);
      const renderItems = packCardsForSlots(items, std.slots);
      const { html: htmlItems, safeCoords } = buildPositionedItemsHTML(renderItems, std.slots);
      const frameStyle = isMobileViewport()
        ? `width:${Math.round(refW * previewScale)}px;height:${Math.round(refH * previewScale)}px;`
        : '';
      const frameClass = isMobileViewport() ? 'idle-preview-free is-proportional-frame' : 'idle-preview-free';
      setPreviewHtml(
        `<div class="${frameClass}" style="${frameStyle}font-size:${scaledSize}px;">${htmlItems}</div>`,
        {
          type: 'free',
          disc: 'cards',
          colorMode: Number(config.cardColorMode) === 2 ? 2 : 4,
          scaledSize,
          items: renderItems,
          slots: safeCoords
        }
      );
      return;
    }

    const boxWidth = box.clientWidth || 440;
    const boxHeight = box.clientHeight || Math.round(boxWidth / CANVAS_ASPECT_RATIO);
    const freeActive = isFreeModeActive();
    const charsPerItem = getCurrentCharsPerItem();
    const layoutOrGroup = getCurrentDisciplineLayout();
    let scaledSize;
    let slots;
    let renderItems = items;
    if (freeActive && !isMobileViewport()) {
      slots = getWorkingFreeSlots(config.discipline, config.discipline === 'cards' ? undefined : items.length);
      if (config.discipline === 'cards' && slots) {
        renderItems = packCardsForSlots(items, slots);
        slots = slots.slice(0, renderItems.length);
      }
      scaledSize = getDesktopFreeFrameMetrics(boxWidth, boxHeight, config.fontSize, {
        slotCount: renderItems.length
      }).fontSize;
    } else if (freeActive) {
      const { refW, refH } = getStageReferenceDimensions();
      const previewScale = Math.min(boxWidth / refW, boxHeight / refH);
      const effectiveBase = getEffectiveFontSize(config.fontSize, true);
      scaledSize = Math.max(7, Math.round(effectiveBase * previewScale * 10) / 10);
      slots = getWorkingFreeSlots(config.discipline, config.discipline === 'cards' ? undefined : items.length);
      if (config.discipline === 'cards' && slots) {
        renderItems = packCardsForSlots(items, slots);
        slots = slots.slice(0, renderItems.length);
      }
    } else {
      const { refW, refH } = getStageReferenceDimensions();
      const previewScale = Math.min(boxWidth / refW, boxHeight / refH);
      const baseFs = getEffectiveFontSize(config.fontSize, false);
      const fittedFs = !isMobileViewport()
        ? computeStandardDesktopFontSize(
            config.discipline,
            items.length,
            charsPerItem,
            layoutOrGroup,
            refW,
            refH,
            baseFs
          )
        : baseFs;
      scaledSize = Math.max(6, Math.round(fittedFs * previewScale * 10) / 10);
      slots = buildStandardSlots(config.discipline, items.length, charsPerItem, layoutOrGroup, {
        refW,
        refH,
        fontSize: fittedFs
      });
    }
    if (!slots) return;
    const { html: htmlItems, safeCoords } = buildPositionedItemsHTML(renderItems, slots);
    let previewFrameClass = 'idle-preview-free';
    let previewFrameStyle = '';
    if (isMobileViewport()) {
      const { refW, refH } = getStageReferenceDimensions();
      const pScale = Math.min(boxWidth / Math.max(1, refW), boxHeight / Math.max(1, refH));
      previewFrameClass = 'idle-preview-free is-proportional-frame';
      previewFrameStyle = `width:${Math.round(refW * pScale)}px;height:${Math.round(refH * pScale)}px;`;
    }
    setPreviewHtml(
      `<div class="${previewFrameClass}" style="${previewFrameStyle}font-size:${scaledSize}px;">${htmlItems}</div>`,
      {
        type: 'free',
        disc: config.discipline,
        colorMode: Number(config.cardColorMode) === 2 ? 2 : 4,
        scaledSize,
        items: renderItems,
        slots: safeCoords
      }
    );
    if (runtime.zenPinned) {
      renderZenGhostBoxes();
    }
  }

  // --- CONTROL DE VISTAS Y MODO ZEN ---
  function hasHistoryForCurrentMode() {
    if (config.mode === 'fast') return runtime.lastAttempt !== null;
    if (config.mode === 'casillero') {
      if (Array.isArray(runtime.casDrillHistory) && runtime.casDrillHistory.length > 0) {
        return true;
      }
      if (runtime.phase === 'CAS_DRILL' && runtime.casDrill?.stage === 'REVEAL') {
        return true;
      }
    }
    return false;
  }

  function updateHistoryButtonState() {
    const hasHistory = hasHistoryForCurrentMode();
    if (els.btnLastAttempt) els.btnLastAttempt.disabled = !hasHistory;
    if (els.lastAttemptDot) els.lastAttemptDot.classList.toggle('ready', hasHistory);
    updateMobileHistoryFab();
  }

  function updateMobileHistoryFab() {
    if (!els.btnMobileHistory) return;
    const supportsHistory = config.mode === 'fast' || config.mode === 'casillero';
    const hasHistory = hasHistoryForCurrentMode();
    const showCornerBtn =
      supportsHistory &&
      (runtime.phase === 'IDLE' || runtime.phase === 'HISTORY' || runtime.phase === 'CAS_DRILL');
    els.btnMobileHistory.classList.toggle('hidden', !showCornerBtn);
    els.btnMobileHistory.disabled = !hasHistory;
    els.btnMobileHistory.classList.toggle('active', runtime.phase === 'HISTORY');
    if (els.mobileLastAttemptDot) {
      els.mobileLastAttemptDot.classList.toggle('ready', hasHistory);
    }
  }

  function setView(viewKey) {
    Object.values(els.views).forEach((v) => v.classList.remove('active'));
    els.views[viewKey].classList.add('active');
    document.body.classList.toggle('editor-active', viewKey === 'EDITOR');
    if (viewKey !== 'RECALL') {
      runtime.recallSparseSnapshot = null;
      resetRecallSlotsUI();
    }
    els.btnLastAttempt.classList.toggle('active', viewKey === 'HISTORY');
    updateMobileHistoryFab();
    if (typeof syncMobileBackGuard === 'function') {
      setTimeout(syncMobileBackGuard, 0);
    }
  }

  function renderZenGhostBoxes() {
    const layer = els.zenGhostLayer;
    if (!layer) return;
    const show =
      !isMobileViewport() &&
      runtime.zenPinned &&
      !runtime.zenMarkHidden &&
      (runtime.phase === 'IDLE' || runtime.phase === 'PREWAIT');

    layer.classList.toggle('hidden', !show);
    if (!show) {
      layer.innerHTML = '';
      resetBoxFrameStyles(layer);
      return;
    }

    const freeActive = isFreeModeActive();
    if (freeActive && !getWorkingFreeSlots()) {
      layer.innerHTML = '';
      resetBoxFrameStyles(layer);
      return;
    }

    const items = generatePreviewItems();
    if (items.length === 0) {
      layer.innerHTML = '';
      resetBoxFrameStyles(layer);
      return;
    }

    let slots;
    if (freeActive) {
      applyMemorizeFreeFrame(layer, true, config.fontSize);
      slots = getWorkingFreeSlots(config.discipline, items.length);
    } else {
      applyMemorizeFreeFrame(layer, false, config.fontSize);
      const { refW, refH } = getStageReferenceDimensions();
      const charsPerItem = getCurrentCharsPerItem();
      const layoutOrGroup = getCurrentDisciplineLayout();
      const fittedFs = computeStandardDesktopFontSize(
        config.discipline,
        items.length,
        charsPerItem,
        layoutOrGroup,
        refW,
        refH,
        getEffectiveFontSize(config.fontSize, false)
      );
      layer.style.fontSize = `${fittedFs}px`;
      slots = buildStandardSlots(config.discipline, items.length, charsPerItem, layoutOrGroup, {
        refW,
        refH,
        fontSize: fittedFs
      });
    }
    if (!slots) {
      layer.innerHTML = '';
      return;
    }
    layer.innerHTML = buildPositionedItemsHTML(items, slots).html;
  }

  function initZenFocalMark() {
    els.stage.addEventListener('click', (e) => {
      if (!runtime.zenPinned || runtime.phase !== 'IDLE') return;
      if (e.target.closest('button, a, input, select, textarea')) return;
      runtime.zenMarkHidden = !runtime.zenMarkHidden;
      updateZenState();
    });
  }

  function updateEditorToggleButtons() {
    const decOpen = runtime.phase === 'EDITOR' && config.discipline === 'decimals';
    const binOpen = runtime.phase === 'EDITOR' && config.discipline === 'binaries';
    const hexOpen = runtime.phase === 'EDITOR' && config.discipline === 'hex';
    const cardsOpen = runtime.phase === 'EDITOR' && config.discipline === 'cards';

    if (els.btnOpenDecEditor) {
      els.btnOpenDecEditor.textContent = decOpen ? 'Cerrar panel' : 'Panel';
      els.btnOpenDecEditor.classList.toggle('active', decOpen);
      els.btnOpenDecEditor.classList.toggle('has-custom-filter', config.decimalGrouping === 'free');
    }

    if (els.btnOpenBinEditor) {
      els.btnOpenBinEditor.textContent = binOpen ? 'Cerrar panel' : 'Panel';
      els.btnOpenBinEditor.classList.toggle('active', binOpen);
      els.btnOpenBinEditor.classList.toggle('has-custom-filter', config.binaryGrouping === 'free');
    }

    if (els.btnOpenHexEditor) {
      els.btnOpenHexEditor.textContent = hexOpen ? 'Cerrar panel' : 'Panel';
      els.btnOpenHexEditor.classList.toggle('active', hexOpen);
      els.btnOpenHexEditor.classList.toggle('has-custom-filter', config.hexGrouping === 'free');
    }

    if (els.btnOpenCardsEditor) {
      els.btnOpenCardsEditor.textContent = cardsOpen ? 'Cerrar panel' : 'Panel';
      els.btnOpenCardsEditor.classList.toggle('active', cardsOpen);
      els.btnOpenCardsEditor.classList.toggle('has-custom-filter', Boolean(config.cardPanelFree));
    }
  }

  function updateZenState() {
    runtime.zenPinned = false;
    document.body.classList.remove('zen-active');
    if (els.btnToggleZen) {
      els.btnToggleZen.classList.remove('active');
      els.btnToggleZen.classList.add('hidden');
    }
    if (els.zenGhostLayer) els.zenGhostLayer.classList.add('hidden');
  }

  function flashEditorExitHint() {
    if (runtime.exitHintTimer) {
      clearTimeout(runtime.exitHintTimer);
    }
    els.btnCloseEditor.classList.add('hint-exit');
    runtime.exitHintTimer = setTimeout(() => {
      els.btnCloseEditor.classList.remove('hint-exit');
      runtime.exitHintTimer = null;
    }, 650);
  }

  function toggleZenPinned() {
    runtime.zenPinned = false;
    updateZenState();
  }

  function clearTimers() {
    if (runtime.rafId) {
      cancelAnimationFrame(runtime.rafId);
      runtime.rafId = null;
    }
  }

  function isTrainingPhase() {
    return (
      runtime.phase === 'PREWAIT' ||
      runtime.phase === 'MEMORIZE' ||
      runtime.phase === 'RECALL'
    );
  }

  function abortTrainingToIdle() {
    if (runtime.phase === 'CAS_DRILL') {
      runtime.casDrill = null;
      goToIdle();
      return;
    }
    if (!isTrainingPhase()) return;
    if (runtime.currentItems.length > 0) {
      saveLastAttemptSnapshot();
    }
    goToIdle();
  }

  function showWarning(msg) {
    if (!msg) {
      els.idleWarning.classList.add('hidden');
      els.idleWarning.textContent = '';
      return;
    }
    els.idleWarning.textContent = msg;
    els.idleWarning.classList.remove('hidden');
  }

  function applyTheme(instant = false, { deferMetaColor = false } = {}) {
    const isLight = config.theme === 'light';
    if (instant) {
      document.documentElement.classList.add('theme-switching');
    }

    if (isLight) {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    window.SpeedMemoryCardSuits?.refreshTheme?.();

    if (els.metaThemeColor && !deferMetaColor) {
      els.metaThemeColor.setAttribute('content', isLight ? '#eef2f6' : '#0b0f17');
    }

    try {
      localStorage.setItem('speed_memory_theme', config.theme);
    } catch {}

    if (els.btnToggleTheme) {
      els.btnToggleTheme.innerHTML = isLight ? MOON_ICON_SVG : SUN_ICON_SVG;
      const label = isLight ? 'Cambiar a modo noche' : 'Cambiar a modo día';
      els.btnToggleTheme.title = label;
      els.btnToggleTheme.setAttribute('aria-label', label);
    }

    if (instant) {
      void document.documentElement.offsetHeight;
      document.documentElement.classList.remove('theme-switching');
    }
  }

  // --- SINCRONIZACIÓN DE INTERFAZ ---
  function renderCardsSidebarPool() {
    if (!els.sectionCards) return;
    const ctx = getCardsGroupsContext();
    const activeSet = getActiveGroupSetForContext(ctx);
    const titles = {
      cards52: 'Cartas permitidas',
      ranks13: 'Números permitidos',
      ranks169: 'Números permitidos',
      suits4: 'Palos permitidos',
      suits16: 'Palos permitidos',
      suits64: 'Palos permitidos',
      suits256: 'Palos permitidos'
    };
    if (els.cardsPoolTitle) {
      els.cardsPoolTitle.textContent = titles[ctx.subKey] || 'Cartas permitidas';
    }

    const showSuits = ctx.subKey === 'cards52' || ctx.subKey.startsWith('suits');
    const showRanks = ctx.subKey === 'cards52' || ctx.subKey.startsWith('ranks');
    if (els.cardsSideSuitsWrap) els.cardsSideSuitsWrap.classList.toggle('hidden', !showSuits);
    if (els.cardsSideRanksWrap) els.cardsSideRanksWrap.classList.toggle('hidden', !showRanks);
    if (els.cardsSideSuitsLabel) {
      els.cardsSideSuitsLabel.classList.toggle('hidden', ctx.subKey !== 'cards52');
    }
    if (els.cardsSideRanksLabel) {
      els.cardsSideRanksLabel.classList.toggle('hidden', ctx.subKey !== 'cards52');
    }

    if (showSuits && els.cardsSuitsPool) {
      els.cardsSuitsPool.innerHTML = '';
      getOrderedCardSuits().forEach((s) => {
        const related = ctx.allGroups.filter((g) =>
          ctx.subKey === 'cards52' ? g.endsWith(s.id) : g.includes(s.id)
        );
        const present = related.filter((g) => activeSet.has(g));
        const isActive = present.length > 0;
        const isPartial = present.length > 0 && present.length < related.length;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `digit-toggle cards-suit-toggle${isActive ? ' active' : ''}${isPartial ? ' partial' : ''}`;
        btn.innerHTML = formatCardSuitTokenHTML(s.id, config.cardColorMode);
        btn.title = isPartial
          ? `${s.name} (personalizado en Ajustes)`
          : s.name;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          abortTrainingToIdle();
          const curSet = getActiveGroupSetForContext(ctx);
          const curPresent = related.filter((g) => curSet.has(g)).length;
          if (curPresent === related.length) {
            related.forEach((g) => curSet.delete(g));
          } else if (curPresent > 0) {
            related.forEach((g) => curSet.add(g));
          } else {
            if (ctx.subKey === 'cards52') {
              const activeRanks = new Set(
                CARD_RANKS.filter((r) => CARD_SUIT_IDS.some((sid) => curSet.has(r + sid)))
              );
              const targetRanks = activeRanks.size > 0 ? activeRanks : new Set(CARD_RANKS);
              CARD_RANKS.forEach((r) => {
                if (targetRanks.has(r)) curSet.add(r + s.id);
              });
            } else {
              related.forEach((g) => curSet.add(g));
            }
          }
          applyActiveGroupSetForContext(ctx, curSet);
          renderCardsSidebarPool();
          if (runtime.phase === 'GROUPS') renderGroupsView();
        });
        els.cardsSuitsPool.appendChild(btn);
      });
    }

    if (showRanks && els.cardsRanksPool) {
      els.cardsRanksPool.innerHTML = '';
      CARD_RANKS.forEach((r) => {
        const related = ctx.allGroups.filter((g) => {
          if (ctx.subKey === 'cards52') return g.slice(0, -1) === r;
          if (ctx.subKey === 'ranks13') return g === r;
          const parts = g.split('|');
          return parts[0] === r || parts[1] === r;
        });
        const present = related.filter((g) => activeSet.has(g));
        const isActive = present.length > 0;
        const isPartial = present.length > 0 && present.length < related.length;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `digit-toggle cards-rank-toggle${isActive ? ' active' : ''}${isPartial ? ' partial' : ''}`;
        btn.textContent = r;
        if (isPartial) {
          btn.title = `${r} (filtro personalizado en Ajustes)`;
        }
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          abortTrainingToIdle();
          const curSet = getActiveGroupSetForContext(ctx);
          const curPresent = related.filter((g) => curSet.has(g)).length;
          if (curPresent === related.length) {
            related.forEach((g) => curSet.delete(g));
          } else if (curPresent > 0) {
            related.forEach((g) => curSet.add(g));
          } else {
            if (ctx.subKey === 'cards52') {
              const activeSuits = new Set(
                CARD_SUIT_IDS.filter((sid) => CARD_RANKS.some((rk) => curSet.has(rk + sid)))
              );
              const targetSuits = activeSuits.size > 0 ? activeSuits : new Set(CARD_SUIT_IDS);
              CARD_SUIT_IDS.forEach((sid) => {
                if (targetSuits.has(sid)) curSet.add(r + sid);
              });
            } else {
              related.forEach((g) => curSet.add(g));
            }
          }
          applyActiveGroupSetForContext(ctx, curSet);
          renderCardsSidebarPool();
          if (runtime.phase === 'GROUPS') renderGroupsView();
        });
        els.cardsRanksPool.appendChild(btn);
      });
    }
  }

  function syncUI() {
    applyTheme();
    document.body.classList.toggle('casillero-mode', config.mode === 'casillero');
    const isDec = config.discipline === 'decimals';
    const isBin = config.discipline === 'binaries';
    const isHex = config.discipline === 'hex';
    const isCards = config.discipline === 'cards';
    const activeSlot = getActiveTimeSlot();

    els.tabs.forEach((btn) =>
      btn.classList.toggle(
        'active',
        isCards ? btn.dataset.discipline === 'cards' : btn.dataset.discipline === 'numbers'
      )
    );
    if (els.sectionNumberSystem) {
      els.sectionNumberSystem.classList.toggle('hidden', isCards);
    }
    if (els.numSysBtns) {
      els.numSysBtns.forEach((btn) =>
        btn.classList.toggle('active', !isCards && btn.dataset.numSys === config.discipline)
      );
    }
    if (els.sectionCardsTop) {
      els.sectionCardsTop.classList.toggle('hidden', !isCards);
    }
    els.modeBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.mode === config.mode)
    );
    els.presetTimeBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.time === activeSlot)
    );
    if (els.customTimeWrap) {
      els.customTimeWrap.classList.toggle('active', activeSlot === 'custom');
    }
    els.inputTime.value = config.duration;

    els.delayPresetBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.delay) === config.countdown)
    );
    if (els.customDelayWrap) {
      els.customDelayWrap.classList.toggle(
        'active',
        config.countdown !== 0 && config.countdown !== 1
      );
    }
    els.inputDelay.value = config.countdown;

    els.inputFontSize.value = config.fontSize;
    els.fontSizeVal.textContent = `${config.fontSize} px`;
    if (els.views.CAS_DRILL) {
      const scale = Math.max(0.35, Math.min(2.0, (Number(config.fontSize) || 64) / 64));
      els.views.CAS_DRILL.style.setProperty('--cas-font-scale', scale.toFixed(3));
    }

    els.sectionDecimals.classList.toggle('hidden', !isDec);
    els.sectionBinaries.classList.toggle('hidden', !isBin);
    if (els.sectionHex) {
      els.sectionHex.classList.toggle('hidden', !isHex);
    }
    if (els.sectionCards) {
      els.sectionCards.classList.toggle('hidden', !isCards);
    }

    if (!isBin && els.binGroupsPopover && !els.binGroupsPopover.classList.contains('hidden')) {
      closeBinGroupsPopover();
    }
    if (!isDec && !els.decGroupsPopover.classList.contains('hidden')) {
      closeDecGroupsPopover();
    }
    if (!isHex && els.hexGroupsPopover && !els.hexGroupsPopover.classList.contains('hidden')) {
      closeHexGroupsPopover();
    }

    // Decimales
    if (els.inputCasBlocks) els.inputCasBlocks.value = config.casDrillBlocks || 1;
    if (els.idleCasMeta && config.mode === 'casillero') {
      const poolLen = getCasDrillPool().length;
      const blocksCount = Math.max(1, Math.min(4, Number(config.casDrillBlocks) || 1));
      const blocksTxt = blocksCount > 1 ? ` · ${blocksCount} bloques` : '';
      els.idleCasMeta.textContent = `Grupo: ${poolLen}${blocksTxt}`;
    }
    els.inputDecLength.value = config.decimalLength;
    const decColsVal = getCurrentDecimalGroupSize();
    const decRowsVal = getCurrentDecimalRows();
    if (els.decColsBtns) {
      els.decColsBtns.forEach((btn) =>
        btn.classList.toggle('active', Number(btn.dataset.cols) === decColsVal)
      );
    }
    if (els.decRowsBtns) {
      els.decRowsBtns.forEach((btn) =>
        btn.classList.toggle('active', Number(btn.dataset.rows) === decRowsVal)
      );
    }
    renderDecimalPool();
    updateDecimalGroupsButtonState();
    if (runtime.phase === 'GROUPS') {
      renderGroupsView();
    }
    if (!els.presetsPopover.classList.contains('hidden') && !runtime.renamingPresetId) {
      renderPresetsPopover();
    }

    // Binarios
    if (els.inputBinLength) {
      els.inputBinLength.value = config.binaryLength;
    }
    if (els.mobileCountRailWrap) {
      els.mobileCountRailWrap.hidden = !isMobileViewport();
    }
    if (els.inputMobileEditorCount) {
      els.inputMobileEditorCount.min = '1';
      els.inputMobileEditorCount.max = isBin
        ? '504'
        : isCards
          ? config.cardNoRepeat
            ? '52'
            : '208'
          : '200';
      els.inputMobileEditorCount.value = isCards
        ? config.cardCount
        : isDec
          ? config.decimalLength
          : isHex
            ? config.hexLength
            : config.binaryLength;
      els.inputMobileEditorCount.setAttribute(
        'aria-label',
        isCards ? 'Cantidad de cartas' : 'Cantidad de dígitos'
      );
    }
    if (isCards) {
      if (els.cardColorBtns) {
        els.cardColorBtns.forEach((btn) =>
          btn.classList.toggle('active', Number(btn.dataset.cardColors) === Number(config.cardColorMode))
        );
      }
      if (els.cardStudyBtns) {
        els.cardStudyBtns.forEach((btn) =>
          btn.classList.toggle('active', btn.dataset.cardStudy === config.cardStudyTarget)
        );
      }
      if (els.cardsRepeatBtns) {
        const cardNoRepeat = Boolean(config.cardNoRepeat);
        els.cardsRepeatBtns.forEach((btn) => {
          const selected = (btn.dataset.cardsNoRepeat === 'true') === cardNoRepeat;
          btn.classList.toggle('active', selected);
          btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
      }
      if (els.cardsRepeatToggle) {
        els.cardsRepeatToggle.title = config.cardNoRepeat
          ? 'No se repiten cartas'
          : 'Se pueden repetir cartas';
      }
      if (els.inputCardsLength) {
        els.inputCardsLength.max = config.cardNoRepeat ? '52' : '208';
        if (config.cardNoRepeat && config.cardCount > 52) {
          config.cardCount = 52;
        }
        els.inputCardsLength.value = String(config.cardCount);
      }
      if (els.cardGroupBtns) {
        els.cardGroupBtns.forEach((btn) =>
          btn.classList.toggle('active', Number(btn.dataset.cardGroup) === Number(config.cardGrouping))
        );
      }
      updateCardsRecallMethodUI();
      renderCardsSidebarPool();
      updateCardsGroupsButtonState();
    }
    els.binColsBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.cols) === getCurrentBinaryGroupSize())
    );
    els.binRowsBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.rows) === getCurrentBinaryRows())
    );
    renderBinaryPool();
    updateBinaryGroupsButtonState();
    if (els.binGroupsPopover && !els.binGroupsPopover.classList.contains('hidden')) {
      renderBinGroupsPopover();
    }

    // Hexadecimal
    if (els.inputHexLength) {
      els.inputHexLength.value = config.hexLength;
    }
    if (els.hexColsBtns) {
      els.hexColsBtns.forEach((btn) =>
        btn.classList.toggle('active', Number(btn.dataset.cols) === getCurrentHexGroupSize())
      );
    }
    if (els.hexRowsBtns) {
      els.hexRowsBtns.forEach((btn) =>
        btn.classList.toggle('active', Number(btn.dataset.rows) === getCurrentHexRows())
      );
    }
    renderHexPool();
    updateHexGroupsButtonState();
    if (els.hexGroupsPopover && !els.hexGroupsPopover.classList.contains('hidden')) {
      renderHexGroupsPopover();
    }

    updateHistoryButtonState();

    renderHotkeySettings();
    syncHotkeyLabels();
    updateEditorToggleButtons();
    updateZenState();
    renderIdlePreview();

    if (runtime.phase === 'EDITOR') {
      renderEditor();
    }
  }

  function isDigitPartialInCustomMode(digit) {
    const cols = getCurrentDecimalGroupSize();
    const rows = getCurrentDecimalRows();
    const size = cols * rows;
    const customPool = getCustomDecimalGroupPool(cols, rows);
    if (customPool === null || size > 3) return false;
    const dStr = String(digit);
    if (!config.allowedDecimals.includes(digit)) return false;
    const allGroups = generateAllDecimalGroups(size);
    const totalWithDigit = allGroups.filter((g) => g.includes(dStr)).length;
    const presentCount = customPool.filter((g) => g.includes(dStr)).length;
    return presentCount > 0 && presentCount < totalWithDigit;
  }

  function renderDecimalPool() {
    const activeSet = new Set(config.allowedDecimals);
    els.decPoolContainer.innerHTML = '';

    for (let d = 0; d <= 9; d++) {
      const isActive = activeSet.has(d);
      const isPartial = isActive && isDigitPartialInCustomMode(d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `digit-toggle${isActive ? ' active' : ''}${isPartial ? ' partial' : ''}`;
      btn.textContent = d;
      if (isPartial) {
        btn.title = 'Dígito activo con filtro personalizado en Ajustes';
      }
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        abortTrainingToIdle();
        toggleDigitAndSyncGroups(d);
      });
      els.decPoolContainer.appendChild(btn);
    }
  }

  function toggleDigitAndSyncGroups(digit) {
    const dStr = String(digit);
    const digitSet = new Set(config.allowedDecimals);
    const activeCols = getCurrentDecimalGroupSize();
    const activeRows = getCurrentDecimalRows();
    const activeSize = activeCols * activeRows;
    const activeCustomPool = getCustomDecimalGroupPool(activeCols, activeRows);

    // En modo simple (sin filtro personalizado en Ajustes), alterna solo el dígito manteniendo null
    if (activeCustomPool === null) {
      if (digitSet.has(digit)) digitSet.delete(digit);
      else digitSet.add(digit);
      config.allowedDecimals = Array.from(digitSet).sort((a, b) => a - b);
      showWarning('');
      persistConfig();
      syncUI();
      return;
    }

    // En modo personalizado: ciclo Desactivado -> Personalizado (difuminado) -> Todos los posibles con ese dígito (azul) -> Desactivado
    const key = getDecimalGroupPoolKey(activeCols, activeRows);
    const allActiveGroups = generateAllDecimalGroups(activeSize);
    const totalWithD = allActiveGroups.filter((g) => g.includes(dStr)).length;
    const presentNow = activeCustomPool.filter((g) => g.includes(dStr));

    let nextDigitAction; // 'off' | 'custom' | 'full'
    if (presentNow.length === 0) {
      nextDigitAction = 'custom';
    } else if (presentNow.length < totalWithD) {
      runtime.savedCustomGroupsByDigit[`${key}:${digit}`] = [...presentNow];
      nextDigitAction = 'full';
    } else {
      nextDigitAction = 'off';
    }

    if (nextDigitAction !== 'off') {
      digitSet.add(digit);
    }

    const applyUpdateForColsRows = (c, r) => {
      const sz = c * r;
      if (sz > 3) return;
      const current = getCustomDecimalGroupPool(c, r);
      if (current === null) return;
      const allGroups = generateAllDecimalGroups(sz);
      const nextSet = new Set(current);

      if (nextDigitAction === 'off') {
        allGroups.forEach((grp) => {
          if (grp.includes(dStr)) nextSet.delete(grp);
        });
      } else if (nextDigitAction === 'custom') {
        const savedSubset =
          c === activeCols && r === activeRows
            ? runtime.savedCustomGroupsByDigit?.[`${key}:${digit}`]
            : null;
        let added = 0;
        if (Array.isArray(savedSubset) && savedSubset.length > 0) {
          savedSubset.forEach((grp) => {
            nextSet.add(grp);
            added++;
          });
        } else {
          allGroups.forEach((grp) => {
            if (!grp.includes(dStr)) return;
            if (grp.split('').every((ch) => digitSet.has(Number(ch)))) {
              nextSet.add(grp);
              added++;
            }
          });
        }
        if (added === 0) {
          nextSet.add(dStr.repeat(sz));
        }
      } else {
        allGroups.forEach((grp) => {
          if (grp.includes(dStr)) nextSet.add(grp);
        });
      }

      if (nextSet.size === allGroups.length) {
        setCustomDecimalGroupPool(c, r, null);
      } else {
        setCustomDecimalGroupPool(c, r, allGroups.filter((g) => nextSet.has(g)));
      }
    };

    if (activeRows === 1) {
      VALID_GROUP_SIZES.forEach((size) => applyUpdateForColsRows(size, 1));
    } else {
      applyUpdateForColsRows(activeCols, activeRows);
    }

    syncAllowedDigitsFromCurrentGroups();
    showWarning('');
    persistConfig();
    syncUI();
  }

  function renderHexPool() {
    if (!els.hexPoolContainer) return;
    const cols = getCurrentHexGroupSize();
    const rows = getCurrentHexRows();
    const activeSet = new Set(getActiveHexPool());
    els.hexPoolContainer.innerHTML = '';

    HEX_DIGITS.forEach((ch) => {
      const isActive = activeSet.has(ch);
      const isPartial = isActive && isHexDigitPartialInCustomMode(ch, cols, rows);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `digit-toggle${isActive ? ' active' : ''}${isPartial ? ' partial' : ''}`;
      btn.textContent = ch;
      if (isPartial) {
        btn.title = 'Dígito activo con filtro personalizado en Ajustes';
      }
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        abortTrainingToIdle();
        toggleHexDigitAndSyncGroups(ch);
      });
      els.hexPoolContainer.appendChild(btn);
    });
  }

  function toggleHexDigitAndSyncGroups(ch) {
    const hexSet = new Set(getActiveHexPool());
    const cols = getCurrentHexGroupSize();
    const rows = getCurrentHexRows();
    const totalLen = cols * rows;
    const customPool = getCustomHexGroupPool(cols, rows);

    if (customPool === null) {
      if (hexSet.has(ch)) hexSet.delete(ch);
      else hexSet.add(ch);
      config.allowedHex = HEX_DIGITS.filter((c) => hexSet.has(c));
      showWarning('');
      persistConfig();
      syncUI();
      return;
    }

    const key = getHexGroupPoolKey(cols, rows);
    const allGroups = generateAllHexGroups(totalLen);
    const totalWith = allGroups.filter((g) => g.includes(ch)).length;
    const presentNow = customPool.filter((g) => g.includes(ch));

    let action;
    if (presentNow.length === 0) {
      action = 'custom';
    } else if (presentNow.length < totalWith) {
      runtime.savedCustomHexGroupsByDigit[`${key}:${ch}`] = [...presentNow];
      action = 'full';
    } else {
      action = 'off';
    }

    if (action !== 'off') hexSet.add(ch);

    const nextSet = new Set(customPool);
    if (action === 'off') {
      allGroups.forEach((g) => {
        if (g.includes(ch)) nextSet.delete(g);
      });
    } else if (action === 'custom') {
      const savedSubset = runtime.savedCustomHexGroupsByDigit?.[`${key}:${ch}`];
      let added = 0;
      if (Array.isArray(savedSubset) && savedSubset.length > 0) {
        savedSubset.forEach((g) => {
          nextSet.add(g);
          added++;
        });
      } else {
        allGroups.forEach((g) => {
          if (g.includes(ch) && g.split('').every((x) => hexSet.has(x))) {
            nextSet.add(g);
            added++;
          }
        });
      }
      if (added === 0) {
        nextSet.add(ch.repeat(totalLen));
      }
    } else {
      allGroups.forEach((g) => {
        if (g.includes(ch)) nextSet.add(g);
      });
    }

    if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
    if (nextSet.size === allGroups.length) {
      delete config.allowedHexGroupsByKey[key];
    } else {
      config.allowedHexGroupsByKey[key] = allGroups.filter((g) => nextSet.has(g));
    }

    syncAllowedHexFromGroups(cols, rows);
    showWarning('');
    persistConfig();
    syncUI();
  }

  function renderBinaryPool() {
    const bits = getCurrentBinaryGroupSize();
    const allChains = generateAllBinaryStrings(bits);
    const activeSet = new Set(getActiveBinaryPool());

    els.binPoolContainer.innerHTML = '';

    allChains.forEach((chain) => {
      const isActive = activeSet.has(chain);
      const isPartial = isActive && isBinaryChainPartialInCustomMode(chain, bits);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `binary-chip${isActive ? ' active' : ''}${isPartial ? ' partial' : ''}`;
      btn.innerHTML = `<span class="bin-str">${chain}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        abortTrainingToIdle();
        const rows = getCurrentBinaryRows();
        const customPool = getCustomBinaryGroupPool(bits, rows);
        if (customPool !== null) {
          const key = getBinaryGroupPoolKey(bits, rows);
          const allGroups = generateAllBinaryStrings(bits * rows);
          const nextSet = new Set(customPool);
          const totalWith = allGroups.filter((g) => splitCodeIntoRows(g, bits).includes(chain)).length;
          const presentNow = customPool.filter((g) => splitCodeIntoRows(g, bits).includes(chain));
          let action;
          if (presentNow.length === 0) {
            action = 'custom';
          } else if (presentNow.length < totalWith) {
            runtime.savedCustomBinaryGroupsByChain[`${key}:${chain}`] = [...presentNow];
            action = 'full';
          } else {
            action = 'off';
          }

          if (action === 'off') {
            allGroups.forEach((g) => {
              if (splitCodeIntoRows(g, bits).includes(chain)) nextSet.delete(g);
            });
          } else if (action === 'custom') {
            const savedSubset = runtime.savedCustomBinaryGroupsByChain?.[`${key}:${chain}`];
            let added = 0;
            if (Array.isArray(savedSubset) && savedSubset.length > 0) {
              savedSubset.forEach((g) => {
                nextSet.add(g);
                added++;
              });
            } else {
              const activeSetWithNew = new Set([...activeSet, chain]);
              allGroups.forEach((g) => {
                if (
                  splitCodeIntoRows(g, bits).includes(chain) &&
                  splitCodeIntoRows(g, bits).every((c) => activeSetWithNew.has(c))
                ) {
                  nextSet.add(g);
                  added++;
                }
              });
            }
            if (added === 0) {
              nextSet.add(chain.repeat(rows));
            }
          } else {
            allGroups.forEach((g) => {
              if (splitCodeIntoRows(g, bits).includes(chain)) nextSet.add(g);
            });
          }

          config.allowedBinaryGroupsByBits[key] =
            nextSet.size === allGroups.length ? null : allGroups.filter((g) => nextSet.has(g));
          syncAllowedBinaryChainsFromGroups(bits, rows);
        } else {
          const set = new Set(getActiveBinaryPool());
          if (set.has(chain)) set.delete(chain);
          else set.add(chain);
          config.allowedBinariesByBits[bits] = allChains.filter((c) => set.has(c));
        }
        showWarning('');
        persistConfig();
        syncUI();
      });
      els.binPoolContainer.appendChild(btn);
    });
  }

  // --- RENDERIZADO DE SECUENCIAS ---
  function renderStackedHTML(items, rowsPerWord) {
    let html = '';
    for (let i = 0; i < items.length; i += rowsPerWord) {
      html += '<div class="bin-word-stack">';
      for (let r = 0; r < rowsPerWord && i + r < items.length; r++) {
        html += `<div class="bin-row">${escapeHtml(items[i + r])}</div>`;
      }
      html += '</div>';
    }
    return html;
  }

  function renderMemorizeSequence(items) {
    const el = els.sequenceDisplay;
    const freeActive = isFreeModeActive();
    const mobile = isMobileViewport();
    el.classList.remove('free-mode', 'bin-stacked-mode', 'cards-memorize-mode');
    if (config.discipline === 'cards' && !freeActive) {
      applyMemorizeFreeFrame(el, false, config.fontSize);
      const { refW, refH } = getStageReferenceDimensions();
      const baseFs = getEffectiveFontSize(config.fontSize, false);
      const std = getCardsStandardLayoutForViewport(items.length, baseFs, { refW, refH });
      const renderItems = packCardsForSlots(items, std.slots);
      el.classList.add('free-mode');
      el.style.fontSize = `${std.fontSize}px`;
      el.innerHTML = buildPositionedItemsHTML(renderItems, std.slots).html;
      return;
    }
    let slots;
    let renderItems = items;
    if (freeActive && !mobile) {
      applyMemorizeFreeFrame(el, true, config.fontSize);
      slots = getWorkingFreeSlots(config.discipline, config.discipline === 'cards' ? undefined : items.length);
      if (config.discipline === 'cards' && slots) {
        renderItems = packCardsForSlots(items, slots);
        slots = slots.slice(0, renderItems.length);
      }
    } else if (freeActive) {
      applyMemorizeFreeFrame(el, false, config.fontSize);
      el.style.fontSize = `${getEffectiveFontSize(config.fontSize, true)}px`;
      slots = getWorkingFreeSlots(config.discipline, config.discipline === 'cards' ? undefined : items.length);
      if (config.discipline === 'cards' && slots) {
        renderItems = packCardsForSlots(items, slots);
        slots = slots.slice(0, renderItems.length);
      }
    } else {
      applyMemorizeFreeFrame(el, false, config.fontSize);
      const { refW, refH } = getStageReferenceDimensions();
      const charsPerItem = getCurrentCharsPerItem();
      const layoutOrGroup = getCurrentDisciplineLayout();
      const baseFs = getEffectiveFontSize(config.fontSize, false);
      const fittedFs = mobile
        ? computeStandardMobileFontSize(
            config.discipline,
            items.length,
            charsPerItem,
            layoutOrGroup,
            refW,
            refH,
            baseFs
          )
        : computeStandardDesktopFontSize(
            config.discipline,
            items.length,
            charsPerItem,
            layoutOrGroup,
            refW,
            refH,
            baseFs
          );
      el.style.fontSize = `${fittedFs}px`;
      slots = buildStandardSlots(config.discipline, items.length, charsPerItem, layoutOrGroup, {
        refW,
        refH,
        fontSize: fittedFs
      });
    }
    if (!slots) return;
    el.classList.add('free-mode');
    el.innerHTML = buildPositionedItemsHTML(renderItems, slots).html;
  }

  // --- MOTOR DE ENTRENAMIENTO ---
  function validateBeforeStart() {
    if (config.mode === 'casillero') {
      if (getCasDrillPool().length === 0) {
        showWarning('Selecciona al menos un elemento permitido antes de empezar.');
        return false;
      }
      showWarning('');
      return true;
    }
    if (isFreeModeActive() && !getWorkingFreeSlots()) {
      showWarning(
        'No hay ninguna configuración personalizada de panel. Crea y guarda una en el editor antes de empezar.'
      );
      return false;
    }
    if (config.discipline === 'decimals') {
      const customGroups = getCustomDecimalGroupPool();
      if (customGroups !== null && customGroups.length === 0) {
        showWarning('Selecciona al menos una agrupación permitida antes de empezar.');
        return false;
      }
      if (customGroups === null && config.allowedDecimals.length === 0) {
        showWarning('Selecciona al menos un dígito permitido antes de empezar.');
        return false;
      }
    }
    if (config.discipline === 'hex') {
      const customGroups = getCustomHexGroupPool();
      if (customGroups !== null && customGroups.length === 0) {
        showWarning('Selecciona al menos una agrupación hex permitida antes de empezar.');
        return false;
      }
      if (customGroups === null && getActiveHexPool().length === 0) {
        showWarning('Selecciona al menos un dígito hex permitido antes de empezar.');
        return false;
      }
    }
    if (config.discipline === 'cards') {
      const pool = getActiveCardsPool();
      if (pool.length === 0) {
        showWarning('Selecciona al menos una carta permitida antes de empezar.');
        return false;
      }
      if (config.cardNoRepeat && pool.length < config.cardCount) {
        showWarning(
          `Solo hay ${pool.length} cartas activas y pides ${config.cardCount} sin repetir.`
        );
        return false;
      }
      showWarning('');
      return true;
    }
    if (config.discipline === 'binaries') {
      const customPairs = getCustomBinaryGroupPool();
      if (customPairs !== null && customPairs.length === 0) {
        showWarning('Selecciona al menos una agrupación binaria permitida antes de empezar.');
        return false;
      }
      if (customPairs === null && getActiveBinaryPool().length === 0) {
        showWarning('Selecciona al menos una cadena binaria permitida antes de empezar.');
        return false;
      }
    }
    showWarning('');
    return true;
  }

  // --- MOTOR DE RECONOCIMIENTO FLASH DEL CASILLERO ---
  const CAS_DRILL_SRS_KEY = 'sm_casillero_srs_v1';

  function loadCasDrillSrs() {
    try {
      const raw = localStorage.getItem(CAS_DRILL_SRS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveCasDrillSrs(srsMap) {
    try {
      localStorage.setItem(CAS_DRILL_SRS_KEY, JSON.stringify(srsMap));
    } catch {}
    if (window.SpeedMemoryDB && typeof window.SpeedMemoryDB.set === 'function') {
      window.SpeedMemoryDB.set('casilleroSrs', srsMap);
    }
  }

  function getCasDrillSrsKey(code) {
    if (config.discipline === 'cards') {
      const ctx = getCardsGroupsContext();
      return `cards:${ctx.subKey}:${code}`;
    }
    if (config.discipline === 'decimals') {
      const cols = getCurrentDecimalGroupSize();
      const rows = getCurrentDecimalRows();
      return rows > 1 ? `decimals:${cols}x${rows}:${code}` : `decimals:${cols}:${code}`;
    }
    if (config.discipline === 'hex') {
      return `hex:${getCurrentHexGroupSize()}x${getCurrentHexRows()}:${code}`;
    }
    return `binaries:${getCurrentBinaryGroupSize()}x${getCurrentBinaryRows()}:${code}`;
  }

  function sampleRandomDrillPool(chars, totalLen, maxCount = 256) {
    if (!Array.isArray(chars) || chars.length === 0 || totalLen <= 0) return [];
    const seen = new Set();
    const out = [];
    const maxTries = maxCount * 6;
    for (let t = 0; t < maxTries && out.length < maxCount; t++) {
      let code = '';
      for (let i = 0; i < totalLen; i++) {
        code += chars[cryptoRandomInt(chars.length)];
      }
      if (!seen.has(code)) {
        seen.add(code);
        out.push(code);
      }
    }
    return out;
  }

  function getCasDrillPool() {
    if (config.discipline === 'cards') {
      const ctx = getCardsGroupsContext();
      const activeSet = getActiveGroupSetForContext(ctx);
      return ctx.allGroups.filter((g) => activeSet.has(g));
    }

    if (config.discipline === 'decimals') {
      const cols = getCurrentDecimalGroupSize();
      const rows = getCurrentDecimalRows();
      const totalLen = cols * rows;
      const custom = getCustomDecimalGroupPool(cols, rows);
      if (custom !== null) return [...custom];
      const digits = config.allowedDecimals.map(String);
      if (digits.length === 0) return [];
      if (totalLen === 1) return digits;
      if (Math.pow(digits.length, totalLen) > 4096) {
        return sampleRandomDrillPool(digits, totalLen, 256);
      }
      const list = [];
      const build = (prefix, depth) => {
        if (depth === totalLen) {
          list.push(prefix);
          return;
        }
        for (let i = 0; i < digits.length; i++) {
          build(prefix + digits[i], depth + 1);
        }
      };
      build('', 0);
      return list;
    }

    if (config.discipline === 'hex') {
      const cols = getCurrentHexGroupSize();
      const rows = getCurrentHexRows();
      const totalLen = cols * rows;
      const custom = getCustomHexGroupPool(cols, rows);
      if (custom !== null) return [...custom];
      const chars = getActiveHexPool();
      if (chars.length === 0) return [];
      if (totalLen === 1) return [...chars];
      if (Math.pow(chars.length, totalLen) > 4096) {
        return sampleRandomDrillPool(chars, totalLen, 256);
      }
      const list = [];
      const build = (prefix, depth) => {
        if (depth === totalLen) {
          list.push(prefix);
          return;
        }
        for (let i = 0; i < chars.length; i++) {
          build(prefix + chars[i], depth + 1);
        }
      };
      build('', 0);
      return list;
    }

    const bits = getCurrentBinaryGroupSize();
    const rows = getCurrentBinaryRows();
    const custom = getCustomBinaryGroupPool(bits, rows);
    if (custom !== null) return [...custom];
    const chains = getActiveBinaryPool(bits);
    if (rows === 1) return [...chains];
    const list = [];
    const build = (prefix, depth) => {
      if (depth === rows) {
        list.push(prefix);
        return;
      }
      for (let i = 0; i < chains.length; i++) {
        build(prefix + chains[i], depth + 1);
      }
    };
    build('', 0);
    return list;
  }

  function pickWeightedCasDrillCode(pool, recentCodes, srsMap) {
    if (pool.length === 0) return null;
    if (pool.length === 1) return pool[0];
    const cooldown = pool.length <= 4 ? 1 : pool.length <= 6 ? 2 : 3;
    const recentSet = new Set(recentCodes.slice(-cooldown));
    const candidates = pool.filter((c) => !recentSet.has(c));
    const active = candidates.length > 0 ? candidates : pool;

    let totalW = 0;
    const weights = active.map((code) => {
      const entry = srsMap[getCasDrillSrsKey(code)];
      // Los elementos nuevos parten con peso 1.4 para priorizarse ligeramente sobre los ya dominados
      const w = entry && typeof entry.weight === 'number' ? entry.weight : 1.4;
      totalW += w;
      return w;
    });

    let r = Math.random() * totalW;
    for (let i = 0; i < active.length; i++) {
      r -= weights[i];
      if (r <= 0) return active[i];
    }
    return active[active.length - 1];
  }

  function recordCasDrillOutcome(code, elapsedMs, isError) {
    const cappedMs = Math.min(10000, Math.max(50, Math.round(elapsedMs)));
    const srsMap = loadCasDrillSrs();
    const key = getCasDrillSrsKey(code);
    const prev = srsMap[key] || { weight: 1.4, lastMs: 0, avgMs: 0, count: 0 };
    let nextWeight = prev.weight;

    if (isError) {
      nextWeight = Math.min(6.0, Math.max(2.2, prev.weight * 1.8));
    } else if (cappedMs < 700) {
      nextWeight = Math.max(0.25, prev.weight * 0.65);
    } else if (cappedMs < 1300) {
      nextWeight = Math.max(0.45, prev.weight * 0.85);
    } else if (cappedMs < 2200) {
      nextWeight = Math.min(5.0, prev.weight * 1.25);
    } else {
      nextWeight = Math.min(6.0, prev.weight * 1.6);
    }

    const effectiveMs = isError ? Math.min(10000, Math.max(cappedMs, 3000)) : cappedMs;
    const nextCount = (prev.count || 0) + 1;
    const nextAvg =
      prev.count > 0 ? Math.round(prev.avgMs * 0.7 + effectiveMs * 0.3) : effectiveMs;
    const prevHist = Array.isArray(prev.history) ? prev.history : [];
    const ts = Date.now();
    const nextHist = [
      ...prevHist,
      { ts, ms: effectiveMs, err: Boolean(isError) }
    ].slice(-1000);

    srsMap[key] = {
      weight: Math.round(nextWeight * 100) / 100,
      lastMs: effectiveMs,
      avgMs: nextAvg,
      count: nextCount,
      errors: (prev.errors || 0) + (isError ? 1 : 0),
      history: nextHist
    };
    saveCasDrillSrs(srsMap);
    return { key, ts, ms: effectiveMs, err: Boolean(isError) };
  }

  function buildRecomputedCasSrsRecord(hist, count, errors) {
    let avg = hist[0].ms;
    let w = 1.4;
    const weightTail = hist.slice(-30);
    for (let i = 1; i < hist.length; i++) {
      avg = Math.round(avg * 0.7 + hist[i].ms * 0.3);
    }
    for (let i = 0; i < weightTail.length; i++) {
      const h = weightTail[i];
      if (h.err) w = Math.min(6.0, Math.max(2.2, w * 1.8));
      else if (h.ms < 700) w = Math.max(0.25, w * 0.65);
      else if (h.ms < 1300) w = Math.max(0.45, w * 0.85);
      else if (h.ms < 2200) w = Math.min(5.0, w * 1.25);
      else w = Math.min(6.0, w * 1.6);
    }
    return {
      weight: Math.round(w * 100) / 100,
      lastMs: hist[hist.length - 1].ms,
      avgMs: avg,
      count,
      errors,
      history: hist
    };
  }

  function findOutcomeIndexInHistory(hist, out) {
    for (let i = hist.length - 1; i >= 0; i--) {
      if (hist[i].ts === out.ts && hist[i].ms === out.ms && Boolean(hist[i].err) === Boolean(out.err)) {
        return i;
      }
    }
    for (let i = hist.length - 1; i >= 0; i--) {
      if (hist[i].ms === out.ms && Boolean(hist[i].err) === Boolean(out.err)) {
        return i;
      }
    }
    return -1;
  }

  function undoCasDrillHistoryEntry(entry) {
    if (!entry || !Array.isArray(entry.outcomes) || entry.outcomes.length === 0) return;
    const srsMap = loadCasDrillSrs();
    let changed = false;
    entry.outcomes.forEach((out) => {
      if (!out || !out.key || !srsMap[out.key]) return;
      const rec = srsMap[out.key];
      const hist = Array.isArray(rec.history) ? [...rec.history] : [];
      const removeIdx = findOutcomeIndexInHistory(hist, out);
      if (removeIdx >= 0) hist.splice(removeIdx, 1);
      const nextCount = Math.max(0, (rec.count || 0) - 1);
      const nextErrors = Math.max(0, (rec.errors || 0) - (out.err ? 1 : 0));
      if (nextCount === 0 || hist.length === 0) {
        delete srsMap[out.key];
      } else {
        srsMap[out.key] = buildRecomputedCasSrsRecord(hist, nextCount, nextErrors);
      }
      changed = true;
    });
    if (changed) saveCasDrillSrs(srsMap);
  }

  function toggleCasDrillHistoryEntryError(entry) {
    if (!entry) return;
    const nextErr = !Boolean(entry.isError);
    const rawPerBlockMs = Math.min(10000, Math.max(50, Math.round(entry.perBlockMs || 50)));
    const nextMs = nextErr ? Math.min(10000, Math.max(rawPerBlockMs, 3000)) : rawPerBlockMs;
    if (Array.isArray(entry.outcomes) && entry.outcomes.length > 0) {
      const srsMap = loadCasDrillSrs();
      let changed = false;
      entry.outcomes.forEach((out) => {
        if (!out || !out.key || !srsMap[out.key]) return;
        const rec = srsMap[out.key];
        const hist = Array.isArray(rec.history) ? rec.history.map((h) => ({ ...h })) : [];
        const idx = findOutcomeIndexInHistory(hist, out);
        if (idx >= 0) {
          hist[idx].err = nextErr;
          hist[idx].ms = nextMs;
        }
        const nextCount = Math.max(hist.length, rec.count || 0);
        const nextErrors = Math.max(0, (rec.errors || 0) + (nextErr ? 1 : -1));
        if (hist.length > 0) {
          srsMap[out.key] = buildRecomputedCasSrsRecord(hist, nextCount, nextErrors);
        }
        out.err = nextErr;
        out.ms = nextMs;
        changed = true;
      });
      if (changed) saveCasDrillSrs(srsMap);
    }
    entry.isError = nextErr;
  }

  function pickWeightedCasDrillCodes(pool, recentCodes, srsMap, count) {
    if (pool.length === 0) return [];
    const target = Math.max(1, Math.min(count || 1, pool.length));
    if (target === 1) {
      const one = pickWeightedCasDrillCode(pool, recentCodes, srsMap);
      return one ? [one] : [];
    }
    const chosen = [];
    const chosenSet = new Set();
    const virtualRecent = [...recentCodes];
    for (let i = 0; i < target; i++) {
      const remaining = pool.filter((c) => !chosenSet.has(c));
      if (remaining.length === 0) break;
      const picked = pickWeightedCasDrillCode(remaining, virtualRecent, srsMap);
      if (!picked) break;
      chosen.push(picked);
      chosenSet.add(picked);
      virtualRecent.push(picked);
    }
    return chosen;
  }

  function updateCasDrillMetaUI() {
    if (!els.casDrillMeta || !runtime.casDrill) return;
    const d = runtime.casDrill;
    const shownCount = d.count + 1;
    const flashLabel = shownCount === 1 ? 'flash' : 'flashes';
    const avgTxt =
      d.count > 0 ? ` · Media: ${(d.totalMs / d.count / 1000).toFixed(2)} s` : '';
    const blocksTxt =
      d.currentCodes && d.currentCodes.length > 1 ? ` · ${d.currentCodes.length} bloques` : '';
    els.casDrillMeta.textContent = `${shownCount} ${flashLabel}${avgTxt} · Grupo: ${d.pool.length}${blocksTxt}`;
    els.casDrillMeta.classList.toggle('is-hidden-stimulus', d.stage !== 'REVEAL');
  }

  function formatCardStudyItemHTML(code, subKey = getCardsGroupsContext().subKey) {
    if (subKey === 'cards52') return formatCardTokenHTML(code, config.cardColorMode);
    if (subKey === 'ranks13') return `<span class="card-rank">${escapeHtml(code)}</span>`;
    if (subKey === 'ranks169') {
      const [r1, r2] = String(code || '').split('|');
      return `<span class="card-rank-pair">${escapeHtml(r1)}<small>·</small>${escapeHtml(r2)}</span>`;
    }
    return formatCardSuitSeqHTML(code, config.cardColorMode);
  }

  function formatCardRevealCodeHTML(code, subKey = getCardsGroupsContext().subKey) {
    const baseHtml = formatCardStudyItemHTML(code, subKey);
    if (!String(subKey || '').startsWith('suits')) return baseHtml;
    const suitBits = window.CasilleroManager?.getCardSuitBits?.() || {
      S: '00',
      H: '01',
      D: '10',
      C: '11'
    };
    const bits = String(code || '')
      .split('')
      .map((sid) => suitBits[sid] || '00')
      .join('');
    if (!bits) return baseHtml;
    const bitsHtml =
      bits.length >= 6
        ? `<span class="cas-drill-suit-bits is-stacked"><span>${escapeHtml(bits.slice(0, bits.length / 2))}</span><span>${escapeHtml(bits.slice(bits.length / 2))}</span></span>`
        : `<span class="cas-drill-suit-bits">${escapeHtml(bits)}</span>`;
    return `<span class="cas-drill-suit-reveal">${baseHtml}${bitsHtml}</span>`;
  }

  function showNextCasDrillStimulus() {
    const d = runtime.casDrill;
    if (!d) return;
    const srsMap = loadCasDrillSrs();
    const desiredBlocks = Math.max(1, Math.min(4, Number(config.casDrillBlocks) || 1));
    const codes = pickWeightedCasDrillCodes(d.pool, d.recent, srsMap, desiredBlocks);
    if (codes.length === 0) return;

    d.currentCodes = codes;
    d.currentCode = codes[0];
    d.stage = 'STIMULUS';
    d.startTime = performance.now();
    d.lastElapsedMs = 0;
    const maxRecent = Math.max(12, desiredBlocks * 4);
    codes.forEach((c) => d.recent.push(c));
    while (d.recent.length > maxRecent) d.recent.shift();

    const isMulti = codes.length > 1;
    const shell = els.casDrillCard?.closest('.cas-drill-shell');
    if (shell) {
      shell.classList.toggle('is-multi', isMulti);
      shell.dataset.blocks = String(codes.length);
    }
    if (els.casDrillCard) {
      els.casDrillCard.classList.toggle('is-multi', isMulti);
      els.casDrillCard.dataset.blocks = String(codes.length);
    }

    if (els.casDrillCode) {
      if (els.views.CAS_DRILL) {
        const scale = Math.max(0.35, Math.min(2.0, (Number(config.fontSize) || 64) / 64));
        els.views.CAS_DRILL.style.setProperty('--cas-font-scale', scale.toFixed(3));
      }
      els.casDrillCode.innerHTML = '';
      els.casDrillCode.style.fontSize = '';
      els.casDrillCode.classList.remove('hidden');
      els.casDrillCode.classList.toggle('is-multi', isMulti);
      els.casDrillCode.dataset.blocks = String(codes.length);
      const isCards = config.discipline === 'cards';
      const cardSubKey = isCards ? getCardsGroupsContext().subKey : '';
      const cols = getCurrentDisciplineCols();
      const rows = getCurrentDisciplineRows();
      if (!isMulti) {
        if (isCards) {
          els.casDrillCode.innerHTML = formatCardStudyItemHTML(codes[0], cardSubKey);
        } else if (rows > 1) {
          const mat = formatSlotContentHTML(codes[0], 0, config.discipline, cols, rows);
          els.casDrillCode.innerHTML = mat.html;
        } else {
          els.casDrillCode.textContent = codes[0];
        }
      } else {
        const frag = document.createDocumentFragment();
        codes.forEach((code) => {
          const blockEl = document.createElement('div');
          blockEl.className = 'cas-drill-multi-block';
          if (isCards) {
            blockEl.innerHTML = formatCardStudyItemHTML(code, cardSubKey);
          } else if (rows > 1) {
            const mat = formatSlotContentHTML(code, 0, config.discipline, cols, rows);
            blockEl.innerHTML = mat.html;
          } else {
            blockEl.textContent = code;
          }
          frag.appendChild(blockEl);
        });
        els.casDrillCode.appendChild(frag);
      }
      requestAnimationFrame(() => {
        if (!els.casDrillCode || !els.casDrillCard) return;
        const computedFs = parseFloat(getComputedStyle(els.casDrillCode).fontSize) || 0;
        if (computedFs <= 12) return;
        let ratio = 1;
        if (!isMulti) {
          const availW = Math.max(120, els.casDrillCard.clientWidth - 24);
          const contentW = els.casDrillCode.scrollWidth;
          if (contentW > availW) ratio = Math.min(ratio, availW / contentW);
        } else {
          els.casDrillCode.querySelectorAll('.cas-drill-multi-block').forEach((blk) => {
            const availW = Math.max(60, blk.clientWidth - 10);
            const contentW = blk.scrollWidth;
            if (contentW > availW) ratio = Math.min(ratio, availW / contentW);
          });
        }
        if (ratio < 0.995) {
          els.casDrillCode.style.fontSize = `${Math.max(12, Math.floor(computedFs * ratio * 10) / 10)}px`;
        }
      });
    }

    if (els.casDrillReveal) els.casDrillReveal.classList.add('hidden');
    if (els.casDrillActions) els.casDrillActions.classList.add('hidden');
    updateCasDrillMetaUI();
    updateHistoryButtonState();
  }

  function revealCasilleroDrill() {
    const d = runtime.casDrill;
    if (!d || d.stage !== 'STIMULUS') return;
    const codes =
      Array.isArray(d.currentCodes) && d.currentCodes.length > 0
        ? d.currentCodes
        : d.currentCode
          ? [d.currentCode]
          : [];
    const n = Math.max(1, codes.length);
    const elapsedMs = Math.min(10000 * n, Math.max(50, Math.round(performance.now() - d.startTime)));
    d.lastElapsedMs = elapsedMs;
    d.stage = 'REVEAL';
    updateCasDrillMetaUI();
    updateHistoryButtonState();
    const isMulti = codes.length > 1;
    const isCards = config.discipline === 'cards';
    const cardSubKey = isCards ? getCardsGroupsContext().subKey : '';
    const cols = getCurrentDisciplineCols();
    const rows = getCurrentDisciplineRows();

    const resolveWord = (code) => {
      if (isCards) {
        let w = window.CasilleroManager?.getWordForDrill?.('cards', code, cardSubKey) || '';
        if (!w && cardSubKey === 'cards52') {
          const pao = window.CasilleroManager?.getCardPao?.(code);
          if (pao && (pao.p || pao.a || pao.o)) {
            w = [pao.p, pao.a, pao.o].filter(Boolean).join(' · ');
          }
        }
        return w;
      }
      return window.CasilleroManager?.getWordForDrill?.(config.discipline, code, cols, rows) || '';
    };

    if (els.casDrillCode) els.casDrillCode.classList.add('hidden');

    if (!isMulti) {
      const code = codes[0] || '';
      const word = resolveWord(code);
      if (els.casDrillWord) {
        els.casDrillWord.classList.remove('is-multi');
        els.casDrillWord.textContent = word || 'Sin palabra en casillero';
        els.casDrillWord.classList.toggle('is-empty', !word);
      }
      if (els.casDrillRevCode) {
        els.casDrillRevCode.classList.remove('hidden');
        if (isCards) {
          els.casDrillRevCode.innerHTML = formatCardRevealCodeHTML(code, cardSubKey);
        } else if (rows > 1) {
          const mat = formatSlotContentHTML(code, 0, config.discipline, cols, rows);
          els.casDrillRevCode.innerHTML = mat.html;
        } else {
          els.casDrillRevCode.textContent = code;
        }
      }
      if (els.casDrillTime) {
        els.casDrillTime.textContent = `${(elapsedMs / 1000).toFixed(2)} s`;
        els.casDrillTime.classList.remove('is-fast', 'is-slow');
        if (elapsedMs < 800) els.casDrillTime.classList.add('is-fast');
        else if (elapsedMs > 1500) els.casDrillTime.classList.add('is-slow');
      }
    } else {
      if (els.casDrillWord) {
        els.casDrillWord.innerHTML = '';
        els.casDrillWord.classList.remove('is-empty');
        els.casDrillWord.classList.add('is-multi');
        els.casDrillWord.dataset.blocks = String(codes.length);
        const frag = document.createDocumentFragment();
        codes.forEach((code) => {
          const word = resolveWord(code);
          const item = document.createElement('div');
          item.className = 'cas-drill-reveal-item';

          const wordEl = document.createElement('div');
          wordEl.className = `cas-drill-reveal-word${word ? '' : ' is-empty'}`;
          wordEl.textContent = word || '—';

          const codeEl = document.createElement('div');
          codeEl.className = 'cas-drill-reveal-code';
          if (isCards) {
            codeEl.innerHTML = formatCardRevealCodeHTML(code, cardSubKey);
          } else if (rows > 1) {
            const mat = formatSlotContentHTML(code, 0, config.discipline, cols, rows);
            codeEl.innerHTML = mat.html;
          } else {
            codeEl.textContent = code;
          }

          item.appendChild(wordEl);
          item.appendChild(codeEl);
          frag.appendChild(item);
        });
        els.casDrillWord.appendChild(frag);
      }
      if (els.casDrillRevCode) {
        els.casDrillRevCode.textContent = '';
        els.casDrillRevCode.classList.add('hidden');
      }
      if (els.casDrillTime) {
        const perBlockMs = elapsedMs / codes.length;
        els.casDrillTime.textContent = `${(elapsedMs / 1000).toFixed(2)} s · ${(perBlockMs / 1000).toFixed(2)} s/bloque`;
        els.casDrillTime.classList.remove('is-fast', 'is-slow');
        if (perBlockMs < 800) els.casDrillTime.classList.add('is-fast');
        else if (perBlockMs > 1500) els.casDrillTime.classList.add('is-slow');
      }
    }

    if (els.casDrillReveal) els.casDrillReveal.classList.remove('hidden');
    if (els.casDrillActions) els.casDrillActions.classList.remove('hidden');
  }

  function pushCasDrillHistoryEntry(codes, elapsedMs, perBlockMs, isError, outcomes = []) {
    if (!Array.isArray(codes) || codes.length === 0) return;
    const disc = config.discipline;
    const isCards = disc === 'cards';
    const cardSubKey = isCards ? getCardsGroupsContext().subKey : '';
    const cols = getCurrentDisciplineCols();
    const rows = getCurrentDisciplineRows();
    const words = codes.map((code) => {
      if (isCards) {
        let w = window.CasilleroManager?.getWordForDrill?.('cards', code, cardSubKey) || '';
        if (!w && cardSubKey === 'cards52') {
          const pao = window.CasilleroManager?.getCardPao?.(code);
          if (pao && (pao.p || pao.a || pao.o)) {
            w = [pao.p, pao.a, pao.o].filter(Boolean).join(' · ');
          }
        }
        return w;
      }
      return window.CasilleroManager?.getWordForDrill?.(disc, code, cols, rows) || '';
    });
    if (!Array.isArray(runtime.casDrillHistory)) runtime.casDrillHistory = [];
    runtime.casDrillHistory.unshift({
      id: `cas_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      discipline: disc,
      cardSubKey,
      cols,
      rows,
      codes: [...codes],
      words,
      elapsedMs,
      perBlockMs,
      isError: Boolean(isError),
      outcomes: Array.isArray(outcomes) ? outcomes : [],
      ts: Date.now()
    });
    if (runtime.casDrillHistory.length > 10) {
      runtime.casDrillHistory.length = 10;
    }
    updateHistoryButtonState();
  }

  function advanceCasilleroDrill(isError = false) {
    const d = runtime.casDrill;
    if (!d || d.stage !== 'REVEAL') return;
    const codes =
      Array.isArray(d.currentCodes) && d.currentCodes.length > 0
        ? d.currentCodes
        : d.currentCode
          ? [d.currentCode]
          : [];
    const n = Math.max(1, codes.length);
    const perBlockMs = Math.min(10000, Math.max(50, Math.round(d.lastElapsedMs / n)));
    const recordedOutcomes = codes.map((code) => recordCasDrillOutcome(code, perBlockMs, isError));
    pushCasDrillHistoryEntry(codes, d.lastElapsedMs, perBlockMs, isError, recordedOutcomes);
    const effectiveMs = isError ? Math.max(d.lastElapsedMs, 3000 * n) : d.lastElapsedMs;
    d.count += 1;
    d.totalMs += effectiveMs;
    showNextCasDrillStimulus();
  }

  function startCasilleroDrill() {
    const pool = getCasDrillPool();
    if (pool.length === 0) {
      showWarning('Selecciona al menos una agrupación o cadena permitida.');
      return;
    }
    closeDesktopMenu();
    closeMobileDrawers();
    if (document.activeElement) document.activeElement.blur();
    clearTimers();
    runtime.startKeyArmed = false;

    runtime.casDrill = {
      pool,
      recent: [],
      currentCode: '',
      currentCodes: [],
      stage: 'STIMULUS',
      startTime: 0,
      lastElapsedMs: 0,
      count: 0,
      totalMs: 0
    };
    runtime.phase = 'CAS_DRILL';
    setView('CAS_DRILL');
    updateZenState();
    showNextCasDrillStimulus();
  }

  function startRound() {
    if (!validateBeforeStart()) return;
    if (config.mode === 'casillero') {
      startCasilleroDrill();
      return;
    }
    closeDesktopMenu();
    closeMobileDrawers();
    if (document.activeElement) document.activeElement.blur();
    clearTimers();
    runtime.startKeyArmed = false;

    const generated = generateRoundData();
    runtime.currentItems = generated.items;
    runtime.fullSequence = generated.fullSequence;

    if (config.countdown > 0) {
      runPreWait(config.countdown);
    } else {
      runMemorize();
    }
  }

  function runPreWait(seconds) {
    runtime.phase = 'PREWAIT';
    setView('PREWAIT');
    updateZenState();

    const waitMs = Math.max(0, seconds * 1000);
    const startTime = performance.now();

    function frame(now) {
      if (now - startTime >= waitMs) {
        runMemorize();
        return;
      }
      runtime.rafId = requestAnimationFrame(frame);
    }

    runtime.rafId = requestAnimationFrame(frame);
  }

  function runMemorize() {
    runtime.phase = 'MEMORIZE';
    setView('MEMORIZE');
    updateZenState();
    renderMemorizeSequence(runtime.currentItems);

    const durationMs = Math.max(50, config.duration * 1000);
    const startTime = performance.now();

    function frame(now) {
      if (now - startTime >= durationMs) {
        els.sequenceDisplay.innerHTML = '';
        els.sequenceDisplay.classList.remove('free-mode', 'bin-stacked-mode');
        resetBoxFrameStyles(els.sequenceDisplay);
        finishMemorizePhase();
        return;
      }
      runtime.rafId = requestAnimationFrame(frame);
    }

    runtime.rafId = requestAnimationFrame(frame);
  }

  function saveLastAttemptSnapshot() {
    const freeActive = isFreeModeActive();
    const panel = freeActive ? getActivePanel() : null;
    const cols = getCurrentDisciplineCols();
    const rows = getCurrentDisciplineRows();
    const layout = getCurrentDisciplineLayout();
    let slotsSnapshot = null;
    if (freeActive) {
      const workingSlots = getWorkingFreeSlots(config.discipline, runtime.currentItems.length);
      slotsSnapshot = workingSlots ? workingSlots.map((s) => ({ ...s })) : null;
    } else {
      slotsSnapshot = buildStandardSlots(
        config.discipline,
        runtime.currentItems.length,
        cols,
        layout
      );
    }

    runtime.lastAttempt = {
      discipline: config.discipline,
      mode: config.mode,
      duration: config.duration,
      fontSize: config.fontSize,
      items: [...runtime.currentItems],
      fullSequence: runtime.fullSequence,
      decimalCols: getCurrentDecimalGroupSize(),
      decimalRows: getCurrentDecimalRows(),
      decimalGrouping: config.decimalGrouping,
      decimalFreeBlockSize: config.decimalFreeBlockSize,
      decimalFreeRows: config.decimalFreeRows,
      hexCols: getCurrentHexGroupSize(),
      hexRows: getCurrentHexRows(),
      hexGrouping: config.hexGrouping,
      hexFreeBlockSize: config.hexFreeBlockSize,
      hexFreeRows: config.hexFreeRows,
      binaryGrouping: config.binaryGrouping,
      binaryLayout: layout,
      binaryFreeBlockSize: config.binaryFreeBlockSize,
      binaryFreeRows: config.binaryFreeRows,
      binaryBitLength: getCurrentBinaryGroupSize(),
      binaryRows: rows,
      cardGrouping: config.cardGrouping,
      cardColorMode: config.cardColorMode,
      isFree: freeActive,
      panelName: panel ? panel.name : null,
      slots: slotsSnapshot
    };
  }

  function setMobileActiveRecallSlot(idx, { armReplaceIfFull = false } = {}) {
    const inputs = runtime.recallSlotInputs;
    if (!inputs || inputs.length === 0) {
      runtime.mobileActiveSlotIdx = 0;
      runtime.mobileSlotReplaceOnNextDigit = false;
      return;
    }
    const safeIdx = Math.max(0, Math.min(inputs.length - 1, idx));
    runtime.mobileActiveSlotIdx = safeIdx;
    const showActiveStyle = isMobileViewport() && !runtime.mobileUseSystemKeyboard;
    if (showActiveStyle && document.activeElement && document.activeElement.classList?.contains('recall-slot-input')) {
      document.activeElement.blur();
    }
    inputs.forEach((inp, i) => {
      if (inp) inp.classList.toggle('is-mobile-active', showActiveStyle && i === safeIdx);
    });
    const activeInp = inputs[safeIdx];
    const expLen = Number(activeInp?.dataset?.expectedLen) || 1;
    runtime.mobileSlotReplaceOnNextDigit =
      Boolean(armReplaceIfFull) && Boolean(activeInp) && activeInp.value.length >= expLen;
  }

  function hasBinaryCasilleroMap() {
    return (
      config.discipline === 'binaries' &&
      Boolean(window.CasilleroManager?.hasBinaryNumberMap?.(getCurrentBinaryGroupSize()))
    );
  }

  function isBinaryCasilleroInputActive() {
    return (
      isMobileViewport() &&
      !runtime.mobileUseSystemKeyboard &&
      hasBinaryCasilleroMap() &&
      runtime.binaryRecallInputMode === 'casillero'
    );
  }

  function applyMobileRecallInputMode({ focusSystemKeyboard = false } = {}) {
    const input = els.answerInput;
    if (!input) return;
    if (config.discipline === 'cards') {
      input.classList.add('hidden');
      if (els.binRecallModeBar) els.binRecallModeBar.classList.add('hidden');
      if (els.mobileNumpad) els.mobileNumpad.classList.add('hidden');
      if (els.btnMobileShowNumpad) els.btnMobileShowNumpad.classList.add('hidden');
      if (els.btnMobileOpenKeyboardRow) els.btnMobileOpenKeyboardRow.classList.add('hidden');
      if (els.btnMobileBackspaceRow) els.btnMobileBackspaceRow.classList.add('hidden');
      return;
    }

    const mobile = isMobileViewport();
    const useNumpad = mobile && !runtime.mobileUseSystemKeyboard;
    const slotInputs = runtime.recallUsingSlotMode ? runtime.recallSlotInputs : [];
    const showBinModeBar = useNumpad && hasBinaryCasilleroMap();
    const binCasActive = isBinaryCasilleroInputActive();
    const isHex = config.discipline === 'hex';
    const binLookup = binCasActive
      ? window.CasilleroManager?.getBinaryNumberLookup?.(getCurrentBinaryGroupSize()) || {}
      : {};
    const useHex16Pad =
      isHex ||
      (binCasActive &&
        (getCurrentBinaryGroupSize() === 4 ||
          Object.keys(binLookup).some((k) => /^(1[0-5]|[A-F])$/i.test(k))));

    if (els.binRecallModeBar) {
      els.binRecallModeBar.classList.toggle('hidden', !showBinModeBar);
      els.binInputModeBtns.forEach((btn) => {
        const mode = btn.dataset.binInputMode;
        btn.classList.toggle('active', mode === (binCasActive ? 'casillero' : 'bits'));
        if (mode === 'casillero') {
          const is4Bits = getCurrentBinaryGroupSize() === 4;
          btn.textContent = is4Bits ? 'Casillero (0–15)' : 'Casillero (0–9)';
        }
      });
    }

    if (useNumpad) {
      input.readOnly = true;
      input.setAttribute('inputmode', 'none');
      if (document.activeElement === input) input.blur();
      slotInputs.forEach((inp) => {
        if (!inp) return;
        inp.readOnly = true;
        inp.setAttribute('inputmode', 'none');
        if (document.activeElement === inp) inp.blur();
      });
      if (slotInputs.length > 0) {
        setMobileActiveRecallSlot(runtime.mobileActiveSlotIdx, {
          armReplaceIfFull: runtime.mobileSlotReplaceOnNextDigit
        });
      }
      els.hotkeyHintBar.textContent = '';
      if (els.mobileNumpad) els.mobileNumpad.classList.remove('hidden');
      if (els.btnMobileShowNumpad) els.btnMobileShowNumpad.classList.add('hidden');

      const isBinDirectOnly = config.discipline === 'binaries' && !binCasActive;
      const useOneLineActionRow = useHex16Pad || isBinDirectOnly;
      if (els.mobileNumpad) {
        els.mobileNumpad.classList.toggle('is-hex16', useHex16Pad);
        els.mobileNumpad.classList.toggle('is-bin-bits', isBinDirectOnly);
        els.mobileNumpad.classList.toggle('has-casillero-toggle', showBinModeBar);
        els.mobileNumpad.querySelectorAll('.numpad-btn-hex').forEach((btn) => {
          btn.classList.toggle('hidden', !useHex16Pad);
        });
        els.mobileNumpad.querySelectorAll('.numpad-btn-hex[data-hex-digit]').forEach((btn) => {
          const val = isHex ? btn.dataset.hexDigit : btn.dataset.binDigit;
          btn.dataset.digit = val;
          btn.textContent = val;
        });
      }
      if (els.recallActionRow) {
        els.recallActionRow.classList.toggle('is-one-line', useOneLineActionRow);
      }
      if (els.btnMobileOpenKeyboardRow) {
        els.btnMobileOpenKeyboardRow.classList.toggle('hidden', !useOneLineActionRow);
      }
      if (els.btnMobileBackspaceRow) {
        els.btnMobileBackspaceRow.classList.toggle('hidden', !useOneLineActionRow);
      }
      els.mobileNumpadDigitBtns.forEach((btn) => {
        const d = btn.dataset.digit;
        if (isBinDirectOnly) {
          btn.disabled = d !== '0' && d !== '1';
        } else if (isHex) {
          btn.disabled = false;
        } else if (useHex16Pad) {
          btn.disabled =
            !binLookup[d] && !Object.keys(binLookup).some((k) => k.startsWith(d));
        } else {
          btn.disabled = false;
        }
      });
    } else if (mobile) {
      const sysInputMode = isHex ? 'text' : 'numeric';
      input.readOnly = false;
      input.setAttribute('inputmode', sysInputMode);
      slotInputs.forEach((inp) => {
        if (!inp) return;
        inp.readOnly = false;
        inp.setAttribute('inputmode', sysInputMode);
        inp.classList.remove('is-mobile-active');
      });
      els.hotkeyHintBar.textContent = '';
      if (els.mobileNumpad) {
        els.mobileNumpad.classList.add('hidden');
        els.mobileNumpad.classList.remove('is-hex16', 'is-bin-bits', 'has-casillero-toggle');
      }
      if (els.recallActionRow) els.recallActionRow.classList.remove('is-one-line');
      if (els.btnMobileOpenKeyboardRow) els.btnMobileOpenKeyboardRow.classList.add('hidden');
      if (els.btnMobileBackspaceRow) els.btnMobileBackspaceRow.classList.add('hidden');
      if (els.btnMobileShowNumpad) els.btnMobileShowNumpad.classList.remove('hidden');
      if (focusSystemKeyboard) {
        if (slotInputs.length > 0) {
          focusRecallSlot(runtime.mobileActiveSlotIdx, 'end');
        } else {
          input.focus();
          const len = input.value.length;
          try {
            input.setSelectionRange(len, len);
          } catch {}
        }
      }
    } else {
      input.readOnly = false;
      input.removeAttribute('inputmode');
      slotInputs.forEach((inp) => {
        if (!inp) return;
        inp.readOnly = false;
        inp.removeAttribute('inputmode');
        inp.classList.remove('is-mobile-active');
      });
      els.hotkeyHintBar.textContent = window.CasilleroManager.getHotkeySummaryText(
        config.discipline,
        getCurrentBinaryGroupSize()
      );
      if (els.mobileNumpad) {
        els.mobileNumpad.classList.add('hidden');
        els.mobileNumpad.classList.remove('is-hex16', 'is-bin-bits', 'has-casillero-toggle');
      }
      if (els.recallActionRow) els.recallActionRow.classList.remove('is-one-line');
      if (els.btnMobileOpenKeyboardRow) els.btnMobileOpenKeyboardRow.classList.add('hidden');
      if (els.btnMobileBackspaceRow) els.btnMobileBackspaceRow.classList.add('hidden');
      if (els.btnMobileShowNumpad) els.btnMobileShowNumpad.classList.add('hidden');
    }
  }

  function appendRecallDigit(digit) {
    if (runtime.phase !== 'RECALL') return;

    if (config.discipline === 'binaries' && isBinaryCasilleroInputActive()) {
      if (!/^[0-9]+$/.test(digit)) return;
      if (runtime.recallUsingSlotMode && runtime.recallSlotInputs.length > 0) {
        const inputs = runtime.recallSlotInputs;
        let idx = Math.max(0, Math.min(inputs.length - 1, runtime.mobileActiveSlotIdx));
        const lookup =
          window.CasilleroManager?.getBinaryNumberLookup?.(getCurrentBinaryGroupSize()) || {};
        const lookupKeys = Object.keys(lookup);
        const hasDedicatedMultiDigitPad = Boolean(els.mobileNumpad?.classList.contains('is-hex16'));
        const isPrefixOfLonger = (seq) =>
          !hasDedicatedMultiDigitPad &&
          lookupKeys.some((k) => k.length > seq.length && k.startsWith(seq));
        const now = performance.now();

        // 1) Intentar completar número de varias cifras en la casilla actual (ej: 1 -> 12)
        if (runtime.recallPending && runtime.recallPending.slotIndex === idx) {
          const pend = runtime.recallPending;
          const keyIsIndependent = Boolean(lookup[digit]);
          const windowMs = keyIsIndependent ? 400 : 650;
          if (now - pend.time <= windowMs) {
            const combined = pend.seq + digit;
            const combinedMapped = lookup[combined];
            const combinedCanExtend = isPrefixOfLonger(combined);
            if (combinedMapped || combinedCanExtend) {
              const inp = inputs[idx];
              if (combinedMapped && inp) {
                runtime.recallSparseSnapshot = null;
                inp.value = combinedMapped.slice(0, Number(inp.dataset.expectedLen) || combinedMapped.length);
                updateRecallSlotVisualState(inp);
                updateAnswerCounter();
                if (combinedCanExtend) {
                  runtime.recallPending = { slotIndex: idx, seq: combined, start: 0, end: inp.value.length, time: now };
                  setMobileActiveRecallSlot(idx, { armReplaceIfFull: false });
                } else {
                  runtime.recallPending = null;
                  if (idx + 1 < inputs.length) {
                    setMobileActiveRecallSlot(idx + 1, { armReplaceIfFull: true });
                  } else {
                    setMobileActiveRecallSlot(idx, { armReplaceIfFull: false });
                  }
                }
              } else {
                runtime.recallPending = { ...pend, seq: combined, time: now };
              }
              return;
            }
          }
          runtime.recallPending = null;
        }

        // 2) Nuevo dígito: si la casilla actual está llena (y no armada para reemplazar), saltar a la siguiente con espacio
        let inp = inputs[idx];
        let expLen = Number(inp?.dataset?.expectedLen) || 1;
        if (!inp) return;
        if (runtime.mobileSlotReplaceOnNextDigit) {
          inp.value = '';
          runtime.mobileSlotReplaceOnNextDigit = false;
        }
        if (inp.value.length >= expLen) {
          if (idx + 1 < inputs.length) {
            idx++;
            inp = inputs[idx];
            expLen = Number(inp.dataset.expectedLen) || 1;
          } else {
            return;
          }
        }

        const mapped = lookup[digit];
        const canExtend = isPrefixOfLonger(digit);
        if (!mapped && !canExtend) return;

        runtime.recallSparseSnapshot = null;
        if (mapped) {
          const room = expLen - inp.value.length;
          const prevVal = inp.value;
          inp.value = (prevVal + mapped.slice(0, room)).slice(0, expLen);
          updateRecallSlotVisualState(inp);
          updateAnswerCounter();
          if (canExtend) {
            runtime.recallPending = {
              slotIndex: idx,
              seq: digit,
              start: prevVal.length,
              end: inp.value.length,
              time: now
            };
            setMobileActiveRecallSlot(idx, { armReplaceIfFull: false });
          } else {
            runtime.recallPending = null;
            if (inp.value.length >= expLen && idx + 1 < inputs.length) {
              setMobileActiveRecallSlot(idx + 1, { armReplaceIfFull: true });
            } else {
              setMobileActiveRecallSlot(idx, { armReplaceIfFull: false });
            }
          }
        } else {
          // Prefijo sin mapeo propio (ej: "1" cuando solo existe "12")
          runtime.recallPending = {
            slotIndex: idx,
            seq: digit,
            start: inp.value.length,
            end: inp.value.length,
            time: now
          };
          setMobileActiveRecallSlot(idx, { armReplaceIfFull: false });
        }
        return;
      }
    }

    if (config.discipline === 'binaries' && digit !== '0' && digit !== '1') return;
    if (config.discipline === 'hex') {
      digit = String(digit || '').toUpperCase();
      if (!/^[0-9A-F]$/.test(digit)) return;
    } else if (config.discipline === 'decimals' && !/^[0-9]$/.test(digit)) {
      return;
    }

    if (runtime.recallUsingSlotMode && runtime.recallSlotInputs.length > 0) {
      const inputs = runtime.recallSlotInputs;
      let idx = Math.max(0, Math.min(inputs.length - 1, runtime.mobileActiveSlotIdx));
      let inp = inputs[idx];
      let expLen = Number(inp?.dataset?.expectedLen) || 1;
      if (!inp) return;

      if (runtime.mobileSlotReplaceOnNextDigit) {
        inp.value = '';
        runtime.mobileSlotReplaceOnNextDigit = false;
      }

      if (inp.value.length >= expLen) {
        if (idx + 1 < inputs.length) {
          const nextInp = inputs[idx + 1];
          const nextExp = Number(nextInp.dataset.expectedLen) || 1;
          if (nextInp.value.length < nextExp) {
            idx++;
            inp = nextInp;
            expLen = nextExp;
          } else {
            return;
          }
        } else {
          return;
        }
      }

      runtime.recallSparseSnapshot = null;
      inp.value += digit;
      updateRecallSlotVisualState(inp);
      updateAnswerCounter();

      if (inp.value.length >= expLen && idx + 1 < inputs.length) {
        setMobileActiveRecallSlot(idx + 1, { armReplaceIfFull: true });
      } else {
        setMobileActiveRecallSlot(idx, { armReplaceIfFull: false });
      }
      return;
    }

    if (els.answerInput.value.length >= runtime.fullSequence.length) return;
    runtime.recallSparseSnapshot = null;
    els.answerInput.value += digit;
    updateAnswerCounter();
  }

  function backspaceRecallDigit() {
    if (runtime.phase !== 'RECALL') return;

    if (runtime.recallUsingSlotMode && runtime.recallSlotInputs.length > 0) {
      const inputs = runtime.recallSlotInputs;
      const idx = Math.max(0, Math.min(inputs.length - 1, runtime.mobileActiveSlotIdx));
      const inp = inputs[idx];
      if (!inp) return;

      runtime.mobileSlotReplaceOnNextDigit = false;
      runtime.recallSparseSnapshot = null;

      if (inp.value.length > 0) {
        inp.value = inp.value.slice(0, -1);
        updateRecallSlotVisualState(inp);
        updateAnswerCounter();
        setMobileActiveRecallSlot(idx, { armReplaceIfFull: false });
      } else if (idx > 0) {
        const prev = inputs[idx - 1];
        if (prev && prev.value.length > 0) {
          prev.value = prev.value.slice(0, -1);
          updateRecallSlotVisualState(prev);
          updateAnswerCounter();
        }
        setMobileActiveRecallSlot(idx - 1, { armReplaceIfFull: false });
      }
      return;
    }

    if (els.answerInput.value.length === 0) return;
    runtime.recallSparseSnapshot = null;
    els.answerInput.value = els.answerInput.value.slice(0, -1);
    updateAnswerCounter();
  }

  function resetRecallSlotsUI() {
    runtime.recallUsingSlotMode = false;
    runtime.recallSlotInputs = [];
    runtime.mobileActiveSlotIdx = 0;
    runtime.mobileSlotReplaceOnNextDigit = false;
    if (els.stage) els.stage.classList.remove('recall-slots-stage');
    if (els.views?.RECALL) els.views.RECALL.classList.remove('slot-recall-mode');
    if (els.recallSlotsBoard) {
      els.recallSlotsBoard.classList.add('hidden');
      els.recallSlotsBoard.classList.remove('free-mode', 'bin-stacked-mode');
      els.recallSlotsBoard.innerHTML = '';
      els.recallSlotsBoard.style.fontSize = '';
      resetBoxFrameStyles(els.recallSlotsBoard);
    }
  }

  function isSlotRecallMode() {
    return Boolean(els.recallSlotsBoard);
  }

  function getAllowedRecallCharRegex() {
    if (config.discipline === 'binaries') return /[^01]/g;
    if (config.discipline === 'hex') return /[^0-9A-Fa-f]/g;
    return /[^0-9]/g;
  }

  function sanitizeRecallText(raw) {
    const cleaned = String(raw || '').replace(getAllowedRecallCharRegex(), '');
    return config.discipline === 'hex' ? cleaned.toUpperCase() : cleaned;
  }

  function updateRecallSlotVisualState(input) {
    if (!input) return;
    const expLen = Number(input.dataset.expectedLen) || 1;
    const len = input.value.length;
    input.classList.toggle('is-partial', len > 0 && len < expLen);
    input.classList.toggle('is-filled', len >= expLen);
  }

  function getRecallTypedCount() {
    if (runtime.recallUsingSlotMode && runtime.recallSlotInputs.length > 0) {
      return runtime.recallSlotInputs.reduce((sum, inp) => sum + inp.value.length, 0);
    }
    return els.answerInput.value.length;
  }

  function getRecallTypedString() {
    if (runtime.recallUsingSlotMode && runtime.recallSlotInputs.length > 0) {
      return runtime.recallSlotInputs
        .map((inp) => {
          const expectedLen = Number(inp.dataset.expectedLen) || 1;
          return (inp.value || '').padEnd(expectedLen, '—');
        })
        .join('');
    }
    return els.answerInput.value;
  }

  function focusRecallSlot(idx, cursorMode = 'end') {
    if (idx < 0 || idx >= runtime.recallSlotInputs.length) return false;
    const target = runtime.recallSlotInputs[idx];
    target.focus();
    try {
      if (cursorMode === 'select') {
        target.select();
      } else if (cursorMode === 'start') {
        target.setSelectionRange(0, 0);
      } else {
        const len = target.value.length;
        target.setSelectionRange(len, len);
      }
    } catch {}
    return true;
  }

  function findSpatialNeighborSlot(fromIdx, direction) {
    const inputs = runtime.recallSlotInputs;
    const current = inputs[fromIdx];
    if (!current) return -1;
    const curRect = current.getBoundingClientRect();
    const cx = curRect.left + curRect.width / 2;
    const cy = curRect.top + curRect.height / 2;

    let bestIdx = -1;
    let bestScore = Infinity;

    for (let i = 0; i < inputs.length; i++) {
      if (i === fromIdx) continue;
      const r = inputs[i].getBoundingClientRect();
      const ix = r.left + r.width / 2;
      const iy = r.top + r.height / 2;
      const dy = iy - cy;
      const dx = ix - cx;
      if (direction === 'up' && dy >= -6) continue;
      if (direction === 'down' && dy <= 6) continue;
      const score = Math.abs(dy) + Math.abs(dx) * 1.4;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function insertRecallTextIntoSlot(slotIdx, text, rStart, rEnd, { pendingSeq = null, time = 0 } = {}) {
    const inputs = runtime.recallSlotInputs;
    const input = inputs[slotIdx];
    if (!input) return false;

    const maxLen = Number(input.dataset.expectedLen) || 1;
    const before = input.value.slice(0, rStart);
    const after = input.value.slice(rEnd);
    const room = maxLen - before.length - after.length;

    if (room <= 0) {
      // Si la casilla ya está llena, intentar pasar a la siguiente si tiene espacio
      if (slotIdx + 1 < inputs.length) {
        const nextInput = inputs[slotIdx + 1];
        const nextMax = Number(nextInput.dataset.expectedLen) || 1;
        if (nextInput.value.length < nextMax) {
          focusRecallSlot(slotIdx + 1, 'end');
          const nPos = nextInput.value.length;
          return insertRecallTextIntoSlot(slotIdx + 1, text, nPos, nPos, { pendingSeq, time });
        }
      }
      return false;
    }

    const head = text.slice(0, room);
    const overflow = text.slice(room);

    input.value = before + head + after;
    const nextPos = before.length + head.length;
    try {
      input.setSelectionRange(nextPos, nextPos);
    } catch {}
    updateRecallSlotVisualState(input);

    if (overflow.length > 0 && slotIdx + 1 < inputs.length) {
      runtime.recallPending = null;
      let cursorIdx = slotIdx + 1;
      let rem = overflow;
      while (rem.length > 0 && cursorIdx < inputs.length) {
        const nextInp = inputs[cursorIdx];
        const nextMax = Number(nextInp.dataset.expectedLen) || 1;
        if (nextInp.value.length >= nextMax) break;
        const avail = nextMax - nextInp.value.length;
        const chunk = rem.slice(0, avail);
        rem = rem.slice(avail);
        nextInp.value += chunk;
        updateRecallSlotVisualState(nextInp);
        if (nextInp.value.length >= nextMax && cursorIdx + 1 < inputs.length && rem.length === 0) {
          focusRecallSlot(cursorIdx + 1, inputs[cursorIdx + 1].value.length > 0 ? 'select' : 'start');
        } else {
          focusRecallSlot(cursorIdx, 'end');
        }
        cursorIdx++;
      }
      updateAnswerCounter();
      return true;
    }

    if (pendingSeq) {
      runtime.recallPending = {
        slotIndex: slotIdx,
        seq: pendingSeq,
        start: before.length,
        end: before.length + head.length,
        time
      };
    } else {
      runtime.recallPending = null;
      if (input.value.length >= maxLen && nextPos >= maxLen && slotIdx + 1 < inputs.length) {
        const nextInp = inputs[slotIdx + 1];
        focusRecallSlot(slotIdx + 1, nextInp.value.length > 0 ? 'select' : 'start');
      }
    }

    updateAnswerCounter();
    return true;
  }

  function bindRecallSlotEvents(input, slotIdx) {
    const allowedRegex = getAllowedRecallCharRegex();
    const expectedLen = Number(input.dataset.expectedLen) || 1;

    input.addEventListener('pointerdown', (e) => {
      if (isMobileViewport() && !runtime.mobileUseSystemKeyboard) {
        e.preventDefault();
        setMobileActiveRecallSlot(slotIdx, { armReplaceIfFull: true });
        return;
      }
      runtime.lastSlotMouseFocusAt = performance.now();
    });

    input.addEventListener('focus', () => {
      runtime.mobileActiveSlotIdx = slotIdx;
      if (isMobileViewport() && !runtime.mobileUseSystemKeyboard) {
        input.blur();
        setMobileActiveRecallSlot(slotIdx, { armReplaceIfFull: true });
        return;
      }
      if (performance.now() - runtime.lastSlotMouseFocusAt > 120 && input.value.length > 0) {
        try {
          input.select();
        } catch {}
      }
    });

    input.addEventListener('input', (e) => {
      const cleaned = sanitizeRecallText(input.value).slice(0, expectedLen);
      if (input.value !== cleaned) {
        input.value = cleaned;
      }
      updateRecallSlotVisualState(input);
      updateAnswerCounter();

      const inputType = e && typeof e.inputType === 'string' ? e.inputType : 'insertText';
      const isDeletion = inputType.startsWith('delete');
      const caret = input.selectionStart ?? input.value.length;
      if (
        !isDeletion &&
        !runtime.recallPending &&
        input.value.length >= expectedLen &&
        caret >= expectedLen &&
        slotIdx + 1 < runtime.recallSlotInputs.length
      ) {
        const nextInp = runtime.recallSlotInputs[slotIdx + 1];
        focusRecallSlot(slotIdx + 1, nextInp.value.length > 0 ? 'select' : 'start');
      }
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      runtime.recallPending = null;
      const raw = e.clipboardData ? e.clipboardData.getData('text') : '';
      const cleaned = sanitizeRecallText(raw);
      if (!cleaned) return;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      insertRecallTextIntoSlot(slotIdx, cleaned, start, end);
    });

    input.addEventListener('keydown', (e) => {
      const normKey = normalizeEventKey(e);

      if (normKey === config.hotkeys.submit || e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        runtime.recallPending = null;
        submitSlowAnswer();
        return;
      }

      if (normKey === config.hotkeys.cancel) {
        runtime.recallPending = null;
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;

      if (e.key === 'Backspace') {
        runtime.recallPending = null;
        if (start === 0 && end === 0 && slotIdx > 0) {
          e.preventDefault();
          const prev = runtime.recallSlotInputs[slotIdx - 1];
          if (prev && prev.value.length > 0) {
            prev.value = prev.value.slice(0, -1);
            updateRecallSlotVisualState(prev);
            updateAnswerCounter();
          }
          focusRecallSlot(slotIdx - 1, 'end');
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        runtime.recallPending = null;
        if (start === 0 && end === 0 && slotIdx > 0) {
          e.preventDefault();
          focusRecallSlot(slotIdx - 1, 'end');
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        runtime.recallPending = null;
        if (start === input.value.length && end === input.value.length && slotIdx + 1 < runtime.recallSlotInputs.length) {
          e.preventDefault();
          focusRecallSlot(slotIdx + 1, 'start');
        }
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        runtime.recallPending = null;
        const targetIdx = findSpatialNeighborSlot(slotIdx, e.key === 'ArrowUp' ? 'up' : 'down');
        if (targetIdx !== -1) {
          e.preventDefault();
          focusRecallSlot(targetIdx, 'select');
        }
        return;
      }

      if (e.key === 'Tab') {
        runtime.recallPending = null;
        const total = runtime.recallSlotInputs.length;
        if (total > 1) {
          if (!e.shiftKey && slotIdx === total - 1) {
            e.preventDefault();
            const firstInp = runtime.recallSlotInputs[0];
            focusRecallSlot(0, firstInp.value.length > 0 ? 'select' : 'start');
          } else if (e.shiftKey && slotIdx === 0) {
            e.preventDefault();
            const lastInp = runtime.recallSlotInputs[total - 1];
            focusRecallSlot(total - 1, lastInp.value.length > 0 ? 'select' : 'start');
          }
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Home' || e.key === 'End' || e.key === 'Escape') {
        runtime.recallPending = null;
        return;
      }

      if (e.key.length !== 1) return;

      const keyLower = e.key.toLowerCase();
      const lookup = window.CasilleroManager.getHotkeyLookup(config.discipline, getCurrentBinaryGroupSize());
      const lookupKeys = Object.keys(lookup);
      const isPrefixOfLonger = (seq) => lookupKeys.some((k) => k.length > seq.length && k.startsWith(seq));
      const now = performance.now();

      // 1) Completar dígrafo abierto en esta misma casilla
      if (runtime.recallPending && runtime.recallPending.slotIndex === slotIdx) {
        const pend = runtime.recallPending;
        const cursorMatches = start === pend.end && end === pend.end;
        const keyIsIndependent = Boolean(lookup[keyLower]);
        const windowMs = keyIsIndependent ? 320 : 550;

        if (cursorMatches && now - pend.time <= windowMs) {
          const combined = pend.seq + keyLower;
          const combinedMapped = lookup[combined];
          const combinedCanExtend = isPrefixOfLonger(combined);

          if (combinedMapped || combinedCanExtend) {
            e.preventDefault();
            if (combinedMapped) {
              insertRecallTextIntoSlot(slotIdx, combinedMapped, pend.start, pend.end, {
                pendingSeq: combinedCanExtend ? combined : null,
                time: now
              });
            } else {
              runtime.recallPending = { ...pend, seq: combined, time: now };
            }
            return;
          }
        }
        runtime.recallPending = null;
      }

      // 2) Procesar tecla actual
      const mapped = lookup[keyLower];
      const isDirectDigit =
        config.discipline === 'binaries'
          ? /^[01]$/.test(e.key)
          : config.discipline === 'hex'
            ? /^[0-9a-fA-F]$/.test(e.key)
            : /^[0-9]$/.test(e.key);
      const directChar = config.discipline === 'hex' && isDirectDigit ? e.key.toUpperCase() : e.key;
      const toInsert = mapped ?? (isDirectDigit ? directChar : null);
      const canExtend = isPrefixOfLonger(keyLower);

      if (!toInsert && !canExtend) {
        e.preventDefault();
        return;
      }

      // En binarios, si pulsa una consonante/atajo del casillero sobre una casilla seleccionada,
      // reemplazarla limpiamente; los bits 0 y 1 siempre pasan como dígitos directos.
      if (config.discipline === 'binaries' && mapped) {
        e.preventDefault();
        const replaceWhole = start === 0 && end === input.value.length;
        const useStart = replaceWhole ? 0 : start;
        const useEnd = replaceWhole ? input.value.length : end;
        insertRecallTextIntoSlot(slotIdx, mapped, useStart, useEnd, {
          pendingSeq: canExtend ? keyLower : null,
          time: now
        });
        return;
      }

      // Para dígitos directos sin atajo de Casillero, delegar al flujo nativo del <input>
      // (evita duplicados en ciertos entornos y permite autocompletado/IME uniforme en 'input')
      if (!mapped && isDirectDigit && !canExtend && config.discipline !== 'hex') {
        const room = expectedLen - start - (input.value.length - end);
        if (room > 0) {
          return;
        }
        if (start === end && start >= expectedLen && slotIdx + 1 < runtime.recallSlotInputs.length) {
          const nextInp = runtime.recallSlotInputs[slotIdx + 1];
          const nextMax = Number(nextInp.dataset.expectedLen) || 1;
          if (nextInp.value.length < nextMax) {
            focusRecallSlot(slotIdx + 1, 'end');
            return;
          }
        }
        e.preventDefault();
        return;
      }

      e.preventDefault();

      if (toInsert) {
        insertRecallTextIntoSlot(slotIdx, toInsert, start, end, {
          pendingSeq: canExtend ? keyLower : null,
          time: now
        });
      } else if (canExtend) {
        runtime.recallPending = { slotIndex: slotIdx, seq: keyLower, start, end, time: now };
      }
    });
  }

  function createRecallSlotInput(slotIdx, itemStr, pos = null) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'recall-slot-input';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.maxLength = itemStr.length;
    input.dataset.slotIndex = String(slotIdx);
    input.dataset.expectedLen = String(itemStr.length);
    input.style.setProperty('--slot-chars', String(itemStr.length));
    input.setAttribute('aria-label', `Posición ${slotIdx + 1} de ${runtime.currentItems.length}`);
    if (pos) {
      input.style.left = `${pos.x}%`;
      input.style.top = `${pos.y}%`;
      if (pos.alignMissing > 0) {
        input.style.setProperty('--slot-align-missing', String(pos.alignMissing));
      }
    }
    bindRecallSlotEvents(input, slotIdx);
    runtime.recallSlotInputs[slotIdx] = input;
    return input;
  }

  function renderRecallSlotsBoard(items, preservedValues = null) {
    const board = els.recallSlotsBoard;
    if (!board) return;

    board.innerHTML = '';
    board.classList.remove('hidden', 'free-mode', 'bin-stacked-mode');
    resetBoxFrameStyles(board);
    const mobile = isMobileViewport();
    const baseFs = getEffectiveFontSize(config.fontSize, isFreeModeActive());
    board.style.fontSize = `${baseFs}px`;
    runtime.recallSlotInputs = new Array(items.length);

    const stageW = els.stage.clientWidth || getStageReferenceDimensions().refW;
    const stageH = els.stage.clientHeight || getStageReferenceDimensions().refH;
    const boardW = board.clientWidth || stageW;
    const boardH = board.clientHeight || stageH;
    let effectiveFs = baseFs;
    let slots = null;

    if (isFreeModeActive()) {
      if (mobile) {
        const mobileScale = Math.min(0.92, boardW / stageW, (boardH / stageH) * 1.15);
        effectiveFs = Math.max(12, Math.round(baseFs * mobileScale * 10) / 10);
      } else {
        const metrics = applyFlexBoardFreeFrame(board, boardW, boardH, config.fontSize);
        effectiveFs = Math.max(10, metrics.fontSize);
      }
      board.style.fontSize = `${effectiveFs}px`;
      slots = getWorkingFreeSlots(config.discipline, items.length);
    } else {
      const charsPerItem = getCurrentCharsPerItem();
      const layoutOrGroup = getCurrentDisciplineLayout();
      if (mobile) {
        const fixedMaxCols = getMobileTrainingMaxCols(
          config.discipline,
          items.length,
          charsPerItem,
          layoutOrGroup,
          baseFs
        );
        effectiveFs = computeStandardMobileFontSize(
          config.discipline,
          items.length,
          charsPerItem,
          layoutOrGroup,
          boardW,
          boardH,
          baseFs,
          { fixedMaxCols }
        );
        board.style.fontSize = `${effectiveFs}px`;
        slots = buildStandardSlots(config.discipline, items.length, charsPerItem, layoutOrGroup, {
          refW: boardW,
          refH: boardH,
          minVerticalRoom: true,
          fontSize: effectiveFs,
          fixedMaxCols
        });
      } else {
        const desktopScale = Math.min(1, boardW / stageW, boardH / stageH);
        const scaledBase = Math.max(10, Math.round(baseFs * desktopScale * 10) / 10);
        const targetW = Math.round(stageW * desktopScale);
        effectiveFs = computeStandardDesktopFontSize(
          config.discipline,
          items.length,
          charsPerItem,
          layoutOrGroup,
          targetW,
          boardH,
          scaledBase,
          { minVerticalRoom: true }
        );
        board.style.fontSize = `${effectiveFs}px`;
        slots = buildStandardSlots(config.discipline, items.length, charsPerItem, layoutOrGroup, {
          refW: targetW,
          refH: boardH,
          minVerticalRoom: true,
          fontSize: effectiveFs
        });
      }
    }

    if (slots) {
      board.classList.add('free-mode');
      const baseGroupSize = getCurrentCharsPerItem();
      const baseRows = getCurrentDisciplineRows(config.discipline);
      const legacyFlat =
        isFreeModeActive() &&
        isLegacyFlatBinarySlots(slots, items.reduce((a, s) => a + s.length, 0), baseGroupSize, baseRows);
      const effRows = legacyFlat ? 1 : baseRows;
      runtime.recallSlotInputs = [];
      let inputIdx = 0;
      const frag = document.createDocumentFragment();
      items.forEach((itemStr, idx) => {
        const pos = slots[idx] || { x: 50, y: 50 };
        const safeX = roundCoord(Math.max(0, Math.min(100, Number(pos.x) || 0)));
        const safeY = roundCoord(Math.max(0, Math.min(100, Number(pos.y) || 0)));
        const mat = getSlotDisplayMatrix(pos, config.discipline, baseGroupSize, effRows);
        if (mat.rows > 1) {
          const wrap = document.createElement('div');
          wrap.className = 'recall-matrix-slot';
          wrap.style.left = `${safeX}%`;
          wrap.style.top = `${safeY}%`;
          wrap.style.setProperty('--matrix-cols', String(mat.cols));
          for (let r = 0; r < mat.rows; r++) {
            const rowSlice = itemStr.slice(r * mat.cols, (r + 1) * mat.cols);
            if (rowSlice.length > 0) {
              const curIdx = inputIdx++;
              const inp = createRecallSlotInput(curIdx, rowSlice, null);
              if (preservedValues && typeof preservedValues[curIdx] === 'string') {
                inp.value = preservedValues[curIdx].slice(0, rowSlice.length);
                updateRecallSlotVisualState(inp);
              }
              wrap.appendChild(inp);
            } else {
              const spacer = document.createElement('span');
              spacer.className = 'recall-matrix-spacer';
              spacer.setAttribute('aria-hidden', 'true');
              wrap.appendChild(spacer);
            }
          }
          frag.appendChild(wrap);
        } else {
          const curIdx = inputIdx++;
          const alignMissing = getDecimalSlotAlignMissingChars(itemStr.length, pos, baseGroupSize);
          const inp = createRecallSlotInput(curIdx, itemStr, { x: safeX, y: safeY, alignMissing });
          if (preservedValues && typeof preservedValues[curIdx] === 'string') {
            inp.value = preservedValues[curIdx].slice(0, itemStr.length);
            updateRecallSlotVisualState(inp);
          }
          frag.appendChild(inp);
        }
      });
      board.appendChild(frag);
    }
  }

  function getCardSuitKeyMap() {
    return { ...DEFAULT_CONFIG.cardSuitKeys, ...(config.cardSuitKeys || {}) };
  }

  function getCardsRecallMethodAvailability() {
    const dicts = window.CasilleroManager?.getCardsRecallDicts?.() || {
      cards52: [],
      pao: [],
      suitQuads: [],
      rankPairs: []
    };
    const grp = Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
    const can52 = dicts.cards52.length > 0;
    const canPao = grp === 3 && dicts.pao.length > 0;
    const canPalos4 = grp === 4 && dicts.suitQuads.length > 0 && dicts.rankPairs.length > 0;
    return {
      dicts,
      keyboard: { ok: true, reason: '' },
      cas52: { ok: can52, reason: can52 ? '' : 'Rellena el casillero de 52 cartas' },
      pao: {
        ok: canPao,
        reason: grp !== 3 ? 'PAO requiere agrupación 3' : 'Rellena el casillero PAO'
      },
      palos4: {
        ok: canPalos4,
        reason:
          grp !== 4
            ? 'Palos·Par·Par requiere agrupación 4'
            : 'Rellena Cuartetos de palos y Pares de números'
      }
    };
  }

  function getEffectiveCardRecallMethod() {
    const avail = getCardsRecallMethodAvailability();
    const m = config.cardRecallMethod || 'keyboard';
    return avail[m]?.ok ? m : 'keyboard';
  }

  function updateCardsRecallMethodUI() {
    if (!els.cardsRecallMethodBtns) return;
    const avail = getCardsRecallMethodAvailability();
    const eff = getEffectiveCardRecallMethod();
    els.cardsRecallMethodBtns.forEach((btn) => {
      const m = btn.dataset.cardRecall;
      const info = avail[m] || { ok: false, reason: '' };
      btn.disabled = !info.ok;
      btn.title = info.ok ? '' : info.reason;
      btn.classList.toggle('active', m === eff);
    });
  }

  function syncCardRecallEnteredFromCards() {
    const cards = runtime.cardRecallCards || [];
    runtime.cardRecallEntered = cards.map((c) => (c && c.rank && c.suit ? c.rank + c.suit : ''));
    while (
      runtime.cardRecallEntered.length > 0 &&
      !runtime.cardRecallEntered[runtime.cardRecallEntered.length - 1]
    ) {
      runtime.cardRecallEntered.pop();
    }
  }

  function getFilledCardRecallCount() {
    return (runtime.cardRecallCards || []).filter((c) => c && c.rank && c.suit).length;
  }

  function getCardRecallNextCursor() {
    const cards = runtime.cardRecallCards || [];
    const pref = runtime.cardRecallCursorIdx;
    if (Number.isInteger(pref) && pref >= 0 && pref < cards.length) {
      const c = cards[pref];
      if (!c || !c.rank || !c.suit) return pref;
    }
    return cards.findIndex((c) => !c || !c.rank || !c.suit);
  }

  function advanceCardRecallCursor(fromIdx) {
    const cards = runtime.cardRecallCards || [];
    for (let i = fromIdx + 1; i < cards.length; i++) {
      if (!cards[i] || !cards[i].rank || !cards[i].suit) {
        runtime.cardRecallCursorIdx = i;
        return;
      }
    }
    const first = cards.findIndex((c) => !c || !c.rank || !c.suit);
    runtime.cardRecallCursorIdx = first === -1 ? null : first;
  }

  function getCardCasBlockState(method) {
    const cards = runtime.cardRecallCards || [];
    const total = cards.length;
    const pref = runtime.cardRecallCursorIdx;
    if (method === 'palos4') {
      const checkBlock = (b) => {
        const bIdx = Math.floor(b / 4);
        const end = Math.min(total, b + 4);
        const needSuits = cards.slice(b, end).some((c) => !c.suit);
        if (needSuits) return { blockStart: b, bIdx, step: 'quad', end };
        if (b + 1 < end && (!cards[b].rank || !cards[b + 1].rank)) {
          return { blockStart: b, bIdx, step: 'p1', end };
        }
        if (b + 2 < end) {
          const needP2 = cards.slice(b + 2, end).some((c) => !c.rank);
          if (needP2) return { blockStart: b, bIdx, step: 'p2', end };
        }
        return null;
      };
      const startBlock =
        Number.isInteger(pref) && pref >= 0 && pref < total ? Math.floor(pref / 4) * 4 : 0;
      for (let b = startBlock; b < total; b += 4) {
        const res = checkBlock(b);
        if (res) return res;
      }
      for (let b = 0; b < startBlock; b += 4) {
        const res = checkBlock(b);
        if (res) return res;
      }
      return { blockStart: -1, bIdx: -1, step: 'done', end: total };
    }
    if (method === 'pao') {
      const checkBlock = (b) => {
        const bIdx = Math.floor(b / 3);
        const end = Math.min(total, b + 3);
        if (b < end && (!cards[b].rank || !cards[b].suit)) return { blockStart: b, bIdx, step: 'p', end };
        if (b + 1 < end && (!cards[b + 1].rank || !cards[b + 1].suit)) return { blockStart: b, bIdx, step: 'a', end };
        if (b + 2 < end && (!cards[b + 2].rank || !cards[b + 2].suit)) return { blockStart: b, bIdx, step: 'o', end };
        return null;
      };
      const startBlock =
        Number.isInteger(pref) && pref >= 0 && pref < total ? Math.floor(pref / 3) * 3 : 0;
      for (let b = startBlock; b < total; b += 3) {
        const res = checkBlock(b);
        if (res) return res;
      }
      for (let b = 0; b < startBlock; b += 3) {
        const res = checkBlock(b);
        if (res) return res;
      }
      return { blockStart: -1, bIdx: -1, step: 'done', end: total };
    }
    const idx = getCardRecallNextCursor();
    return idx === -1
      ? { blockStart: -1, bIdx: -1, step: 'done', end: total }
      : { blockStart: idx, bIdx: idx, step: 'card', end: idx + 1 };
  }

  function computeCardsProportionalFrame(cardsLayout, availW, availH) {
    const mobile = isMobileViewport();
    const stageW = els.stage?.clientWidth || cardsLayout.refDims?.refW || (mobile ? 360 : 760);
    const stageH = els.stage?.clientHeight || cardsLayout.refDims?.refH || (mobile ? 600 : 500);
    let fullW = cardsLayout.refDims?.refW || stageW;
    let fullH = cardsLayout.refDims?.refH || stageH;
    let origFs = cardsLayout.isPanelLayout
      ? getEffectiveFontSize(config.fontSize, true)
      : (cardsLayout.standard?.fontSize || cardsLayout.displayFontSize);
    if (cardsLayout.isPanelLayout && !mobile) {
      const frame = getDesktopFreeFrameMetrics(stageW, stageH, config.fontSize);
      fullW = frame.frameW;
      fullH = frame.frameH;
      origFs = frame.fontSize;
    }

    // Recortar el marco útil al bounding box real donde existen grupos de cartas
    let cropLeft = 0;
    let cropTop = 0;
    let boxW = fullW;
    let boxH = fullH;
    const groups = Array.isArray(cardsLayout.groups) ? cardsLayout.groups : [];
    const slots = Array.isArray(cardsLayout.slots) ? cardsLayout.slots : [];
    if (groups.length > 0 && slots.length > 0) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const fallbackGrp = Math.max(1, Number(cardsLayout.groupSize) || 2);
      groups.forEach((group, i) => {
        const sl = slots[i];
        if (!sl) return;
        const planned = Math.max(1, Number(sl.size) || fallbackGrp);
        const cx = ((Number(sl.x) || 50) / 100) * fullW;
        const cy = ((Number(sl.y) || 50) / 100) * fullH;
        const slotW = (planned * 1.74 + Math.max(0, planned - 1) * 0.1) * origFs;
        const slotH = 1.12 * origFs;
        minX = Math.min(minX, cx - slotW / 2);
        maxX = Math.max(maxX, cx + slotW / 2);
        minY = Math.min(minY, cy - slotH / 2);
        maxY = Math.max(maxY, cy + slotH / 2);
      });
      if (Number.isFinite(minX) && Number.isFinite(maxX) && Number.isFinite(minY) && Number.isFinite(maxY)) {
        const pad = 10;
        cropLeft = Math.max(0, minX - pad);
        const cropRight = Math.min(fullW, maxX + pad);
        cropTop = Math.max(0, minY - pad);
        const cropBottom = Math.min(fullH, maxY + pad);
        boxW = Math.max(40, cropRight - cropLeft);
        boxH = Math.max(40, cropBottom - cropTop);
      }
    }

    const safeAvailW = Math.max(160, availW || stageW);
    const safeAvailH = Math.max(140, availH || Math.max(180, stageH - (mobile ? 230 : 160)));
    const scale = Math.min(1, safeAvailW / Math.max(1, boxW), safeAvailH / Math.max(1, boxH));
    const mapSlot = (sl) => {
      const cx = ((Number(sl?.x) || 50) / 100) * fullW;
      const cy = ((Number(sl?.y) || 50) / 100) * fullH;
      return {
        x: roundCoord(((cx - cropLeft) / Math.max(1, boxW)) * 100),
        y: roundCoord(((cy - cropTop) / Math.max(1, boxH)) * 100)
      };
    };
    return {
      origW: Math.round(boxW),
      origH: Math.round(boxH),
      origFs: Math.max(8, Math.round(origFs * 10) / 10),
      scale,
      fitW: Math.round(boxW * scale),
      fitH: Math.round(boxH * scale),
      fontSize: Math.max(7, Math.round(origFs * scale * 10) / 10),
      mapSlot
    };
  }

  function scrollActiveCardSlotIntoView() {
    if (!els.cardsRecallStageFit || !els.cardsRecallSlots) return;
    if (!els.cardsRecallStageFit.classList.contains('is-mobile-scroll')) return;
    const activeSlot = els.cardsRecallSlots.querySelector('.cards-recall-slot.is-cursor');
    if (!activeSlot) return;
    const hostRect = els.cardsRecallStageFit.getBoundingClientRect();
    const slotRect = activeSlot.getBoundingClientRect();
    if (!hostRect.height) return;
    const relTop = slotRect.top - hostRect.top + els.cardsRecallStageFit.scrollTop;
    const targetTop = Math.max(0, relTop - hostRect.height / 2 + slotRect.height / 2);
    els.cardsRecallStageFit.scrollTo({ top: targetTop, behavior: 'smooth' });
  }

  function extractRecallConsonants(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z]/g, '')
      .replace(/[aeiou]/g, '');
  }

  function applyCardsCasEntry(entry) {
    const method = getEffectiveCardRecallMethod();
    const st = getCardCasBlockState(method);
    if (st.step === 'done') return;
    const cards = runtime.cardRecallCards;
    if (!runtime.cardRecallBlockWords[st.bIdx]) {
      runtime.cardRecallBlockWords[st.bIdx] = {};
    }
    const bw = runtime.cardRecallBlockWords[st.bIdx];
    if (method === 'palos4') {
      if (st.step === 'quad') {
        entry.code.split('').forEach((sid, k) => {
          if (st.blockStart + k < cards.length) cards[st.blockStart + k].suit = sid;
        });
        bw.quad = entry.word;
      } else if (st.step === 'p1') {
        const [r1, r2] = entry.code.split('|');
        if (st.blockStart < cards.length) cards[st.blockStart].rank = r1;
        if (st.blockStart + 1 < cards.length) cards[st.blockStart + 1].rank = r2;
        bw.p1 = entry.word;
      } else if (st.step === 'p2') {
        const [r3, r4] = entry.code.split('|');
        if (st.blockStart + 2 < cards.length) cards[st.blockStart + 2].rank = r3;
        if (st.blockStart + 3 < cards.length) cards[st.blockStart + 3].rank = r4;
        bw.p2 = entry.word;
      }
    } else if (method === 'pao') {
      const offset = st.step === 'p' ? 0 : st.step === 'a' ? 1 : 2;
      const idx = st.blockStart + offset;
      if (idx < cards.length) {
        cards[idx] = { rank: entry.code.slice(0, -1), suit: entry.code.slice(-1) };
      }
      bw[st.step] = entry.word;
    } else if (method === 'cas52') {
      const idx = st.blockStart;
      if (idx < cards.length) {
        cards[idx] = { rank: entry.code.slice(0, -1), suit: entry.code.slice(-1) };
        advanceCardRecallCursor(idx);
      }
    }
    syncCardRecallEnteredFromCards();
    if (els.cardsCasInput) els.cardsCasInput.value = '';
    renderCardsRecallUI();
    updateAnswerCounter();
    if (els.cardsCasInput && runtime.cardRecallActiveInput === 'casillero') {
      els.cardsCasInput.focus();
    }
  }

  function renderCardsCasMatches() {
    if (!els.cardsCasMatches || !els.cardsCasInput) return;
    const method = getEffectiveCardRecallMethod();
    const st = getCardCasBlockState(method);
    els.cardsCasMatches.innerHTML = '';
    if (st.step === 'done') {
      if (els.cardsRecallCasPad) els.cardsRecallCasPad.classList.remove('has-matches');
      return;
    }
    const dicts = getCardsRecallMethodAvailability().dicts;
    let list = [];
    if (method === 'palos4') {
      list = st.step === 'quad' ? dicts.suitQuads : dicts.rankPairs;
    } else if (method === 'pao') {
      list = dicts.pao
        .filter((e) => e[st.step])
        .map((e) => ({ code: e.code, word: e[st.step], cons: e[`${st.step}Cons`] }));
    } else if (method === 'cas52') {
      list = dicts.cards52;
    }
    const raw = els.cardsCasInput.value.trim();
    const qCons = extractRecallConsonants(raw);
    const qLower = raw.toLowerCase();
    const filtered = raw
      ? list.filter(
          (it) =>
            (qCons && it.cons.startsWith(qCons)) ||
            it.word.toLowerCase().startsWith(qLower)
        )
      : [];
    if (raw.length >= 2) {
      const exact = list.filter(
        (it) => (qCons && it.cons === qCons) || it.word.toLowerCase() === qLower
      );
      if (exact.length === 1 && filtered.length === 1) {
        applyCardsCasEntry(exact[0]);
        return;
      }
    }
    filtered.slice(0, 8).forEach((it) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cards-cas-match-chip';
      let visual = '';
      if (method === 'palos4' && st.step === 'quad') {
        visual = formatCardSuitSeqHTML(it.code, config.cardColorMode);
      } else if (method === 'palos4') {
        visual = escapeHtml(it.code.replace('|', ' · '));
      } else {
        visual = formatCardTokenHTML(it.code, config.cardColorMode);
      }
      chip.innerHTML = `<span>${escapeHtml(it.word)}</span> <kbd>${escapeHtml(it.cons)}</kbd> → ${visual}`;
      chip.addEventListener('click', () => applyCardsCasEntry(it));
      els.cardsCasMatches.appendChild(chip);
    });
    if (els.cardsRecallCasPad) {
      els.cardsRecallCasPad.classList.toggle('has-matches', filtered.length > 0);
    }
  }

  function renderCardsRecallUI() {
    if (!els.cardsRecallWrap) return;
    const total = runtime.currentItems.length;
    if (!Array.isArray(runtime.cardRecallCards) || runtime.cardRecallCards.length !== total) {
      runtime.cardRecallCards = Array.from({ length: total }, () => ({ rank: null, suit: null }));
    }
    syncCardRecallEnteredFromCards();
    const cards = runtime.cardRecallCards;
    const gSize = Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
    const cardsLayout = getCardsSequenceDisplayLayout(runtime.currentItems);
    runtime.cardsRecallDisplayLayout = cardsLayout;
    const method = getEffectiveCardRecallMethod();
    const hasCasOption = method !== 'keyboard';
    const useCasPad = hasCasOption && runtime.cardRecallActiveInput === 'casillero';
    const cursorIdx = getCardRecallNextCursor();
    const filledCount = getFilledCardRecallCount();
    const casSt = useCasPad ? getCardCasBlockState(method) : null;

    if (els.cardsRecallModeSeg) {
      els.cardsRecallModeSeg.classList.toggle('hidden', !hasCasOption);
      if (els.btnCardsModeCas) els.btnCardsModeCas.classList.toggle('active', useCasPad);
      if (els.btnCardsModeKbd) els.btnCardsModeKbd.classList.toggle('active', !useCasPad);
    }

    if (els.cardsRecallPhasePill) {
      if (useCasPad && casSt && casSt.step !== 'done' && (method === 'palos4' || method === 'pao')) {
        els.cardsRecallPhasePill.classList.remove('hidden');
        els.cardsRecallPhasePill.textContent = `Bloque ${casSt.bIdx + 1}`;
      } else {
        els.cardsRecallPhasePill.classList.add('hidden');
      }
    }

    if (els.cardsPendingRank) {
      const pending = !useCasPad ? runtime.cardRecallPendingRank : null;
      els.cardsPendingRank.textContent = pending ? pending : '';
      els.cardsPendingRank.classList.toggle('hidden', useCasPad);
      els.cardsPendingRank.classList.toggle('is-empty', !pending);
    }

    if (els.cardsKeysMap) {
      els.cardsKeysMap.classList.toggle('hidden', useCasPad);
      if (!useCasPad) {
        const activeSuitKeyId =
          document.activeElement &&
          els.cardsKeysMap.contains(document.activeElement) &&
          document.activeElement.dataset?.suitKeyId
            ? document.activeElement.dataset.suitKeyId
            : null;
        if (!activeSuitKeyId) {
          els.cardsKeysMap.innerHTML = '';
          const suitKeys = getCardSuitKeyMap();
          const orderedSuits = getOrderedCardSuits();
          orderedSuits.forEach((s, suitIdx) => {
            const chip = document.createElement('label');
            chip.className = 'cards-key-chip';
            chip.innerHTML = `${formatCardSuitTokenHTML(s.id, config.cardColorMode)} <input type="text" maxlength="1" data-suit-key-id="${s.id}" value="${escapeHtml(suitKeys[s.id] || '')}" />`;
            const inp = chip.querySelector('input');
            inp.addEventListener('focus', () => inp.select());
            inp.addEventListener('input', () => {
              const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 1);
              inp.value = v;
              if (v) {
                if (!config.cardSuitKeys) config.cardSuitKeys = { ...DEFAULT_CONFIG.cardSuitKeys };
                config.cardSuitKeys[s.id] = v;
                persistConfig();
                const mobileBtn = els.cardsRecallSuits?.querySelector(`[data-suit-id="${s.id}"] kbd`);
                if (mobileBtn) mobileBtn.textContent = v;
              }
            });
            inp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                inp.blur();
                return;
              }
              if (e.key === 'Tab') {
                const inputs = Array.from(els.cardsKeysMap.querySelectorAll('input'));
                const nextIdx = suitIdx + (e.shiftKey ? -1 : 1);
                if (nextIdx >= 0 && nextIdx < inputs.length) {
                  e.preventDefault();
                  inputs[nextIdx].focus();
                  inputs[nextIdx].select();
                } else {
                  e.preventDefault();
                  inp.blur();
                }
              }
            });
            els.cardsKeysMap.appendChild(chip);
          });
        }
      }
    }

    if (els.cardsCasInlineWrap) els.cardsCasInlineWrap.classList.toggle('hidden', !useCasPad);
    if (els.cardsRecallKbdPad) els.cardsRecallKbdPad.classList.toggle('hidden', useCasPad);
    if (els.cardsRecallCasPad) els.cardsRecallCasPad.classList.toggle('hidden', !useCasPad);

    if (els.cardsRecallSlots) {
      const useSpatialBoard = true;
      els.cardsRecallSlots.innerHTML = '';
      els.cardsRecallSlots.classList.toggle('uses-training-layout', !useSpatialBoard);
      els.cardsRecallSlots.classList.toggle('uses-panel-layout', useSpatialBoard);
      els.cardsRecallSlots.style.setProperty('--cards-layout-aspect', String(cardsLayout.panelAspect));
      els.cardsRecallSlots.style.removeProperty('--cards-recall-rows');
      els.cardsRecallSlots.style.setProperty('--cards-display-font-size', `${cardsLayout.displayFontSize}px`);
      const cropMetrics = computeCardsProportionalFrame(cardsLayout);
      const frag = document.createDocumentFragment();
      let cardIdx = 0;
      cardsLayout.groups.forEach((group, groupIdx) => {
        const layoutSlot = cardsLayout.slots[groupIdx] || {};
        const plannedGroupSize = Math.max(1, Number(layoutSlot.size) || gSize);
        const pill = document.createElement('div');
        pill.className = `cards-recall-cluster${useSpatialBoard ? ' is-positioned' : ''}`;
        pill.style.setProperty('--cards-group-size', String(plannedGroupSize));
        pill.style.setProperty('--cards-actual-size', String(group.length));
        if (group.length < plannedGroupSize) pill.classList.add('is-partial-group');
        if (useSpatialBoard) {
          const mapped = cropMetrics.mapSlot(layoutSlot);
          pill.style.left = `${mapped.x}%`;
          pill.style.top = `${mapped.y}%`;
        }

        group.forEach(() => {
          const idx = cardIdx++;
          const c = cards[idx] || { rank: null, suit: null };
          const isFull = Boolean(c.rank && c.suit);
          const isPartial = Boolean((c.rank || c.suit) && !isFull);
          let isCur = false;
          if (!useCasPad) {
            isCur = idx === cursorIdx;
          } else if (casSt && casSt.step !== 'done') {
            if (method === 'cas52') {
              isCur = idx === casSt.blockStart;
            } else if (method === 'pao') {
              const off = casSt.step === 'p' ? 0 : casSt.step === 'a' ? 1 : 2;
              isCur = idx === casSt.blockStart + off;
            } else if (method === 'palos4') {
              if (casSt.step === 'quad') isCur = idx >= casSt.blockStart && idx < casSt.end;
              else if (casSt.step === 'p1') isCur = idx === casSt.blockStart || idx === casSt.blockStart + 1;
              else if (casSt.step === 'p2') isCur = idx >= casSt.blockStart + 2 && idx < casSt.end;
            }
          }
          const slotBtn = document.createElement('button');
          slotBtn.type = 'button';
          slotBtn.className = `cards-recall-slot${isFull ? ' is-filled' : isPartial ? ' is-partial' : ''}${isCur ? ' is-cursor' : ''}`;
          if (isFull) {
            slotBtn.innerHTML = formatCardTokenHTML(c.rank + c.suit, config.cardColorMode);
            slotBtn.title = 'Clic para borrar y editar esta casilla';
          } else if (c.rank) {
            slotBtn.innerHTML = `<span class="card-rank">${escapeHtml(c.rank)}</span><span class="cards-slot-placeholder">?</span>`;
            slotBtn.title = 'Clic para editar esta casilla';
          } else if (c.suit) {
            slotBtn.innerHTML = `<span class="cards-slot-placeholder">?</span>${formatCardSuitTokenHTML(c.suit, config.cardColorMode)}`;
            slotBtn.title = 'Clic para editar esta casilla';
          } else {
            slotBtn.innerHTML = `<span class="cards-slot-placeholder">${idx + 1}</span>`;
            slotBtn.title = 'Clic para escribir en esta casilla';
          }
          slotBtn.addEventListener('click', () => {
            if (isFull || isPartial) {
              runtime.cardRecallCards[idx] = { rank: null, suit: null };
              updateAnswerCounter();
            }
            runtime.cardRecallCursorIdx = idx;
            runtime.cardRecallPendingRank = null;
            renderCardsRecallUI();
            if (useCasPad && els.cardsCasInput) {
              els.cardsCasInput.focus();
            }
          });
          pill.appendChild(slotBtn);
        });
        frag.appendChild(pill);
      });
      els.cardsRecallSlots.appendChild(frag);
    }

    if (!useCasPad) {
      if (els.cardsRecallRanks) {
        els.cardsRecallRanks.innerHTML = '';
        CARD_RANKS.forEach((rank) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `cards-pad-rank-btn${runtime.cardRecallPendingRank === rank ? ' active' : ''}`;
          btn.textContent = rank;
          btn.addEventListener('click', () => handleCardRecallRank(rank));
          els.cardsRecallRanks.appendChild(btn);
        });
        const undoInline = document.createElement('button');
        undoInline.type = 'button';
        undoInline.className = 'cards-pad-rank-btn cards-pad-undo-inline';
        undoInline.setAttribute('aria-label', 'Borrar última');
        undoInline.textContent = '⌫';
        undoInline.disabled = filledCount === 0 && !runtime.cardRecallPendingRank && cards.every((c) => !c.rank && !c.suit);
        undoInline.addEventListener('click', handleCardRecallUndo);
        els.cardsRecallRanks.appendChild(undoInline);
      }

      if (els.cardsRecallSuits) {
        els.cardsRecallSuits.innerHTML = '';
        const keyHints = getCardSuitKeyMap();
        getOrderedCardSuits().forEach((s) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cards-pad-suit-btn';
          btn.disabled = !runtime.cardRecallPendingRank || cursorIdx === -1;
          btn.innerHTML = `${formatCardSuitTokenHTML(s.id, config.cardColorMode)} <span class="cards-suit-name">${s.name}</span> <kbd>${escapeHtml(keyHints[s.id] || '')}</kbd>`;
          btn.addEventListener('click', () => handleCardRecallSuit(s.id));
          els.cardsRecallSuits.appendChild(btn);
        });
      }
    } else if (els.cardsCasSteps && casSt) {
      const bw = runtime.cardRecallBlockWords[casSt.bIdx] || {};
      if (method === 'palos4') {
        els.cardsCasSteps.classList.remove('is-single');
        els.cardsCasSteps.innerHTML = `
          <div class="cards-cas-step ${casSt.step === 'quad' ? 'is-now' : bw.quad ? 'is-done' : ''}">
            <span class="cards-cas-step-lbl">Palos</span>
            <span class="cards-cas-step-val">${escapeHtml(bw.quad || '—')}</span>
          </div>
          <div class="cards-cas-step ${casSt.step === 'p1' ? 'is-now' : bw.p1 ? 'is-done' : ''}">
            <span class="cards-cas-step-lbl">Primer par</span>
            <span class="cards-cas-step-val">${escapeHtml(bw.p1 || '—')}</span>
          </div>
          <div class="cards-cas-step ${casSt.step === 'p2' ? 'is-now' : bw.p2 ? 'is-done' : ''}">
            <span class="cards-cas-step-lbl">Segundo par</span>
            <span class="cards-cas-step-val">${escapeHtml(bw.p2 || '—')}</span>
          </div>
        `;
      } else if (method === 'pao') {
        els.cardsCasSteps.classList.remove('is-single');
        els.cardsCasSteps.innerHTML = `
          <div class="cards-cas-step ${casSt.step === 'p' ? 'is-now' : bw.p ? 'is-done' : ''}">
            <span class="cards-cas-step-lbl">Persona</span>
            <span class="cards-cas-step-val">${escapeHtml(bw.p || '—')}</span>
          </div>
          <div class="cards-cas-step ${casSt.step === 'a' ? 'is-now' : bw.a ? 'is-done' : ''}">
            <span class="cards-cas-step-lbl">Acción</span>
            <span class="cards-cas-step-val">${escapeHtml(bw.a || '—')}</span>
          </div>
          <div class="cards-cas-step ${casSt.step === 'o' ? 'is-now' : bw.o ? 'is-done' : ''}">
            <span class="cards-cas-step-lbl">Objeto</span>
            <span class="cards-cas-step-val">${escapeHtml(bw.o || '—')}</span>
          </div>
        `;
      } else {
        els.cardsCasSteps.classList.add('is-single');
        els.cardsCasSteps.innerHTML = `
          <div class="cards-cas-step is-now">
            <span class="cards-cas-step-lbl">${casSt.step === 'done' ? 'Completado' : `Carta ${casSt.bIdx + 1}`}</span>
            <span class="cards-cas-step-val">${casSt.step === 'done' ? 'Pulsa Comprobar' : 'Escribe palabra o consonantes'}</span>
          </div>
        `;
      }
      if (els.cardsCasInput) {
        els.cardsCasInput.disabled = casSt.step === 'done';
        if (casSt.step === 'done') {
          els.cardsCasInput.placeholder = 'Completado — pulsa Comprobar';
        } else if (method === 'palos4') {
          const stepLabel =
            casSt.step === 'quad' ? 'Palos' : casSt.step === 'p1' ? 'Primer par' : 'Segundo par';
          els.cardsCasInput.placeholder = `${stepLabel} (bloque ${casSt.bIdx + 1})...`;
        } else if (method === 'pao') {
          const stepLabel =
            casSt.step === 'p' ? 'Persona' : casSt.step === 'a' ? 'Acción' : 'Objeto';
          els.cardsCasInput.placeholder = `${stepLabel} (bloque ${casSt.bIdx + 1})...`;
        } else {
          els.cardsCasInput.placeholder = `Carta ${casSt.bIdx + 1}: palabra o consonantes...`;
        }
      }
      renderCardsCasMatches();
    }

    if (els.btnCardsRecallUndo) {
      els.btnCardsRecallUndo.disabled =
        filledCount === 0 && !runtime.cardRecallPendingRank && cards.every((c) => !c.rank && !c.suit);
    }

    if (els.cardsRecallSlots) {
      const applyRecallFrame = () => {
        if (!els.cardsRecallSlots || runtime.phase !== 'RECALL' || config.discipline !== 'cards') return;
        const mobile = isMobileViewport();
        const wrapW = els.cardsRecallWrap?.clientWidth || els.stage?.clientWidth || (mobile ? 360 : 760);
        const stageH = els.stage?.clientHeight || (mobile ? 620 : 500);
        const padEl = els.cardsRecallWrap?.querySelector('.cards-recall-pad');
        const padH = padEl ? padEl.offsetHeight : (mobile ? 170 : 52);

        // Opción A en móvil (modo casillero con teclado nativo): tamaño fijo legible + auto-scroll sin scrollbar
        if (mobile && useCasPad) {
          const basePf = computeCardsProportionalFrame(cardsLayout, wrapW, 9999);
          const fixedScale = Math.min(1, wrapW / Math.max(1, basePf.origW));
          const fixedW = Math.round(basePf.origW * fixedScale);
          const fixedH = Math.round(basePf.origH * fixedScale);
          const fixedFs = Math.max(11, Math.round(basePf.origFs * fixedScale * 10) / 10);
          if (els.cardsRecallStageFit) {
            els.cardsRecallStageFit.classList.add('is-mobile-scroll');
            els.cardsRecallStageFit.style.width = '';
            els.cardsRecallStageFit.style.height = '';
          }
          els.cardsRecallSlots.style.width = `${fixedW}px`;
          els.cardsRecallSlots.style.height = `${fixedH}px`;
          els.cardsRecallSlots.style.transformOrigin = '';
          els.cardsRecallSlots.style.transform = '';
          els.cardsRecallSlots.style.setProperty('--cards-display-font-size', `${fixedFs}px`);
          scrollActiveCardSlotIntoView();
          return;
        }

        if (els.cardsRecallStageFit) {
          els.cardsRecallStageFit.classList.remove('is-mobile-scroll');
        }
        const wrapH = els.cardsRecallWrap?.clientHeight
          ? Math.max(120, els.cardsRecallWrap.clientHeight - padH - (mobile ? 10 : 22))
          : Math.max(150, stageH - padH - (mobile ? 80 : 120));
        const pf = computeCardsProportionalFrame(cardsLayout, wrapW, wrapH);
        if (els.cardsRecallStageFit) {
          els.cardsRecallStageFit.style.width = `${pf.fitW}px`;
          els.cardsRecallStageFit.style.height = `${pf.fitH}px`;
        }
        if (mobile) {
          els.cardsRecallSlots.style.width = `${pf.origW}px`;
          els.cardsRecallSlots.style.height = `${pf.origH}px`;
          els.cardsRecallSlots.style.transformOrigin = 'top left';
          els.cardsRecallSlots.style.transform = `scale(${pf.scale.toFixed(4)})`;
          els.cardsRecallSlots.style.setProperty('--cards-display-font-size', `${pf.origFs}px`);
        } else {
          els.cardsRecallSlots.style.width = `${pf.fitW}px`;
          els.cardsRecallSlots.style.height = `${pf.fitH}px`;
          els.cardsRecallSlots.style.transformOrigin = '';
          els.cardsRecallSlots.style.transform = '';
          els.cardsRecallSlots.style.setProperty('--cards-display-font-size', `${pf.fontSize}px`);
        }
      };
      applyRecallFrame();
      requestAnimationFrame(applyRecallFrame);
    }
  }

  function handleCardRecallRank(rank) {
    if (runtime.phase !== 'RECALL' || config.discipline !== 'cards') return;
    if (!CARD_RANKS.includes(rank)) return;
    if (getCardRecallNextCursor() === -1) return;
    runtime.cardRecallPendingRank = rank;
    renderCardsRecallUI();
  }

  function handleCardRecallSuit(suitId) {
    if (runtime.phase !== 'RECALL' || config.discipline !== 'cards') return;
    if (!CARD_SUIT_IDS.includes(suitId)) return;
    if (!runtime.cardRecallPendingRank) return;
    const idx = getCardRecallNextCursor();
    if (idx === -1) return;
    runtime.cardRecallCards[idx] = { rank: runtime.cardRecallPendingRank, suit: suitId };
    runtime.cardRecallPendingRank = null;
    advanceCardRecallCursor(idx);
    renderCardsRecallUI();
    updateAnswerCounter();
  }

  function handleCardRecallUndo() {
    if (runtime.phase !== 'RECALL' || config.discipline !== 'cards') return;
    const cards = runtime.cardRecallCards;
    const method = getEffectiveCardRecallMethod();
    if (runtime.cardRecallActiveInput === 'casillero' && method === 'palos4') {
      for (let b = Math.floor((cards.length - 1) / 4) * 4; b >= 0; b -= 4) {
        const bIdx = Math.floor(b / 4);
        const bw = runtime.cardRecallBlockWords[bIdx] || {};
        const end = Math.min(cards.length, b + 4);
        const hasP2 = b + 2 < end && cards.slice(b + 2, end).some((c) => c.rank);
        if (hasP2) {
          for (let k = b + 2; k < end; k++) cards[k].rank = null;
          bw.p2 = '';
          renderCardsRecallUI();
          updateAnswerCounter();
          return;
        }
        const hasP1 = b + 1 < end && (cards[b].rank || cards[b + 1].rank);
        if (hasP1) {
          cards[b].rank = null;
          if (b + 1 < end) cards[b + 1].rank = null;
          bw.p1 = '';
          renderCardsRecallUI();
          updateAnswerCounter();
          return;
        }
        const hasSuits = cards.slice(b, end).some((c) => c.suit);
        if (hasSuits) {
          for (let k = b; k < end; k++) cards[k].suit = null;
          bw.quad = '';
          renderCardsRecallUI();
          updateAnswerCounter();
          return;
        }
      }
      return;
    }
    if (runtime.cardRecallPendingRank) {
      runtime.cardRecallPendingRank = null;
    } else {
      for (let i = cards.length - 1; i >= 0; i--) {
        if (cards[i].rank || cards[i].suit) {
          cards[i] = { rank: null, suit: null };
          break;
        }
      }
    }
    renderCardsRecallUI();
    updateAnswerCounter();
  }

  function finishMemorizePhase() {
    if (config.mode === 'fast') {
      saveLastAttemptSnapshot();
      goToIdle();
      syncUI();
      return;
    }

    runtime.phase = 'RECALL';
    runtime.recallPending = null;
    runtime.recallSparseSnapshot = null;
    runtime.mobileUseSystemKeyboard = false;
    runtime.binaryRecallInputMode = hasBinaryCasilleroMap() ? 'casillero' : 'bits';
    setView('RECALL');
    updateZenState();

    if (config.discipline === 'cards') {
      resetRecallSlotsUI();
      const total = runtime.currentItems.length;
      runtime.cardRecallCards = Array.from({ length: total }, () => ({ rank: null, suit: null }));
      runtime.cardRecallBlockWords = [];
      runtime.cardRecallEntered = [];
      runtime.cardRecallPendingRank = null;
      runtime.cardRecallCursorIdx = null;
      const effMethod = getEffectiveCardRecallMethod();
      runtime.cardRecallActiveInput = effMethod === 'keyboard' ? 'keyboard' : 'casillero';
      if (els.answerInput) {
        els.answerInput.value = '';
        els.answerInput.classList.add('hidden');
      }
      if (els.hotkeyHintBar) {
        els.hotkeyHintBar.textContent = '';
      }
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      if (els.binRecallModeBar) els.binRecallModeBar.classList.add('hidden');
      if (els.mobileNumpad) els.mobileNumpad.classList.add('hidden');
      if (els.btnMobileShowNumpad) els.btnMobileShowNumpad.classList.add('hidden');
      if (els.btnMobileOpenKeyboardRow) els.btnMobileOpenKeyboardRow.classList.add('hidden');
      if (els.btnMobileBackspaceRow) els.btnMobileBackspaceRow.classList.add('hidden');
      if (els.recallSlotsBoard) {
        els.recallSlotsBoard.innerHTML = '';
        els.recallSlotsBoard.classList.add('hidden');
      }
      els.stage.classList.add('recall-slots-stage');
      els.views.RECALL.classList.add('slot-recall-mode');
      updateCardsRecallMethodUI();
      if (els.cardsRecallWrap) els.cardsRecallWrap.classList.remove('hidden');
      renderCardsRecallUI();
      updateAnswerCounter();
      if (runtime.cardRecallActiveInput === 'casillero' && els.cardsCasInput) {
        els.cardsCasInput.value = '';
        requestAnimationFrame(() => els.cardsCasInput.focus());
      }
      return;
    }

    if (els.cardsRecallWrap) els.cardsRecallWrap.classList.add('hidden');
    if (els.answerInput) els.answerInput.classList.remove('hidden');

    els.answerInput.value = '';
    els.answerInput.placeholder = '';
    els.answerInput.maxLength = runtime.fullSequence.length;

    if (isSlotRecallMode()) {
      runtime.recallUsingSlotMode = true;
      runtime.mobileActiveSlotIdx = 0;
      runtime.mobileSlotReplaceOnNextDigit = false;
      els.stage.classList.add('recall-slots-stage');
      els.views.RECALL.classList.add('slot-recall-mode');
      applyMobileRecallInputMode();
      renderRecallSlotsBoard(runtime.currentItems);
      applyMobileRecallInputMode();
      updateAnswerCounter();
      if (isMobileViewport()) {
        setMobileActiveRecallSlot(0, { armReplaceIfFull: false });
      } else {
        focusRecallSlot(0, 'start');
      }
    } else {
      resetRecallSlotsUI();
      updateAnswerCounter();
      applyMobileRecallInputMode();
    }
  }

  function sanitizeAnswerInput() {
    const maxLen = runtime.fullSequence.length;
    const cleaned = sanitizeRecallText(els.answerInput.value).slice(0, maxLen);
    if (els.answerInput.value !== cleaned) {
      els.answerInput.value = cleaned;
    }
    runtime.recallSparseSnapshot = null;
    updateAnswerCounter();
  }

  function updateAnswerCounter() {
    if (config.discipline === 'cards') {
      els.answerCounter.textContent = `${getFilledCardRecallCount()} / ${runtime.currentItems.length} cartas`;
      return;
    }
    const count = getRecallTypedCount();
    const unit = config.discipline === 'binaries' ? 'bits' : 'dígitos';
    els.answerCounter.textContent = `${count} / ${runtime.fullSequence.length} ${unit}`;
  }

  function submitSlowAnswer() {
    if (runtime.phase !== 'RECALL') return;

    if (config.discipline === 'cards') {
      const items = runtime.currentItems;
      const entered = runtime.cardRecallEntered;
      let hits = 0;
      for (let i = 0; i < items.length; i++) {
        if (entered[i] === items[i]) hits++;
      }
      const isPerfect = hits === items.length && entered.length === items.length;
      const pct = items.length > 0 ? Math.round((hits / items.length) * 100) : 0;
      const expected = items.join(' ');
      const typed = entered.join(' ');

      let statsLimitReached = false;
      if (window.StatsManager && typeof window.StatsManager.recordAttempt === 'function') {
        const statsRes = window.StatsManager.recordAttempt({
          discipline: 'cards',
          mode: config.mode,
          length: items.length,
          duration: config.duration,
          grouping: String(config.cardGrouping),
          chunkSize: 1,
          items: [...items],
          expected,
          typed,
          cardExpected: [...items],
          cardTyped: [...entered]
        });
        statsLimitReached = Boolean(statsRes?.reachedLimit);
      }

      runtime.phase = 'RESULT';
      runtime.startKeyArmed = false;
      runtime.mobileUseSystemKeyboard = false;
      setView('RESULT');
      syncUI();

      runtime.resultReviewingCorrect = false;
      els.resultBadge.className = `result-badge ${isPerfect ? 'win' : 'fail'}`;
      els.resultBadge.textContent = isPerfect ? '¡Perfecto!' : `${hits} / ${items.length} aciertos`;
      els.resultStats.textContent = `Precisión: ${pct}% · Tiempo: ${config.duration} s`;
      if (els.btnReviewResult) {
        els.btnReviewResult.classList.remove('active');
        els.btnReviewResult.setAttribute('aria-pressed', 'false');
        els.btnReviewResult.disabled = isPerfect;
        els.btnReviewResult.classList.remove('hidden');
      }
      renderSlowDiffResult(expected, typed);
      if (statsLimitReached) {
        showWarning(
          'Has alcanzado el máximo de 10.000 intentos en estadísticas. A partir de ahora, los nuevos intentos irán sustituyendo a los más antiguos.'
        );
      }
      return;
    }

    if (!runtime.recallUsingSlotMode) {
      sanitizeAnswerInput();
    }
    const typed = getRecallTypedString();
    const expected = runtime.fullSequence;
    let hits = 0;

    for (let i = 0; i < expected.length; i++) {
      if (typed[i] === expected[i]) hits++;
    }

    const isPerfect = hits === expected.length && typed.length === expected.length;
    const pct = Math.round((hits / expected.length) * 100);

    // Registrar intento en estadísticas (solo modos que implican rellenar respuesta)
    let statsLimitReached = false;
    if (window.StatsManager && typeof window.StatsManager.recordAttempt === 'function') {
      const statsRes = window.StatsManager.recordAttempt({
        discipline: config.discipline,
        mode: config.mode,
        length: expected.length,
        duration: config.duration,
        grouping:
          config.discipline === 'decimals'
            ? config.decimalGrouping
            : config.discipline === 'hex'
              ? config.hexGrouping
              : config.binaryGrouping,
        chunkSize: getCurrentCharsPerItem(),
        items: [...runtime.currentItems],
        expected,
        typed
      });
      statsLimitReached = Boolean(statsRes?.reachedLimit);
    }

    runtime.phase = 'RESULT';
    runtime.startKeyArmed = false;
    runtime.mobileUseSystemKeyboard = false;
    els.answerInput.blur();
    if (document.activeElement && document.activeElement.classList?.contains('recall-slot-input')) {
      document.activeElement.blur();
    }
    setView('RESULT');
    syncUI();

    runtime.resultReviewingCorrect = false;
    els.resultBadge.className = `result-badge ${isPerfect ? 'win' : 'fail'}`;
    els.resultBadge.textContent = isPerfect ? '¡Perfecto!' : `${hits} / ${expected.length} aciertos`;
    els.resultStats.textContent = `Precisión: ${pct}% · Tiempo: ${config.duration} s`;
    if (els.btnReviewResult) {
      els.btnReviewResult.classList.remove('active');
      els.btnReviewResult.setAttribute('aria-pressed', 'false');
      els.btnReviewResult.disabled = isPerfect;
      els.btnReviewResult.classList.remove('hidden');
    }
    renderSlowDiffResult(expected, typed);
    if (statsLimitReached) {
      showWarning(
        'Has alcanzado el máximo de 10.000 intentos en estadísticas. A partir de ahora, los nuevos intentos irán sustituyendo a los más antiguos.'
      );
    }
  }

  function toggleResultReviewMode() {
    if (runtime.phase !== 'RESULT') return;
    const container = els.resultDiff;
    if (!container) return;

    if (config.discipline === 'cards') {
      const cardErrNodes = container.querySelectorAll('.diff-card-slot.err');
      if (cardErrNodes.length === 0) return;
      runtime.resultReviewingCorrect = !runtime.resultReviewingCorrect;
      const active = runtime.resultReviewingCorrect;
      if (els.btnReviewResult) {
        els.btnReviewResult.classList.toggle('active', active);
        els.btnReviewResult.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      cardErrNodes.forEach((node) => {
        const expId = node.dataset.expectedCard || '';
        const typId = node.dataset.typedCard || '';
        const targetId = active ? expId : typId;
        node.innerHTML = targetId
          ? formatCardTokenHTML(targetId, config.cardColorMode)
          : '<span class="diff-card-empty">—</span>';
        node.classList.toggle('is-revealed', active);
      });
      return;
    }

    if (!container.classList.contains('is-spatial')) return;
    const errNodes = container.querySelectorAll('.diff-spatial-char.err');
    if (errNodes.length === 0) return;

    runtime.resultReviewingCorrect = !runtime.resultReviewingCorrect;
    const active = runtime.resultReviewingCorrect;
    if (els.btnReviewResult) {
      els.btnReviewResult.classList.toggle('active', active);
      els.btnReviewResult.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    errNodes.forEach((node) => {
      const fallbackTyped = node.dataset.typed === '—' ? '-' : (node.dataset.typed ?? '-');
      node.textContent = active ? (node.dataset.expected ?? '') : fallbackTyped;
      node.classList.toggle('is-revealed', active);
    });
  }

  function renderSlowDiffResult(expected, typed) {
    const items = runtime.currentItems;
    const container = els.resultDiff;
    if (!container) return;

    if (config.discipline === 'cards') {
      const entered = runtime.cardRecallEntered || [];
      const gSize = Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
      const cachedLayout = runtime.cardsRecallDisplayLayout;
      const cachedCardCount = cachedLayout?.groups?.reduce((sum, group) => sum + group.length, 0) || 0;
      const cardsLayout =
        cachedLayout &&
        cachedCardCount === items.length &&
        cachedLayout.groupSize === gSize &&
        cachedLayout.isPanelLayout === isFreeModeActive()
          ? cachedLayout
          : getCardsSequenceDisplayLayout(items);
      const useSpatialResult = true;
      if (els.views.RESULT) els.views.RESULT.classList.toggle('spatial-result-mode', useSpatialResult);
      container.classList.toggle('is-spatial', useSpatialResult);
      container.classList.add('cards-result-mode');
      resetBoxFrameStyles(container);
      container.style.fontSize = '';
      const mobile = isMobileViewport();
      const stageW = els.stage.clientWidth || getStageReferenceDimensions().refW;
      const stageH = els.stage.clientHeight || getStageReferenceDimensions().refH;
      const fallbackH = Math.max(240, stageH - (mobile ? 185 : 190));
      const boardW = container.clientWidth > 120 ? container.clientWidth : stageW - (mobile ? 24 : 40);
      const boardH = container.clientHeight >= 260 ? container.clientHeight : fallbackH;
      const pf = computeCardsProportionalFrame(cardsLayout, boardW, boardH);
      const resultFontSize = pf.fontSize;
      const frameSizeStyle = `width:${pf.fitW}px;height:${pf.fitH}px;`;
      const wrapperClass = useSpatialResult
        ? 'cards-diff-wrap is-panel-layout'
        : 'cards-diff-wrap uses-training-layout';
      let html = `<div class="${wrapperClass}" style="${frameSizeStyle}--cards-recall-rows:${cardsLayout.standard?.numRows || 1};--cards-layout-aspect:${cardsLayout.panelAspect};--cards-display-font-size:${resultFontSize}px;">`;
      let cardIdx = 0;
      cardsLayout.groups.forEach((group, groupIdx) => {
        const layoutSlot = cardsLayout.slots[groupIdx] || {};
        const plannedGroupSize = Math.max(1, Number(layoutSlot.size) || gSize);
        const mapped = useSpatialResult ? pf.mapSlot(layoutSlot) : null;
        const positionedStyle = useSpatialResult
          ? `left:${mapped.x}%;top:${mapped.y}%;`
          : '';
        const isPartialGroup = group.length < plannedGroupSize;
        html += `<div class="cards-diff-cluster${useSpatialResult ? ' is-positioned' : ''}${isPartialGroup ? ' is-partial-group' : ''}" style="--cards-group-size:${plannedGroupSize};--cards-actual-size:${group.length};${positionedStyle}">`;
        group.forEach(() => {
          const idx = cardIdx++;
          const expId = items[idx];
          const typId = entered[idx] || '';
          const ok = typId === expId;
          if (ok) {
            html += `<div class="diff-card-slot ok">${formatCardTokenHTML(expId, config.cardColorMode)}</div>`;
          } else {
            const typHtml = typId
              ? formatCardTokenHTML(typId, config.cardColorMode)
              : '<span class="diff-card-empty">—</span>';
            html += `<div class="diff-card-slot err" data-expected-card="${escapeHtml(expId)}" data-typed-card="${escapeHtml(typId)}" title="Esperada: ${escapeHtml(expId)}">${typHtml}</div>`;
          }
        });
        html += '</div>';
      });
      html += '</div>';
      container.innerHTML = html;
      requestAnimationFrame(() => {
        if (runtime.phase !== 'RESULT' || config.discipline !== 'cards') return;
        const wrap = container.querySelector('.cards-diff-wrap.is-panel-layout');
        if (!wrap) return;
        const m = isMobileViewport();
        const sW = els.stage.clientWidth || getStageReferenceDimensions().refW;
        const sH = els.stage.clientHeight || getStageReferenceDimensions().refH;
        const bW = container.clientWidth > 120 ? container.clientWidth : sW - (m ? 24 : 40);
        const bH = container.clientHeight >= 220 ? container.clientHeight : Math.max(220, sH - (m ? 185 : 190));
        const settled = computeCardsProportionalFrame(cardsLayout, bW, bH);
        wrap.style.width = `${settled.fitW}px`;
        wrap.style.height = `${settled.fitH}px`;
        wrap.style.setProperty('--cards-display-font-size', `${settled.fontSize}px`);
      });
      return;
    }

    container.classList.remove('cards-result-mode');
    if (true) {
      if (els.views.RESULT) els.views.RESULT.classList.add('spatial-result-mode');
      container.classList.add('is-spatial');
      resetBoxFrameStyles(container);
      const stageW = els.stage.clientWidth || getStageReferenceDimensions().refW;
      const stageH = els.stage.clientHeight || getStageReferenceDimensions().refH;
      const boardW = container.clientWidth || stageW;
      const boardH = container.clientHeight || stageH;
      const mobile = isMobileViewport();
      const baseFs = getEffectiveFontSize(config.fontSize, isFreeModeActive());
      let effectiveFs = baseFs;
      let slots = null;

      if (isFreeModeActive()) {
        if (mobile) {
          const mobileScale = Math.min(0.92, boardW / stageW, (boardH / stageH) * 1.15);
          effectiveFs = Math.max(12, Math.round(baseFs * mobileScale * 10) / 10);
        } else {
          const metrics = applyFlexBoardFreeFrame(container, boardW, boardH, config.fontSize);
          effectiveFs = Math.max(10, metrics.fontSize);
        }
        slots = getWorkingFreeSlots(config.discipline, items.length);
      } else {
        const charsPerItem = getCurrentCharsPerItem();
        const layoutOrGroup = getCurrentDisciplineLayout();
        if (mobile) {
          const fixedMaxCols = getMobileTrainingMaxCols(
            config.discipline,
            items.length,
            charsPerItem,
            layoutOrGroup,
            baseFs
          );
          effectiveFs = computeStandardMobileFontSize(
            config.discipline,
            items.length,
            charsPerItem,
            layoutOrGroup,
            boardW,
            boardH,
            baseFs,
            { fixedMaxCols }
          );
          slots = buildStandardSlots(config.discipline, items.length, charsPerItem, layoutOrGroup, {
            refW: boardW,
            refH: boardH,
            minVerticalRoom: true,
            fontSize: effectiveFs,
            fixedMaxCols
          });
        } else {
          const desktopScale = Math.min(1, boardW / stageW, boardH / stageH);
          const scaledBase = Math.max(10, Math.round(baseFs * desktopScale * 10) / 10);
          const targetW = Math.round(stageW * desktopScale);
          effectiveFs = computeStandardDesktopFontSize(
            config.discipline,
            items.length,
            charsPerItem,
            layoutOrGroup,
            targetW,
            boardH,
            scaledBase,
            { minVerticalRoom: true }
          );
          slots = buildStandardSlots(config.discipline, items.length, charsPerItem, layoutOrGroup, {
            refW: targetW,
            refH: boardH,
            minVerticalRoom: true,
            fontSize: effectiveFs
          });
        }
      }

      if (slots) {
        container.style.fontSize = `${effectiveFs}px`;
        const baseGroupSize = getCurrentCharsPerItem();
        const baseRows = getCurrentDisciplineRows(config.discipline);
        const legacyFlat =
          isFreeModeActive() &&
          isLegacyFlatBinarySlots(slots, items.reduce((a, s) => a + s.length, 0), baseGroupSize, baseRows);
        const effRows = legacyFlat ? 1 : baseRows;
        let cursor = 0;
        let html = '';
        items.forEach((itemStr, idx) => {
          const pos = slots[idx] || { x: 50, y: 50 };
          const safeX = roundCoord(Math.max(0, Math.min(100, Number(pos.x) || 0)));
          const safeY = roundCoord(Math.max(0, Math.min(100, Number(pos.y) || 0)));
          const mat = getSlotDisplayMatrix(pos, config.discipline, baseGroupSize, effRows);
          if (mat.rows > 1) {
            let groupHtml = `<div class="diff-spatial-group is-matrix" style="left:${safeX}%; top:${safeY}%; --matrix-cols:${mat.cols};">`;
            for (let r = 0; r < mat.rows; r++) {
              const rowSlice = itemStr.slice(r * mat.cols, (r + 1) * mat.cols);
              if (rowSlice.length > 0) {
                groupHtml += '<span class="slot-matrix-row">';
                for (let i = 0; i < rowSlice.length; i++) {
                  const expChar = rowSlice[i];
                  const typChar = typed[cursor++];
                  if (typChar === expChar) {
                    groupHtml += `<span class="diff-spatial-char ok">${escapeHtml(expChar)}</span>`;
                  } else {
                    const isMissing = typChar === undefined || typChar === '—';
                    const shown = isMissing ? '-' : typChar;
                    const dataTyped = isMissing ? '—' : typChar;
                    groupHtml += `<span class="diff-spatial-char err" data-expected="${escapeHtml(expChar)}" data-typed="${escapeHtml(dataTyped)}">${escapeHtml(shown)}</span>`;
                  }
                }
                groupHtml += '</span>';
              } else {
                groupHtml += '<span class="slot-matrix-row is-empty" aria-hidden="true">&nbsp;</span>';
              }
            }
            groupHtml += '</div>';
            html += groupHtml;
          } else {
            const missing = getDecimalSlotAlignMissingChars(itemStr.length, pos, baseGroupSize);
            const alignStyle = missing > 0 ? ` --slot-align-missing:${missing};` : '';
            let groupHtml = `<div class="diff-spatial-group" style="left:${safeX}%; top:${safeY}%;${alignStyle}">`;
            for (let i = 0; i < itemStr.length; i++) {
              const expChar = itemStr[i];
              const typChar = typed[cursor++];
              if (typChar === expChar) {
                groupHtml += `<span class="diff-spatial-char ok">${escapeHtml(expChar)}</span>`;
              } else {
                const isMissing = typChar === undefined || typChar === '—';
                const shown = isMissing ? '-' : typChar;
                const dataTyped = isMissing ? '—' : typChar;
                groupHtml += `<span class="diff-spatial-char err" data-expected="${escapeHtml(expChar)}" data-typed="${escapeHtml(dataTyped)}">${escapeHtml(shown)}</span>`;
              }
            }
            groupHtml += '</div>';
            html += groupHtml;
          }
        });
        container.innerHTML = html;
        return;
      }
    }

    if (els.views.RESULT) els.views.RESULT.classList.remove('spatial-result-mode');
    container.classList.remove('is-spatial');
    resetBoxFrameStyles(container);
    container.style.fontSize = '';
    container.innerHTML = buildSlowDiffHTML(expected, typed);
  }

  function buildSlowDiffHTML(expected, typed) {
    const items = runtime.currentItems;
    let cursor = 0;

    function buildGroupCells(itemStr) {
      let groupHtml = '<div class="diff-group">';
      for (let i = 0; i < itemStr.length; i++) {
        const expChar = itemStr[i];
        const typChar = typed[cursor++];
        if (typChar === expChar) {
          groupHtml += `<div class="diff-cell ok"><span class="expected">${escapeHtml(expChar)}</span><span class="typed">✓</span></div>`;
        } else {
          groupHtml += `<div class="diff-cell err"><span class="expected">${escapeHtml(expChar)}</span><span class="typed">${escapeHtml(typChar ?? '—')}</span></div>`;
        }
      }
      groupHtml += '</div>';
      return groupHtml;
    }

    let html = '';

    const stdLayout = getCurrentDisciplineLayout();
    if (stdLayout === 'stack2' || stdLayout === 'stack3') {
      const rowsPerWord = stdLayout === 'stack2' ? 2 : 3;
      for (let i = 0; i < items.length; i += rowsPerWord) {
        html += '<div class="diff-word-stack">';
        for (let r = 0; r < rowsPerWord && i + r < items.length; r++) {
          html += buildGroupCells(items[i + r]);
        }
        html += '</div>';
      }
    } else {
      items.forEach((item) => {
        html += buildGroupCells(item);
      });
    }

    return html;
  }

  // --- HISTORIAL (MODO RÁPIDO: ÚLTIMO INTENTO · MODO ESTUDIO: ÚLTIMAS 10 RESPUESTAS) ---
  function toggleHistoryView() {
    if (config.mode !== 'fast' && config.mode !== 'casillero') return;
    if (runtime.phase === 'EDITOR') {
      if (runtime.editorReorderState) exitEditorReorderMode();
      goToIdle();
    }
    if (runtime.phase === 'CAS_DRILL') {
      commitCurrentCasDrillIfRevealed();
      abortTrainingToIdle();
    }
    if (!hasHistoryForCurrentMode()) return;
    if (runtime.phase === 'HISTORY') {
      goToIdle();
      return;
    }
    if (runtime.phase !== 'IDLE') return;

    runtime.phase = 'HISTORY';
    closeMobileDrawers();
    setView('HISTORY');
    updateZenState();
    renderLastAttemptView();
  }

  function renderCasDrillHistoryView() {
    const list = Array.isArray(runtime.casDrillHistory) ? runtime.casDrillHistory.slice(0, 10) : [];
    if (els.views.HISTORY) els.views.HISTORY.classList.remove('spatial-history-mode');
    els.historyDisplay.classList.remove('is-spatial');
    els.historyDisplay.classList.add('is-cas-history');
    els.historyMeta.textContent = `Modo Estudio · Últimas ${list.length} ${list.length === 1 ? 'respuesta' : 'respuestas'}`;

    const rowsHtml = list
      .map((entry, idx) => {
        const isCards = entry.discipline === 'cards';
        const codesHtml = entry.codes
          .map((code) => {
            if (isCards) {
              return formatCardRevealCodeHTML(code, entry.cardSubKey || 'cards52');
            }
            if ((entry.rows || 1) > 1) {
              const mat = formatSlotContentHTML(code, 0, entry.discipline, entry.cols || 2, entry.rows || 1);
              return mat.html;
            }
            return `<span>${escapeHtml(code)}</span>`;
          })
          .join('<span class="subtle">·</span>');

        const wordsClean = (entry.words || []).map((w) => w || '—');
        const hasAnyWord = (entry.words || []).some((w) => Boolean(w));
        const wordsText = wordsClean.join(' · ');
        const isMulti = entry.codes.length > 1;
        const timeText = isMulti
          ? `${(entry.elapsedMs / 1000).toFixed(2)} s (${(entry.perBlockMs / 1000).toFixed(2)} s/u)`
          : `${(entry.elapsedMs / 1000).toFixed(2)} s`;
        const speedCls = entry.isError
          ? ''
          : entry.perBlockMs < 800
            ? ' is-fast'
            : entry.perBlockMs > 1500
              ? ' is-slow'
              : '';
        const rowId = escapeHtml(entry.id || String(idx));
        const errBtnCls = entry.isError ? 'is-ok' : 'is-fail';
        const errBtnTxt = entry.isError ? 'Acierto' : 'Fallo';
        return `
          <div class="cas-history-row${entry.isError ? ' is-error' : ''}" data-history-id="${rowId}">
            <span class="cas-history-idx">#${idx + 1}</span>
            <div class="cas-history-codes">${codesHtml}</div>
            <div class="cas-history-words${hasAnyWord ? '' : ' is-empty'}">${escapeHtml(wordsText)}</div>
            <div class="cas-history-meta">
              <span class="cas-history-time${speedCls}">${timeText}</span>
            </div>
            <div class="cas-history-row-actions">
              <button type="button" class="cas-history-act-btn ${errBtnCls}" data-action="toggle-err">${errBtnTxt}</button>
              <button type="button" class="cas-history-act-btn is-delete" data-action="delete">Borrar</button>
            </div>
          </div>
        `;
      })
      .join('');

    els.historyDisplay.innerHTML = `<div class="cas-history-list">${rowsHtml}</div>`;

    const clearEditingRow = () => {
      const editing = els.historyDisplay?.querySelector('.cas-history-row.is-editing');
      if (editing) editing.classList.remove('is-editing');
    };
    if (!runtime.casHistoryOutsideClickBound) {
      runtime.casHistoryOutsideClickBound = true;
      document.addEventListener('click', (e) => {
        if (runtime.phase !== 'HISTORY') return;
        if (e.target && e.target.closest('.cas-history-row')) return;
        const editing = els.historyDisplay?.querySelector('.cas-history-row.is-editing');
        if (editing) editing.classList.remove('is-editing');
      });
    }

    const listEl = els.historyDisplay.querySelector('.cas-history-list');
    if (listEl) {
      listEl.addEventListener('click', (e) => {
        const row = e.target.closest('.cas-history-row');
        if (!row) return;
        e.stopPropagation();
        const rowId = row.dataset.historyId;
        const actionBtn = e.target.closest('.cas-history-act-btn');
        if (actionBtn) {
          const action = actionBtn.dataset.action;
          const idx = runtime.casDrillHistory.findIndex((it) => it.id === rowId);
          clearEditingRow();
          if (idx < 0) return;
          if (action === 'toggle-err') {
            toggleCasDrillHistoryEntryError(runtime.casDrillHistory[idx]);
            renderCasDrillHistoryView();
          } else if (action === 'delete') {
            const [removed] = runtime.casDrillHistory.splice(idx, 1);
            undoCasDrillHistoryEntry(removed);
            updateHistoryButtonState();
            if (runtime.casDrillHistory.length === 0) {
              goToIdle();
            } else {
              renderCasDrillHistoryView();
            }
          }
          return;
        }
        const wasEditing = row.classList.contains('is-editing');
        clearEditingRow();
        if (!wasEditing) {
          row.classList.add('is-editing');
        }
      });
    }

    const fitHistoryRowsToStage = () => {
      if (!listEl || !els.stage || !els.views.HISTORY) return;
      const stageStyle = getComputedStyle(els.stage);
      const padY = (parseFloat(stageStyle.paddingTop) || 0) + (parseFloat(stageStyle.paddingBottom) || 0);
      const maxH = Math.max(200, els.stage.clientHeight - padY);
      while (listEl.children.length > 1 && els.views.HISTORY.scrollHeight > maxH) {
        listEl.lastElementChild.remove();
      }
      const shown = listEl.children.length;
      els.historyMeta.textContent = `Modo Estudio · Últimas ${shown} ${shown === 1 ? 'respuesta' : 'respuestas'}`;
    };
    fitHistoryRowsToStage();
    requestAnimationFrame(fitHistoryRowsToStage);
  }

  function renderLastAttemptView() {
    if (config.mode === 'casillero') {
      renderCasDrillHistoryView();
      return;
    }
    els.historyDisplay.classList.remove('is-cas-history');
    const att = runtime.lastAttempt;
    if (!att) return;

    const discName = DISCIPLINE_LABELS[att.discipline] || att.discipline;
    const countLabel =
      att.discipline === 'cards'
        ? `${att.items.length} cartas`
        : att.discipline === 'binaries'
          ? `${att.fullSequence.length} bits`
          : `${att.fullSequence.length} dígitos`;

    els.historyMeta.textContent = `${discName} · ${countLabel} · ${att.duration} s`;

    let html = '';

    if (att.discipline === 'cards') {
      if (els.views.HISTORY) els.views.HISTORY.classList.remove('spatial-history-mode');
      els.historyDisplay.classList.remove('is-spatial');
      const gSize = att.cardGrouping || config.cardGrouping || 2;
      const cMode = att.cardColorMode || config.cardColorMode || 4;
      els.historyDisplay.innerHTML = `<div class="history-linear-box cards-history-box">${buildCardsClusteredHTML(att.items, gSize, cMode)}</div>`;
      return;
    }

    if (att.slots || NUMBER_SYSTEMS.includes(att.discipline)) {
      if (els.views.HISTORY) els.views.HISTORY.classList.add('spatial-history-mode');
      els.historyDisplay.classList.add('is-spatial');

      const stageW = els.stage.clientWidth || getStageReferenceDimensions().refW;
      const stageH = els.stage.clientHeight || getStageReferenceDimensions().refH;
      const boardW = els.historyDisplay.clientWidth || stageW;
      const boardH = els.historyDisplay.clientHeight || stageH;
      const mobile = isMobileViewport();
      const baseFs = getEffectiveFontSize(att.fontSize, Boolean(att.isFree));
      const baseGroupSize =
        att.discipline === 'decimals'
          ? att.decimalCols || (att.isFree ? att.decimalFreeBlockSize || 2 : Number(att.decimalGrouping) || 2)
          : att.discipline === 'hex'
            ? att.hexCols || (att.isFree ? att.hexFreeBlockSize || 2 : 2)
            : att.binaryBitLength || 3;
      const baseRows =
        att.discipline === 'decimals'
          ? att.isFree
            ? att.decimalFreeRows || att.decimalRows || 1
            : att.decimalRows || 1
          : att.discipline === 'hex'
            ? att.isFree
              ? att.hexFreeRows || att.hexRows || 1
              : att.hexRows || 1
            : att.isFree
              ? att.binaryFreeRows || att.binaryRows || 1
              : att.binaryRows || (att.binaryLayout === 'stack2' ? 2 : att.binaryLayout === 'stack3' ? 3 : 1);
      const layoutOrGroup = getStandardLayoutForRows(baseRows);
      let effectiveFs = baseFs;
      let slots = null;
      let historyFrameStyle = '';

      if (att.isFree && att.slots) {
        if (mobile) {
          const mobileScale = Math.min(0.92, boardW / stageW, (boardH / stageH) * 1.15);
          effectiveFs = Math.max(12, Math.round(baseFs * mobileScale * 10) / 10);
        } else {
          const metrics = getDesktopFreeFrameMetrics(boardW, boardH, att.fontSize, {
            disc: att.discipline,
            slotCount: att.slots.length,
            charsPerSlot: baseGroupSize,
            rows: baseRows
          });
          effectiveFs = Math.max(10, metrics.fontSize);
          historyFrameStyle = ` width:${metrics.frameW}px; height:${metrics.frameH}px; flex:0 0 auto; margin:auto;`;
        }
        slots = att.slots;
      } else {
        if (mobile) {
          const fixedMaxCols = getMobileTrainingMaxCols(
            att.discipline,
            att.items.length,
            baseGroupSize,
            layoutOrGroup,
            baseFs
          );
          effectiveFs = computeStandardMobileFontSize(
            att.discipline,
            att.items.length,
            baseGroupSize,
            layoutOrGroup,
            boardW,
            boardH,
            baseFs,
            { fixedMaxCols }
          );
          slots = buildStandardSlots(att.discipline, att.items.length, baseGroupSize, layoutOrGroup, {
            refW: boardW,
            refH: boardH,
            minVerticalRoom: true,
            fontSize: effectiveFs,
            fixedMaxCols
          });
        } else {
          const desktopScale = Math.min(1, boardW / stageW, boardH / stageH);
          const scaledBase = Math.max(10, Math.round(baseFs * desktopScale * 10) / 10);
          const targetW = Math.round(stageW * desktopScale);
          effectiveFs = computeStandardDesktopFontSize(
            att.discipline,
            att.items.length,
            baseGroupSize,
            layoutOrGroup,
            targetW,
            boardH,
            scaledBase
          );
          slots = buildStandardSlots(att.discipline, att.items.length, baseGroupSize, layoutOrGroup, {
            refW: targetW,
            refH: boardH,
            fontSize: effectiveFs
          });
        }
      }

      if (slots) {
        html = `<div class="history-spatial-preview" style="font-size:${effectiveFs}px;${historyFrameStyle}">`;
        att.items.forEach((text, idx) => {
          const pos = slots[idx] || { x: 50, y: 50 };
          const safeX = roundCoord(Math.max(0, Math.min(100, Number(pos?.x) || 0)));
          const safeY = roundCoord(Math.max(0, Math.min(100, Number(pos?.y) || 0)));
          const formatted = formatSlotContentHTML(text, pos, att.discipline, baseGroupSize, baseRows);
          const missing = formatted.isMatrix
            ? 0
            : getDecimalSlotAlignMissingChars(text.length, pos, baseGroupSize, att.discipline);
          const alignStyle = missing > 0 ? ` --slot-align-missing:${missing};` : '';
          const extraClass = formatted.isMatrix ? ' is-matrix' : '';
          html += `<div class="history-spatial-item${extraClass}" style="left:${safeX}%; top:${safeY}%;${alignStyle}">${formatted.html}</div>`;
        });
        html += '</div>';
        els.historyDisplay.innerHTML = html;
        return;
      }
    }

    if (els.views.HISTORY) els.views.HISTORY.classList.remove('spatial-history-mode');
    els.historyDisplay.classList.remove('is-spatial');

    if (
      att.discipline === 'binaries' &&
      (att.binaryLayout === 'stack2' || att.binaryLayout === 'stack3')
    ) {
      const rows = att.binaryLayout === 'stack2' ? 2 : 3;
      html = `<div class="history-linear-box">${renderStackedHTML(att.items, rows)}</div>`;
    } else {
      html = `<div class="history-linear-box">${att.items.map((t) => `<span class="chunk">${escapeHtml(t)}</span>`).join('')}</div>`;
    }

    els.historyDisplay.innerHTML = html;
  }

  // --- HISTORIAL UNDO / REDO DEL EDITOR ---
  function blurEditorObstacleFocus() {
    const el = document.activeElement;
    if (!el || el === document.body) return;
    if (el.closest && el.closest('#panels-popover')) return;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
      el.blur();
    }
  }

  function captureEditorSnapshot() {
    return {
      slots: cloneSlots(getEditorTargetSlots()),
      decimalLength: config.decimalLength,
      decimalFreeBlockSize: config.decimalFreeBlockSize,
      decimalFreeRows: config.decimalFreeRows,
      binaryLength: config.binaryLength,
      binaryFreeBlockSize: config.binaryFreeBlockSize,
      binaryFreeRows: config.binaryFreeRows,
      hexLength: config.hexLength,
      hexFreeBlockSize: config.hexFreeBlockSize,
      hexFreeRows: config.hexFreeRows,
      cardCount: config.cardCount,
      cardGrouping: config.cardGrouping
    };
  }

  function applyEditorSnapshot(snap) {
    exitEditorReorderMode();
    if (Number.isFinite(Number(snap.decimalLength))) {
      config.decimalLength = Number(snap.decimalLength);
    }
    if ([1, 2, 3].includes(Number(snap.decimalFreeBlockSize))) {
      config.decimalFreeBlockSize = Number(snap.decimalFreeBlockSize);
      config.decimalCols = config.decimalFreeBlockSize;
    }
    if ([1, 2, 3].includes(Number(snap.decimalFreeRows))) {
      config.decimalFreeRows = Number(snap.decimalFreeRows);
      config.decimalRows = config.decimalFreeRows;
    }
    if (Number.isFinite(Number(snap.binaryLength))) {
      config.binaryLength = Number(snap.binaryLength);
    }
    if ([1, 2, 3, 4].includes(Number(snap.binaryFreeBlockSize))) {
      config.binaryFreeBlockSize = Number(snap.binaryFreeBlockSize);
      if ([2, 3, 4].includes(config.binaryFreeBlockSize)) {
        config.binaryCols = config.binaryFreeBlockSize;
      }
    }
    if ([1, 2, 3].includes(Number(snap.binaryFreeRows))) {
      config.binaryFreeRows = Number(snap.binaryFreeRows);
      config.binaryRows = config.binaryFreeRows;
    }
    if (Number.isFinite(Number(snap.hexLength))) {
      config.hexLength = Number(snap.hexLength);
    }
    if ([1, 2, 3].includes(Number(snap.hexFreeBlockSize))) {
      config.hexFreeBlockSize = Number(snap.hexFreeBlockSize);
      config.hexCols = config.hexFreeBlockSize;
    }
    if ([1, 2, 3].includes(Number(snap.hexFreeRows))) {
      config.hexFreeRows = Number(snap.hexFreeRows);
      config.hexRows = config.hexFreeRows;
    }
    if (Number.isFinite(Number(snap.cardCount))) {
      const maxCards = config.cardNoRepeat ? 52 : 208;
      config.cardCount = Math.min(maxCards, Math.max(1, Number(snap.cardCount)));
    }
    if ([1, 2, 3, 4].includes(Number(snap.cardGrouping))) {
      config.cardGrouping = Number(snap.cardGrouping);
    }
    document.body.classList.toggle('casillero-mode', config.mode === 'casillero');
    const isDec = config.discipline === 'decimals';
    const isHex = config.discipline === 'hex';
    const isCards = config.discipline === 'cards';
    els.inputDecLength.value = config.decimalLength;
    if (els.inputBinLength) els.inputBinLength.value = config.binaryLength;
    if (els.inputHexLength) els.inputHexLength.value = config.hexLength;
    if (els.inputCardsLength) els.inputCardsLength.value = config.cardCount;
    if (els.mobileCountRailWrap) {
      els.mobileCountRailWrap.hidden = !isMobileViewport();
    }
    if (els.inputMobileEditorCount) {
      els.inputMobileEditorCount.min = '1';
      els.inputMobileEditorCount.max = isCards
        ? String(config.cardNoRepeat ? 52 : 208)
        : config.discipline === 'binaries'
          ? '504'
          : '200';
      els.inputMobileEditorCount.value = isDec
        ? config.decimalLength
        : isHex
          ? config.hexLength
          : isCards
            ? config.cardCount
            : config.binaryLength;
      els.inputMobileEditorCount.setAttribute('aria-label', isCards ? 'Cantidad de cartas' : 'Cantidad de dígitos');
    }
    persistConfig();
    setEditorTargetSlots(cloneSlots(snap.slots));
    runtime.selectedSlots.clear();
    renderEditorCanvas();
    renderIdlePreview();
  }

  function updateMobileEditorHistoryButtons() {
    if (els.btnMobileEditorUndo) {
      els.btnMobileEditorUndo.disabled = runtime.editorUndoStack.length === 0;
    }
    if (els.btnMobileEditorRedo) {
      els.btnMobileEditorRedo.disabled = runtime.editorRedoStack.length === 0;
    }
  }

  function clearEditorHistory() {
    runtime.editorUndoStack = [];
    runtime.editorRedoStack = [];
    updateMobileEditorHistoryButtons();
  }

  function pushEditorUndoSnapshot(snapshotBeforeChange) {
    runtime.editorUndoStack.push(snapshotBeforeChange);
    if (runtime.editorUndoStack.length > MAX_UNDO_HISTORY) {
      runtime.editorUndoStack.shift();
    }
    runtime.editorRedoStack = [];
    updateMobileEditorHistoryButtons();
  }

  function undoEditor() {
    if (runtime.phase !== 'EDITOR' || runtime.editorUndoStack.length === 0) return;
    hideEditorContextMenu();
    runtime.editorRedoStack.push(captureEditorSnapshot());
    applyEditorSnapshot(runtime.editorUndoStack.pop());
    updateMobileEditorHistoryButtons();
  }

  function redoEditor() {
    if (runtime.phase !== 'EDITOR' || runtime.editorRedoStack.length === 0) return;
    hideEditorContextMenu();
    runtime.editorUndoStack.push(captureEditorSnapshot());
    applyEditorSnapshot(runtime.editorRedoStack.pop());
    updateMobileEditorHistoryButtons();
  }

  // --- COPIAR / PEGAR / ELIMINAR Y MENÚ CONTEXTUAL ---
  function hideEditorContextMenu() {
    els.editorContextMenu.classList.add('hidden');
    els.editorContextMenu.innerHTML = '';
  }

  function copySlotsFromIndices(indices) {
    if (!indices || indices.length === 0) return;
    const targetSlots = getEditorTargetSlots();
    const slotSizes = getActiveFreeSlotSizes(targetSlots);
    const sorted = [...indices].sort((a, b) => a - b);
    const copied = sorted
      .map((idx) => {
        const s = targetSlots[idx];
        if (!s) return null;
        const out = { x: s.x, y: s.y };
        if (slotSizes && Number.isInteger(slotSizes[idx])) {
          out.size = slotSizes[idx];
        } else if (Number.isInteger(s.size)) {
          out.size = s.size;
        }
        if (config.discipline === 'binaries' || getCurrentDisciplineRows() > 1 || (s.rows && s.rows > 1)) {
          const shape = getBinarySlotShape(s);
          out.cols = shape.cols;
          out.rows = shape.rows;
        }
        return out;
      })
      .filter(Boolean);

    if (copied.length === 0) return;
    runtime.editorClipboard = copied;
    runtime.pasteRepeatCount = 0;
  }

  function copySelectedSlots() {
    copySlotsFromIndices(Array.from(runtime.selectedSlots));
  }

  function copyAllSlots() {
    const count = getSlotCountForCurrentConfig();
    copySlotsFromIndices(Array.from({ length: count }, (_, i) => i));
  }

  function pasteClipboardSlots(targetCenterPct = null) {
    if (!runtime.editorClipboard || runtime.editorClipboard.length === 0) return;
    exitEditorReorderMode();

    const count = getSlotCountForCurrentConfig();
    const defSize = getActiveFreeDefaultSize();
    const maxTotalLen =
      config.discipline === 'binaries'
        ? 504
        : config.discipline === 'cards'
          ? config.cardNoRepeat
            ? 52
            : 208
          : 200;
    const curTotalLen =
      config.discipline === 'decimals'
        ? config.decimalLength
        : config.discipline === 'hex'
          ? config.hexLength
          : config.discipline === 'cards'
            ? config.cardCount
            : config.binaryLength;
    let toPaste = [];
    let addedDigits = 0;

    let remainingDigits = maxTotalLen - curTotalLen;
    if (remainingDigits <= 0) return;
    for (let i = 0; i < runtime.editorClipboard.length; i++) {
      const orig = runtime.editorClipboard[i];
      const sz = Number.isInteger(orig.size) ? orig.size : defSize;
      if (sz <= remainingDigits) {
        toPaste.push({ ...orig, size: sz });
        remainingDigits -= sz;
        addedDigits += sz;
      } else {
        break;
      }
    }
    if (toPaste.length === 0) return;

    const snapBefore = captureEditorSnapshot();
    const targetSlots = getEditorTargetSlots().slice(0, count);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    toPaste.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    let dx = 0;
    let dy = 0;

    if (targetCenterPct) {
      dx = targetCenterPct.x - centerX;
      dy = targetCenterPct.y - centerY;
    } else {
      runtime.pasteRepeatCount++;
      dx = 3 * runtime.pasteRepeatCount;
      dy = 5 * runtime.pasteRepeatCount;
    }

    dx = Math.max(3 - minX, Math.min(97 - maxX, dx));
    dy = Math.max(5 - minY, Math.min(95 - maxY, dy));

    const refSlotNode = els.layoutCanvas?.querySelector('.draggable-slot');
    const refHalf = getSlotHalfSizePct(refSlotNode);
    const newIndices = new Set();
    toPaste.forEach((orig) => {
      let nx = orig.x + dx;
      let ny = orig.y + dy;
      if (config.snapToGrid) {
        const snapped = snapSlotBoxToGrid(nx, ny, refHalf.halfW, refHalf.halfH);
        nx = snapped.x;
        ny = snapped.y;
      } else {
        nx = Math.max(3, Math.min(97, nx));
        ny = Math.max(5, Math.min(95, ny));
      }
      nx = roundCoord(nx);
      ny = roundCoord(ny);

      const newIdx = targetSlots.length;
      const nextSlot = { x: nx, y: ny };
      if (Number.isInteger(orig.size) && orig.size !== defSize) {
        nextSlot.size = orig.size;
      }
      if (config.discipline === 'binaries' || getCurrentDisciplineRows() > 1 || Number.isInteger(orig.rows)) {
        if (Number.isInteger(orig.cols)) nextSlot.cols = orig.cols;
        if (Number.isInteger(orig.rows)) nextSlot.rows = orig.rows;
      }
      targetSlots.push(nextSlot);
      newIndices.add(newIdx);
    });

    if (config.discipline === 'decimals') {
      config.decimalLength = Math.min(200, config.decimalLength + addedDigits);
      els.inputDecLength.value = config.decimalLength;
    } else if (config.discipline === 'hex') {
      config.hexLength = Math.min(200, config.hexLength + addedDigits);
      if (els.inputHexLength) els.inputHexLength.value = config.hexLength;
    } else if (config.discipline === 'cards') {
      const maxCards = config.cardNoRepeat ? 52 : 208;
      config.cardCount = Math.min(maxCards, (Number(config.cardCount) || 12) + addedDigits);
      if (els.inputCardsLength) els.inputCardsLength.value = config.cardCount;
    } else {
      config.binaryLength = Math.min(504, config.binaryLength + addedDigits);
      if (els.inputBinLength) els.inputBinLength.value = config.binaryLength;
    }

    pushEditorUndoSnapshot(snapBefore);
    persistConfig();
    setEditorTargetSlots(targetSlots);
    runtime.selectedSlots = newIndices;
    syncUI();
  }

  function deleteSelectedSlots() {
    if (runtime.selectedSlots.size === 0) return;
    exitEditorReorderMode();

    const count = getSlotCountForCurrentConfig();
    if (count <= 1) return;

    const toDelete = new Set(
      Array.from(runtime.selectedSlots).filter((idx) => idx >= 0 && idx < count)
    );
    if (toDelete.size === 0) return;

    if (toDelete.size >= count) {
      const firstIdx = Math.min(...toDelete);
      toDelete.delete(firstIdx);
    }
    if (toDelete.size === 0) return;

    const snapBefore = captureEditorSnapshot();
    const targetSlots = getEditorTargetSlots().slice(0, count);
    const slotSizes = getActiveFreeSlotSizes(targetSlots);
    const remainingSlots = targetSlots.filter((_, idx) => !toDelete.has(idx));
    const remainingDigits = slotSizes.reduce(
      (sum, sz, idx) => (toDelete.has(idx) ? sum : sum + sz),
      0
    );

    if (config.discipline === 'decimals') {
      config.decimalLength = Math.max(1, remainingDigits);
      els.inputDecLength.value = config.decimalLength;
    } else if (config.discipline === 'hex') {
      config.hexLength = Math.max(1, remainingDigits);
      if (els.inputHexLength) els.inputHexLength.value = config.hexLength;
    } else if (config.discipline === 'cards') {
      config.cardCount = Math.max(1, remainingDigits);
      if (els.inputCardsLength) els.inputCardsLength.value = config.cardCount;
    } else {
      config.binaryLength = Math.max(1, remainingDigits);
      if (els.inputBinLength) els.inputBinLength.value = config.binaryLength;
    }

    pushEditorUndoSnapshot(snapBefore);
    persistConfig();
    setEditorTargetSlots(remainingSlots);
    runtime.selectedSlots.clear();
    syncUI();
  }

  function updateEditorReorderVisuals() {
    const state = runtime.editorReorderState;
    const active = Boolean(state);
    if (els.layoutCanvas) {
      els.layoutCanvas.classList.toggle('is-reorder-mode', active);
    }
    if (els.editorReorderBanner) {
      els.editorReorderBanner.classList.toggle('hidden', !active);
    }
    if (active && els.editorReorderText) {
      const countMoving = state.movingIndices.length;
      const maxPos = state.maxTargetIdx + 1;
      if (countMoving === 1) {
        els.editorReorderText.textContent = `Cambiar orden de #${state.movingIndices[0] + 1}: haz clic en la posición destino (#1–#${maxPos}) · Esc para cancelar`;
      } else {
        els.editorReorderText.textContent = `Cambiar orden (${countMoving} fichas): haz clic en la posición inicial destino (#1–#${maxPos}) · Esc para cancelar`;
      }
    }
    if (!els.layoutCanvas) return;
    const movingSet = active ? new Set(state.movingIndices) : null;
    els.layoutCanvas.querySelectorAll('.draggable-slot').forEach((node) => {
      const idx = Number(node.dataset.slotIdx);
      const isSource = active && movingSet.has(idx);
      const isDisabled = active && idx > state.maxTargetIdx;
      const isTarget = active && !isDisabled;
      node.classList.toggle('reorder-source', isSource);
      node.classList.toggle('reorder-disabled', isDisabled);
      node.classList.toggle('reorder-target', isTarget);
    });
  }

  function exitEditorReorderMode() {
    if (!runtime.editorReorderState) return;
    runtime.editorReorderState = null;
    updateEditorReorderVisuals();
  }

  function enterEditorReorderMode(indices) {
    const count = getSlotCountForCurrentConfig();
    const sorted = Array.from(new Set(indices))
      .filter((idx) => idx >= 0 && idx < count)
      .sort((a, b) => a - b);
    if (sorted.length === 0 || sorted.length >= count) return;
    runtime.editorReorderState = {
      movingIndices: sorted,
      maxTargetIdx: count - sorted.length
    };
    updateEditorReorderVisuals();
  }

  function applyEditorReorder(targetIdx) {
    const state = runtime.editorReorderState;
    if (!state) return;
    if (targetIdx < 0 || targetIdx > state.maxTargetIdx) return;

    const count = getSlotCountForCurrentConfig();
    const allSlots = getEditorTargetSlots();
    const visible = allSlots.slice(0, count);
    const trailing = allSlots.slice(count);
    const movingSet = new Set(state.movingIndices);

    const movingItems = state.movingIndices.map((i) => visible[i]).filter(Boolean);
    const remainingItems = visible.filter((_, i) => !movingSet.has(i));
    remainingItems.splice(targetIdx, 0, ...movingItems);

    const snapBefore = captureEditorSnapshot();
    pushEditorUndoSnapshot(snapBefore);

    runtime.editorReorderState = null;
    setEditorTargetSlots([...remainingItems, ...trailing]);

    const nextSelected = new Set();
    for (let i = 0; i < movingItems.length; i++) {
      nextSelected.add(targetIdx + i);
    }
    runtime.selectedSlots = nextSelected;
    renderEditorCanvas();
  }

  function mergeSelectedDecimalSlots() {
    exitEditorReorderMode();
    const count = getSlotCountForCurrentConfig();
    const selected = Array.from(runtime.selectedSlots)
      .filter((idx) => idx >= 0 && idx < count)
      .sort((a, b) => a - b);
    if (selected.length < 2) return;

    const allSlots = getEditorTargetSlots();
    const visible = allSlots.slice(0, count);
    const trailing = allSlots.slice(count);
    const defSize = getActiveFreeDefaultSize();
    const slotSizes = getActiveFreeSlotSizes(visible);
    const isMatrixCapable =
      config.discipline !== 'cards' &&
      (config.discipline === 'binaries' ||
        getCurrentDisciplineRows() > 1 ||
        selected.some((idx) => (visible[idx]?.rows || 1) > 1));

    const mergedSize = selected.reduce((sum, idx) => sum + (slotSizes[idx] || defSize), 0);
    const isContiguous = selected.every((val, i) => i === 0 || val === selected[i - 1] + 1);

    const { refW } = getStageReferenceDimensions();
    const canvasW = els.layoutCanvas?.clientWidth || refW;
    const canvasH = els.layoutCanvas?.clientHeight || canvasW / CANVAS_ASPECT_RATIO;
    const fs = getEditorPreviewFontSize();
    const { stepX, stepY } = getEditorGridSteps();

    let mergedCols = mergedSize;
    let mergedRows = 1;
    let mx = visible[selected[0]].x;
    let my = visible[selected[0]].y;

    if (isMatrixCapable) {
      const rowTolY = Math.max(1.8, ((0.72 * fs) / canvasH) * 100);
      const selMeta = selected.map((idx) => {
        const s = visible[idx];
        const shape = getBinarySlotShape(s);
        return {
          idx,
          x: s.x,
          y: s.y,
          cols: shape.cols,
          rows: shape.rows,
          effSize: slotSizes[idx] || shape.size
        };
      });

      const byY = [...selMeta].sort((a, b) =>
        Math.abs(a.y - b.y) > rowTolY ? a.y - b.y : a.x - b.x
      );
      const visualRows = [];
      byY.forEach((item) => {
        const lastRow = visualRows[visualRows.length - 1];
        if (lastRow && Math.abs(item.y - lastRow[0].y) <= rowTolY) {
          lastRow.push(item);
        } else {
          visualRows.push([item]);
        }
      });

      if (visualRows.length === 1) {
        const sameRows = visualRows[0].every((m) => m.rows === visualRows[0][0].rows);
        if (sameRows && visualRows[0][0].rows > 1) {
          mergedRows = visualRows[0][0].rows;
          mergedCols = Math.max(1, Math.ceil(mergedSize / mergedRows));
        } else {
          mergedRows = 1;
          mergedCols = mergedSize;
        }
      } else {
        mergedRows = visualRows.reduce((sum, vr) => sum + Math.max(...vr.map((m) => m.rows)), 0);
        mergedCols = Math.max(
          1,
          ...visualRows.map((vr) =>
            vr.reduce((sum, m) => sum + Math.min(m.cols, m.effSize), 0)
          )
        );
        mergedRows = Math.min(mergedRows, Math.max(1, Math.ceil(mergedSize / mergedCols)));
      }

      if (isContiguous || visualRows.length > 1) {
        const xs = selMeta.map((m) => m.x);
        const ys = selMeta.map((m) => m.y);
        mx = (Math.min(...xs) + Math.max(...xs)) / 2;
        my = (Math.min(...ys) + Math.max(...ys)) / 2;
      }
    } else if (isContiguous) {
      mx = selected.reduce((sum, idx) => sum + visible[idx].x, 0) / selected.length;
      my = selected.reduce((sum, idx) => sum + visible[idx].y, 0) / selected.length;
    }

    if (config.snapToGrid) {
      const approxW = Math.max(2.2, (((mergedCols * 0.64 + 0.16) * fs + 8) / canvasW) * 100);
      const approxH = Math.max(2.6, (((mergedRows * 1.04 * fs + 4) / canvasH) * 100));
      const boxW = Math.ceil(approxW / stepX) * stepX;
      const boxH = Math.ceil(approxH / stepY) * stepY;
      const snapped = snapSlotBoxToGrid(mx, my, boxW / 2, boxH / 2);
      mx = snapped.x;
      my = snapped.y;
    }

    const snapBefore = captureEditorSnapshot();
    pushEditorUndoSnapshot(snapBefore);

    const selectedSet = new Set(selected);
    const firstIdx = selected[0];
    const nextVisible = [];
    visible.forEach((slot, idx) => {
      if (idx === firstIdx) {
        const mergedSlot = {
          x: roundCoord(Math.max(3, Math.min(97, mx))),
          y: roundCoord(Math.max(5, Math.min(95, my)))
        };
        if (isMatrixCapable) {
          mergedSlot.size = mergedSize;
          mergedSlot.cols = mergedCols;
          mergedSlot.rows = mergedRows;
        } else if (mergedSize !== defSize) {
          mergedSlot.size = mergedSize;
        }
        if (selected.every((sIdx) => visible[sIdx]?.ignoreFilter === true)) {
          mergedSlot.ignoreFilter = true;
        }
        nextVisible.push(mergedSlot);
      } else if (!selectedSet.has(idx)) {
        nextVisible.push({ ...slot });
      }
    });

    setEditorTargetSlots([...nextVisible, ...trailing]);
    runtime.selectedSlots = new Set([firstIdx]);
    renderEditorCanvas();
  }

  function canSplitDecimalSlots(indices) {
    if (!indices || indices.length === 0) return false;
    const count = getSlotCountForCurrentConfig();
    const allSlots = getEditorTargetSlots();
    const slotSizes = getActiveFreeSlotSizes(allSlots.slice(0, count));
    return indices.some((idx) => idx >= 0 && idx < count && (slotSizes[idx] || 1) > 1);
  }

  function splitSelectedDecimalSlots(indices) {
    if (!canSplitDecimalSlots(indices)) return;
    exitEditorReorderMode();

    const count = getSlotCountForCurrentConfig();
    const allSlots = getEditorTargetSlots();
    const visible = allSlots.slice(0, count);
    const trailing = allSlots.slice(count);
    const slotSizes = getActiveFreeSlotSizes(visible);
    const targetSet = new Set(indices.filter((idx) => idx >= 0 && idx < count));
    const isMatrixCapable =
      config.discipline !== 'cards' &&
      (config.discipline === 'binaries' ||
        getCurrentDisciplineRows() > 1 ||
        visible.some((s, i) => targetSet.has(i) && (s?.rows || 1) > 1));
    const defSize = getCurrentDisciplineCols();
    const hasMultiRowBinaryMatrix =
      isMatrixCapable &&
      Array.from(targetSet).some((idx) => {
        const shape = getBinarySlotShape(visible[idx]);
        const effSize = slotSizes[idx] || shape.size;
        return shape.rows > 1 && effSize > shape.cols;
      });
    const hasAboveDefault =
      !hasMultiRowBinaryMatrix &&
      Array.from(targetSet).some((idx) => (slotSizes[idx] || 1) > defSize);

    const { refW } = getStageReferenceDimensions();
    const canvasW = els.layoutCanvas?.clientWidth || refW;
    const canvasH = els.layoutCanvas?.clientHeight || canvasW / CANVAS_ASPECT_RATIO;
    const fs = getEditorPreviewFontSize();
    const { stepX, stepY } = getEditorGridSteps();

    const charWPct = ((0.62 * fs) / canvasW) * 100;
    const rawBoxW = (chars) => {
      if (config.discipline === 'cards') {
        const wEm = chars * 1.82 + Math.max(0, chars - 1) * 0.16 + 0.52;
        return Math.max(4.0, ((wEm * fs + 10) / canvasW) * 100);
      }
      return Math.max(2.0, (((chars * 0.64 + 0.14) * fs + 6) / canvasW) * 100);
    };
    const slotW = (chars) =>
      config.snapToGrid ? Math.ceil(rawBoxW(chars) / stepX) * stepX : rawBoxW(chars);
    const gapW = config.snapToGrid
      ? Math.max(stepX, Math.ceil((((0.16 * fs) / canvasW) * 100) / stepX) * stepX)
      : Math.max(0.9, ((0.18 * fs) / canvasW) * 100);
    const rowHalfH = Math.max(2.0, (((1.08 * fs + 4) / canvasH) * 100) / 2);
    const rowPitchY = config.snapToGrid
      ? Math.max(stepY, Math.ceil((((1.04 * fs) / canvasH) * 100) / stepY) * stepY)
      : Math.max(2.6, ((1.06 * fs) / canvasH) * 100);

    const snapLeftEdge = (leftPct, widthPct) => {
      if (!config.snapToGrid) return Math.max(3, Math.min(97 - widthPct, leftPct));
      const minLeft = 50 + Math.ceil((3 - 50) / stepX) * stepX;
      const maxLeft = 50 + Math.floor((97 - widthPct - 50) / stepX) * stepX;
      const snapped = 50 + Math.round((leftPct - 50) / stepX) * stepX;
      return Math.max(minLeft, Math.min(Math.max(minLeft, maxLeft), snapped));
    };

    const snapY = (cy, widthPct) => {
      if (!config.snapToGrid) return Math.max(5, Math.min(95, cy));
      return snapSlotBoxToGrid(50, cy, widthPct / 2, rowHalfH).y;
    };

    const snapBefore = captureEditorSnapshot();
    pushEditorUndoSnapshot(snapBefore);

    const nextVisible = [];
    const nextSelected = new Set();

    visible.forEach((slot, idx) => {
      const effSize = slotSizes[idx] || 1;
      if (!targetSet.has(idx)) {
        nextVisible.push({ ...slot });
        return;
      }

      // 1) En matrices de varias filas (ej. 3x2 = 6), partir primero por filas
      if (isMatrixCapable) {
        const shape = getBinarySlotShape(slot);
        if (shape.rows > 1 && effSize > shape.cols) {
          const rowChunks = [];
          let rem = effSize;
          while (rem > 0) {
            const take = Math.min(shape.cols, rem);
            rowChunks.push(take);
            rem -= take;
          }

          let prevRowY = -Infinity;
          rowChunks.forEach((cLen, rIdx) => {
            const w = slotW(cLen);
            const rawY = slot.y + (rIdx - (shape.rows - 1) / 2) * rowPitchY;
            let sy = snapY(rawY, w);
            if (sy < prevRowY + rowPitchY - 0.05) {
              sy = Math.min(95, prevRowY + rowPitchY);
            }
            prevRowY = sy;

            // Si la última fila tiene menos bits que shape.cols, alinear a la izquierda bajo la matriz
            const leftShift = cLen < shape.cols ? ((shape.cols - cLen) * charWPct) / 2 : 0;
            const rawX = slot.x - leftShift;
            const sx = config.snapToGrid
              ? snapLeftEdge(rawX - w / 2, w) + w / 2
              : Math.max(3, Math.min(97, rawX));

            nextSelected.add(nextVisible.length);
            const rowSlot = {
              x: roundCoord(sx),
              y: roundCoord(sy),
              size: cLen,
              cols: cLen,
              rows: 1
            };
            if (slot.ignoreFilter === true) rowSlot.ignoreFilter = true;
            nextVisible.push(rowSlot);
          });
          return;
        }

        if (hasMultiRowBinaryMatrix) {
          nextSelected.add(nextVisible.length);
          nextVisible.push({ ...slot });
          return;
        }
      }

      // 2) Separación horizontal de una fila (o bloque decimal) en su propia posición sin mover ningún otro grupo
      let chunkLengths = null;
      if (hasAboveDefault) {
        if (effSize > defSize) {
          chunkLengths = [];
          let rem = effSize;
          while (rem > 0) {
            const take = Math.min(defSize, rem);
            chunkLengths.push(take);
            rem -= take;
          }
        }
      } else if (effSize > 1) {
        chunkLengths = new Array(effSize).fill(1);
      }

      if (!chunkLengths || chunkLengths.length <= 1) {
        nextSelected.add(nextVisible.length);
        nextVisible.push({ ...slot });
        return;
      }

      const widths = chunkLengths.map(slotW);
      const totalW = widths.reduce((a, b) => a + b, 0) + (widths.length - 1) * gapW;
      const baseY = snapY(slot.y, widths[0]);
      let startLeft = Math.max(3, Math.min(97 - totalW, slot.x - totalW / 2));
      startLeft = snapLeftEdge(startLeft, totalW);

      let curLeft = startLeft;
      chunkLengths.forEach((cLen, cIdx) => {
        const w = widths[cIdx];
        const subSlot = {
          x: roundCoord(Math.max(3, Math.min(97, curLeft + w / 2))),
          y: roundCoord(baseY)
        };
        if (isMatrixCapable) {
          subSlot.size = cLen;
          subSlot.cols = cLen;
          subSlot.rows = 1;
        } else if (cLen !== defSize) {
          subSlot.size = cLen;
        }
        if (slot.ignoreFilter === true) {
          subSlot.ignoreFilter = true;
        }
        nextSelected.add(nextVisible.length);
        nextVisible.push(subSlot);
        curLeft += w + gapW;
      });
    });

    setEditorTargetSlots([...nextVisible, ...trailing]);
    runtime.selectedSlots = nextSelected;
    renderEditorCanvas();
  }

  function clearSmartGuides() {
    if (!els.editorGridSvg || config.snapToGrid) return;
    els.editorGridSvg.innerHTML = '';
  }

  function renderSmartGuides(guides) {
    const svg = els.editorGridSvg;
    if (!svg || config.snapToGrid) return;
    if (!guides || guides.length === 0) {
      svg.innerHTML = '';
      return;
    }
    svg.innerHTML = guides
      .map((g) => {
        const extra = g.isCenter ? ' is-center' : g.isGap ? ' is-gap' : '';
        return `<line x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}" class="editor-smart-guide${extra}" vector-effect="non-scaling-stroke" />`;
      })
      .join('');
  }

  function computeSmartGuideSnap(selBox, refBoxes, threshX, threshY) {
    const pickBetter = (current, cand, thresh) => {
      if (!current) return cand;
      const band = Math.max(0.08, thresh * 0.25);
      if (Math.abs(cand.dist - current.dist) <= band) {
        if (cand.priority !== current.priority) return cand.priority < current.priority ? cand : current;
        if (Math.abs(cand.orthoDist - current.orthoDist) > 1) {
          return cand.orthoDist < current.orthoDist ? cand : current;
        }
      }
      return cand.dist < current.dist ? cand : current;
    };

    let bestX = null;
    let bestY = null;

    // 1) Eje central del lienzo (50%)
    const dCenterX = Math.abs(selBox.cx - 50);
    if (dCenterX <= threshX) {
      bestX = {
        dist: dCenterX,
        priority: 0,
        orthoDist: 0,
        delta: 50 - selBox.cx,
        lineX: 50,
        isCenter: true,
        isGap: false
      };
    }
    const dCenterY = Math.abs(selBox.cy - 50);
    if (dCenterY <= threshY) {
      bestY = {
        dist: dCenterY,
        priority: 0,
        orthoDist: 0,
        delta: 50 - selBox.cy,
        lineY: 50,
        isCenter: true,
        isGap: false
      };
    }

    // 2) Alineación entre bordes y centros compatibles (nunca borde con centro)
    refBoxes.forEach((ref) => {
      const orthoY = Math.max(0, Math.max(selBox.top - ref.bottom, ref.top - selBox.bottom));
      const orthoX = Math.max(0, Math.max(selBox.left - ref.right, ref.left - selBox.right));

      const xPairs = [
        { sVal: selBox.cx, rVal: ref.cx, priority: 0 },
        { sVal: selBox.left, rVal: ref.left, priority: 1 },
        { sVal: selBox.right, rVal: ref.right, priority: 1 }
      ];
      if (orthoY <= 12) {
        xPairs.push(
          { sVal: selBox.left, rVal: ref.right, priority: 2 },
          { sVal: selBox.right, rVal: ref.left, priority: 2 }
        );
      }
      xPairs.forEach((p) => {
        const d = Math.abs(p.rVal - p.sVal);
        if (d <= threshX) {
          bestX = pickBetter(
            bestX,
            {
              dist: d,
              priority: p.priority,
              orthoDist: orthoY,
              delta: p.rVal - p.sVal,
              lineX: p.rVal,
              isCenter: false,
              isGap: false
            },
            threshX
          );
        }
      });

      const yPairs = [
        { sVal: selBox.cy, rVal: ref.cy, priority: 0 },
        { sVal: selBox.top, rVal: ref.top, priority: 1 },
        { sVal: selBox.bottom, rVal: ref.bottom, priority: 1 }
      ];
      if (orthoX <= 12) {
        yPairs.push(
          { sVal: selBox.top, rVal: ref.bottom, priority: 2 },
          { sVal: selBox.bottom, rVal: ref.top, priority: 2 }
        );
      }
      yPairs.forEach((p) => {
        const d = Math.abs(p.rVal - p.sVal);
        if (d <= threshY) {
          bestY = pickBetter(
            bestY,
            {
              dist: d,
              priority: p.priority,
              orthoDist: orthoX,
              delta: p.rVal - p.sVal,
              lineY: p.rVal,
              isCenter: false,
              isGap: false
            },
            threshY
          );
        }
      });
    });

    // 3) Equidistancia vertical entre bloques en la misma columna (gaps iguales)
    const snapDxPre = bestX ? bestX.delta : 0;
    const colLeft = selBox.left + snapDxPre;
    const colRight = selBox.right + snapDxPre;
    const colRefs = refBoxes
      .filter((r) => Math.min(colRight, r.right) - Math.max(colLeft, r.left) > 0.5)
      .sort((a, b) => a.cy - b.cy);

    if (colRefs.length >= 2) {
      for (let i = 0; i < colRefs.length - 1; i++) {
        const a = colRefs[i];
        const b = colRefs[i + 1];
        const gap = b.top - a.bottom;
        if (gap < -0.2 || gap > 18) continue;

        // Colocar justo encima de A con el mismo hueco
        const deltaAbove = a.top - gap - selBox.bottom;
        if (Math.abs(deltaAbove) <= threshY) {
          bestY = pickBetter(
            bestY,
            {
              dist: Math.abs(deltaAbove),
              priority: 1.5,
              orthoDist: 0,
              delta: deltaAbove,
              isCenter: false,
              isGap: true,
              gapAxis: 'y',
              gapSegments: [
                { x: (Math.max(colLeft, a.left) + Math.min(colRight, a.right)) / 2, y1: a.top - gap, y2: a.top },
                { x: (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2, y1: a.bottom, y2: b.top }
              ]
            },
            threshY
          );
        }

        // Colocar justo debajo de B con el mismo hueco
        const deltaBelow = b.bottom + gap - selBox.top;
        if (Math.abs(deltaBelow) <= threshY) {
          bestY = pickBetter(
            bestY,
            {
              dist: Math.abs(deltaBelow),
              priority: 1.5,
              orthoDist: 0,
              delta: deltaBelow,
              isCenter: false,
              isGap: true,
              gapAxis: 'y',
              gapSegments: [
                { x: (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2, y1: a.bottom, y2: b.top },
                { x: (Math.max(colLeft, b.left) + Math.min(colRight, b.right)) / 2, y1: b.bottom, y2: b.bottom + gap }
              ]
            },
            threshY
          );
        }
      }
    }

    // 4) Equidistancia horizontal entre bloques en la misma fila (gaps iguales)
    const snapDyPre = bestY ? bestY.delta : 0;
    const rowTop = selBox.top + snapDyPre;
    const rowBot = selBox.bottom + snapDyPre;
    const rowRefs = refBoxes
      .filter((r) => Math.min(rowBot, r.bottom) - Math.max(rowTop, r.top) > 0.5)
      .sort((a, b) => a.cx - b.cx);

    if (rowRefs.length >= 2) {
      for (let i = 0; i < rowRefs.length - 1; i++) {
        const a = rowRefs[i];
        const b = rowRefs[i + 1];
        const gap = b.left - a.right;
        if (gap < -0.2 || gap > 18) continue;

        const deltaLeft = a.left - gap - selBox.right;
        if (Math.abs(deltaLeft) <= threshX) {
          bestX = pickBetter(
            bestX,
            {
              dist: Math.abs(deltaLeft),
              priority: 1.5,
              orthoDist: 0,
              delta: deltaLeft,
              isCenter: false,
              isGap: true,
              gapAxis: 'x',
              gapSegments: [
                { y: (Math.max(rowTop, a.top) + Math.min(rowBot, a.bottom)) / 2, x1: a.left - gap, x2: a.left },
                { y: (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2, x1: a.right, x2: b.left }
              ]
            },
            threshX
          );
        }

        const deltaRight = b.right + gap - selBox.left;
        if (Math.abs(deltaRight) <= threshX) {
          bestX = pickBetter(
            bestX,
            {
              dist: Math.abs(deltaRight),
              priority: 1.5,
              orthoDist: 0,
              delta: deltaRight,
              isCenter: false,
              isGap: true,
              gapAxis: 'x',
              gapSegments: [
                { y: (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2, x1: a.right, x2: b.left },
                { y: (Math.max(rowTop, b.top) + Math.min(rowBot, b.bottom)) / 2, x1: b.right, x2: b.right + gap }
              ]
            },
            threshX
          );
        }
      }
    }

    const snapDx = bestX ? bestX.delta : 0;
    const snapDy = bestY ? bestY.delta : 0;
    const snapped = {
      left: selBox.left + snapDx,
      right: selBox.right + snapDx,
      cx: selBox.cx + snapDx,
      top: selBox.top + snapDy,
      bottom: selBox.bottom + snapDy,
      cy: selBox.cy + snapDy
    };

    const guides = [];
    if (bestX) {
      if (bestX.isGap && Array.isArray(bestX.gapSegments)) {
        bestX.gapSegments.forEach((seg) => {
          guides.push({ x1: seg.x1, y1: seg.y, x2: seg.x2, y2: seg.y, isGap: true });
        });
      } else if (bestX.isCenter) {
        guides.push({ x1: 50, y1: 0, x2: 50, y2: 100, isCenter: true });
      } else {
        let minY = snapped.top;
        let maxY = snapped.bottom;
        refBoxes.forEach((r) => {
          if (
            Math.abs(r.cx - bestX.lineX) < 0.08 ||
            Math.abs(r.left - bestX.lineX) < 0.08 ||
            Math.abs(r.right - bestX.lineX) < 0.08
          ) {
            minY = Math.min(minY, r.top);
            maxY = Math.max(maxY, r.bottom);
          }
        });
        guides.push({
          x1: bestX.lineX,
          y1: Math.max(0, minY - 2),
          x2: bestX.lineX,
          y2: Math.min(100, maxY + 2),
          isCenter: false
        });
      }
    }
    if (bestY) {
      if (bestY.isGap && Array.isArray(bestY.gapSegments)) {
        bestY.gapSegments.forEach((seg) => {
          guides.push({ x1: seg.x, y1: seg.y1, x2: seg.x, y2: seg.y2, isGap: true });
        });
      } else if (bestY.isCenter) {
        guides.push({ x1: 0, y1: 50, x2: 100, y2: 50, isCenter: true });
      } else {
        let minX = snapped.left;
        let maxX = snapped.right;
        refBoxes.forEach((r) => {
          if (
            Math.abs(r.cy - bestY.lineY) < 0.08 ||
            Math.abs(r.top - bestY.lineY) < 0.08 ||
            Math.abs(r.bottom - bestY.lineY) < 0.08
          ) {
            minX = Math.min(minX, r.left);
            maxX = Math.max(maxX, r.right);
          }
        });
        guides.push({
          x1: Math.max(0, minX - 2),
          y1: bestY.lineY,
          x2: Math.min(100, maxX + 2),
          y2: bestY.lineY,
          isCenter: false
        });
      }
    }

    return { snapDx, snapDy, guides };
  }

  function showEditorContextMenu(clientX, clientY, items) {
    const menu = els.editorContextMenu;
    menu.innerHTML = '';

    items.forEach((item) => {
      if (item.separator) {
        const sep = document.createElement('div');
        sep.className = 'ctx-menu-sep';
        menu.appendChild(sep);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ctx-menu-item${item.variant === 'warning' ? ' is-warning' : ''}`;
      btn.disabled = Boolean(item.disabled);
      btn.innerHTML = `<span>${escapeHtml(item.label)}</span>${item.shortcut ? `<kbd>${escapeHtml(item.shortcut)}</kbd>` : ''}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        blurEditorObstacleFocus();
        hideEditorContextMenu();
        item.action();
      });
      menu.appendChild(btn);
    });

    menu.classList.remove('hidden');

    const rect = menu.getBoundingClientRect();
    const left = Math.min(clientX, window.innerWidth - rect.width - 8);
    const top = Math.min(clientY, window.innerHeight - rect.height - 8);
    menu.style.left = `${Math.max(8, left)}px`;
    menu.style.top = `${Math.max(8, top)}px`;
  }

  function openSlotContextMenu(e, slotIdx) {
    e.preventDefault();
    e.stopPropagation();
    exitEditorReorderMode();

    const count = getSlotCountForCurrentConfig();
    const isSelected = runtime.selectedSlots.has(slotIdx);
    const reorderTargets = isSelected
      ? Array.from(runtime.selectedSlots).filter((idx) => idx >= 0 && idx < count)
      : [slotIdx];
    const canReorder = count > 1 && reorderTargets.length > 0 && reorderTargets.length < count;

    const menuItems = [
      {
        label: 'Cambiar orden',
        disabled: !canReorder,
        action: () => {
          if (!runtime.selectedSlots.has(slotIdx)) {
            runtime.selectedSlots.clear();
            runtime.selectedSlots.add(slotIdx);
            updateSelectionVisuals();
          }
          enterEditorReorderMode(
            Array.from(runtime.selectedSlots).filter((idx) => idx >= 0 && idx < count)
          );
        }
      }
    ];

    {
      const canMerge = isSelected && runtime.selectedSlots.size >= 2;
      const splitTargets = isSelected ? reorderTargets : [slotIdx];
      const canSplit = canSplitDecimalSlots(splitTargets);
      const allSlots = getEditorTargetSlots();
      const allIgnored = splitTargets.every((idx) => allSlots[idx]?.ignoreFilter === true);
      menuItems.push(
        {
          label: 'Unir celdas',
          disabled: !canMerge,
          action: () => {
            mergeSelectedDecimalSlots();
          }
        },
        {
          label: 'Separar celdas',
          disabled: !canSplit,
          action: () => {
            if (!runtime.selectedSlots.has(slotIdx)) {
              runtime.selectedSlots.clear();
              runtime.selectedSlots.add(slotIdx);
              updateSelectionVisuals();
            }
            splitSelectedDecimalSlots(
              Array.from(runtime.selectedSlots).filter((idx) => idx >= 0 && idx < count)
            );
          }
        },
        {
          label: allIgnored ? '✓ Aleatorio (ignorar filtro)' : 'Aleatorio (ignorar filtro)',
          action: () => {
            pushEditorUndoSnapshot(captureEditorSnapshot());
            const next = cloneSlots(getEditorTargetSlots());
            const nextVal = !allIgnored;
            splitTargets.forEach((idx) => {
              if (!next[idx]) return;
              if (nextVal) next[idx].ignoreFilter = true;
              else delete next[idx].ignoreFilter;
            });
            setEditorTargetSlots(next);
            renderEditorCanvas();
          }
        }
      );
    }

    menuItems.push(
      { separator: true },
      {
        label: 'Copiar',
        shortcut: 'Ctrl+C',
        action: () => {
          if (!runtime.selectedSlots.has(slotIdx)) {
            runtime.selectedSlots.clear();
            runtime.selectedSlots.add(slotIdx);
            updateSelectionVisuals();
          }
          copySelectedSlots();
        }
      },
      {
        label: 'Eliminar celdas',
        variant: 'warning',
        disabled: count <= 1,
        action: () => {
          if (!runtime.selectedSlots.has(slotIdx)) {
            runtime.selectedSlots.clear();
            runtime.selectedSlots.add(slotIdx);
            updateSelectionVisuals();
          }
          deleteSelectedSlots();
        }
      }
    );

    showEditorContextMenu(e.clientX, e.clientY, menuItems);
  }

  function openCanvasContextMenu(e) {
    e.preventDefault();
    e.stopPropagation();
    exitEditorReorderMode();

    const rect = els.layoutCanvas.getBoundingClientRect();
    const clickPct = {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100
    };

    const count = getSlotCountForCurrentConfig();
    const hasSelection = runtime.selectedSlots.size > 0;
    const allSelected = runtime.selectedSlots.size >= count && count > 0;
    const hasClipboard = Array.isArray(runtime.editorClipboard) && runtime.editorClipboard.length > 0;

    showEditorContextMenu(e.clientX, e.clientY, [
      {
        label: 'Seleccionar todo',
        shortcut: 'Ctrl+A',
        disabled: allSelected,
        action: () => {
          runtime.selectedSlots = new Set(Array.from({ length: count }, (_, i) => i));
          updateSelectionVisuals();
        }
      },
      {
        label: 'Deseleccionar todo',
        shortcut: 'Esc',
        disabled: !hasSelection,
        action: () => {
          runtime.selectedSlots.clear();
          updateSelectionVisuals();
        }
      },
      { separator: true },
      {
        label: 'Copiar todo',
        disabled: count === 0,
        action: () => {
          copyAllSlots();
        }
      },
      {
        label: 'Pegar',
        shortcut: 'Ctrl+V',
        disabled: !hasClipboard,
        action: () => {
          pasteClipboardSlots(clickPct);
        }
      }
    ]);
  }

  // --- EDITOR DE PANEL LIBRE Y PANELES GUARDADOS ---
  function showPanelsNote(msg) {
    if (!els.panelsFolderNote) return;
    if (!msg) {
      els.panelsFolderNote.classList.add('hidden');
      els.panelsFolderNote.textContent = '';
      return;
    }
    els.panelsFolderNote.textContent = msg;
    els.panelsFolderNote.classList.remove('hidden');
  }

  function exitPanelOverwriteMode() {
    if (!runtime.panelOverwriteMode) return;
    runtime.panelOverwriteMode = false;
    updateEditorPanelHeaderUI();
    renderPanelsPopover();
  }

  function closePanelsPopover() {
    if (!els.panelsPopover) return;
    els.panelsPopover.classList.add('hidden');
    if (els.btnTogglePanelsPopover) els.btnTogglePanelsPopover.classList.remove('active');
    runtime.panelOverwriteMode = false;
    runtime.renamingPanelId = null;
    runtime.isNewPanelRename = false;
    hideEditorContextMenu();
    showPanelsNote('');
    updateEditorPanelHeaderUI();
  }

  function openPanelsPopover({ focusInput = !isMobileViewport(), overwriteMode = false, keepRenaming = false } = {}) {
    if (!els.panelsPopover) return;
    closeHotkeysPopover();
    closeDecGroupsPopover();
    closeBinGroupsPopover();
    closeHexGroupsPopover();
    closePresetsPopover();
    hideEditorContextMenu();
    els.inputNewPanelName.value = '';
    runtime.panelOverwriteMode = Boolean(overwriteMode);
    if (!keepRenaming) {
      runtime.renamingPanelId = null;
      runtime.isNewPanelRename = false;
    }
    els.panelsPopover.classList.remove('hidden');
    if (els.btnTogglePanelsPopover) els.btnTogglePanelsPopover.classList.add('active');
    showPanelsNote('');
    renderPanelsPopover();
    updateEditorPanelHeaderUI();
    if (focusInput && !overwriteMode) {
      requestAnimationFrame(() => els.inputNewPanelName.focus());
    }
  }

  function exportSinglePanelFile(panel) {
    const disc = panel.discipline || config.discipline;
    const payload = {
      type: 'speed-memory-panel',
      name: panel.name,
      discipline: disc,
      savedAt: new Date().toISOString(),
      slots: cloneSlots(panel.slots)
    };

    if (disc === 'decimals') {
      if (Number.isInteger(panel.decimalLength)) payload.decimalLength = panel.decimalLength;
      if ([1, 2, 3].includes(Number(panel.decimalFreeBlockSize))) {
        payload.decimalFreeBlockSize = Number(panel.decimalFreeBlockSize);
      }
      if ([1, 2, 3].includes(Number(panel.decimalFreeRows))) {
        payload.decimalFreeRows = Number(panel.decimalFreeRows);
      }
    } else if (disc === 'hex') {
      if (Number.isInteger(panel.hexLength)) payload.hexLength = panel.hexLength;
      if ([1, 2, 3].includes(Number(panel.hexFreeBlockSize))) {
        payload.hexFreeBlockSize = Number(panel.hexFreeBlockSize);
      }
      if ([1, 2, 3].includes(Number(panel.hexFreeRows))) {
        payload.hexFreeRows = Number(panel.hexFreeRows);
      }
    } else if (disc === 'cards') {
      if (Number.isInteger(panel.cardCount)) payload.cardCount = panel.cardCount;
      if ([1, 2, 3, 4].includes(Number(panel.cardGrouping))) {
        payload.cardGrouping = Number(panel.cardGrouping);
      }
    } else if (disc === 'binaries') {
      if (Number.isInteger(panel.binaryLength)) payload.binaryLength = panel.binaryLength;
      if ([1, 2, 3, 4].includes(Number(panel.binaryFreeBlockSize))) {
        payload.binaryFreeBlockSize = Number(panel.binaryFreeBlockSize);
      }
      if ([1, 2, 3].includes(Number(panel.binaryFreeRows))) {
        payload.binaryFreeRows = Number(panel.binaryFreeRows);
      }
      if (Number.isInteger(panel.binaryChainCount)) payload.binaryChainCount = panel.binaryChainCount;
    }
    const safeName = sanitizeFilename(panel.name) || 'panel';
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function loadSavedPanel(panel, shouldClose = true) {
    if (!panel || !Array.isArray(panel.slots)) return;
    const disc = config.discipline;

    if (disc === 'decimals') {
      if ([1, 2, 3].includes(Number(panel.decimalFreeBlockSize))) {
        config.decimalFreeBlockSize = Number(panel.decimalFreeBlockSize);
        config.decimalCols = config.decimalFreeBlockSize;
      }
      if ([1, 2, 3].includes(Number(panel.decimalFreeRows))) {
        config.decimalFreeRows = Number(panel.decimalFreeRows);
        config.decimalRows = config.decimalFreeRows;
      }
      config.decimalLength = getPanelTargetCount(panel, 'decimals');
      syncAllowedDigitsFromCurrentGroups();
    } else if (disc === 'hex') {
      if ([1, 2, 3].includes(Number(panel.hexFreeBlockSize))) {
        config.hexFreeBlockSize = Number(panel.hexFreeBlockSize);
        config.hexCols = config.hexFreeBlockSize;
      }
      if ([1, 2, 3].includes(Number(panel.hexFreeRows))) {
        config.hexFreeRows = Number(panel.hexFreeRows);
        config.hexRows = config.hexFreeRows;
      }
      config.hexLength = getPanelTargetCount(panel, 'hex');
      syncAllowedHexFromGroups();
    } else if (disc === 'cards') {
      if ([1, 2, 3, 4].includes(Number(panel.cardGrouping))) {
        config.cardGrouping = Number(panel.cardGrouping);
      }
      config.cardCount = getPanelTargetCount(panel, 'cards');
    } else if (disc === 'binaries') {
      if ([1, 2, 3, 4].includes(Number(panel.binaryFreeBlockSize))) {
        config.binaryFreeBlockSize = Number(panel.binaryFreeBlockSize);
        if ([2, 3, 4].includes(config.binaryFreeBlockSize)) {
          config.binaryCols = config.binaryFreeBlockSize;
        }
      }
      if ([1, 2, 3].includes(Number(panel.binaryFreeRows))) {
        config.binaryFreeRows = Number(panel.binaryFreeRows);
        config.binaryRows = config.binaryFreeRows;
      }
      config.binaryLength = getPanelTargetCount(panel, 'binaries');
    }
    if (!config.freeDraftSlotsByDiscipline) {
      config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
    }
    config.freeDraftSlotsByDiscipline[disc] = cloneSlots(panel.slots);
    config[getActivePanelIdKey(disc)] = panel.id;
    runtime.editorDirty = true;
    runtime.editorEnteredFromStandard = false;
    runtime.selectedSlots.clear();
    clearEditorHistory();
    showWarning('');
    persistConfig();
    if (shouldClose) {
      closePanelsPopover();
    } else {
      renderPanelsPopover();
    }
    syncUI();
  }

  async function overwriteExistingPanel(panelId) {
    const idx = panels.findIndex((p) => p.id === panelId && p.discipline === config.discipline);
    if (idx < 0) return;

    const disc = config.discipline;
    const count = getSlotCountForCurrentConfig();
    const currentSlots = getEditorTargetSlots().slice(0, count);
    const updatedPanel = {
      ...panels[idx],
      slots: cloneSlots(currentSlots)
    };

    if (disc === 'decimals') {
      updatedPanel.decimalLength = config.decimalLength;
      updatedPanel.decimalFreeBlockSize = config.decimalFreeBlockSize;
      updatedPanel.decimalFreeRows = config.decimalFreeRows;
    } else if (disc === 'hex') {
      updatedPanel.hexLength = config.hexLength;
      updatedPanel.hexFreeBlockSize = config.hexFreeBlockSize;
      updatedPanel.hexFreeRows = config.hexFreeRows;
    } else if (disc === 'cards') {
      updatedPanel.cardCount = config.cardCount;
      updatedPanel.cardGrouping = config.cardGrouping;
    } else if (disc === 'binaries') {
      updatedPanel.binaryLength = config.binaryLength;
      updatedPanel.binaryFreeBlockSize = config.binaryFreeBlockSize;
      updatedPanel.binaryFreeRows = config.binaryFreeRows;
    }
    panels[idx] = updatedPanel;

    config[getActivePanelIdKey(disc)] = panelId;
    runtime.panelOverwriteMode = false;
    await persistPanels();
    await persistConfig();
    showPanelsNote('');
    updateEditorPanelHeaderUI();
    renderPanelsPopover();
  }

  async function commitPanelRename(panelId, rawNewName) {
    const trimmed = rawNewName.trim();
    runtime.renamingPanelId = null;
    runtime.isNewPanelRename = false;

    if (trimmed) {
      const item = panels.find((p) => p.id === panelId && p.discipline === config.discipline);
      if (item) {
        item.name = trimmed.slice(0, 40);
        await persistPanels();
      }
    }

    updateEditorPanelHeaderUI();
    renderPanelsPopover();
  }

  async function deletePanelById(panelId) {
    const disc = config.discipline;
    panels = panels.filter((p) => p.id !== panelId);
    if (getPanelsForDiscipline(disc).length === 0) {
      runtime.panelOverwriteMode = false;
    }
    syncActivePanelMatch(disc);
    await persistPanels();
    await persistConfig();
    updateEditorPanelHeaderUI();
    renderPanelsPopover();
  }

  function openPanelContextMenu(e, item, anchorPos = null) {
    e.preventDefault();
    e.stopPropagation();

    const posX = anchorPos ? anchorPos.x : e.clientX;
    const posY = anchorPos ? anchorPos.y : e.clientY;

    showEditorContextMenu(posX, posY, [
      {
        label: 'Renombrar',
        action: () => {
          runtime.panelOverwriteMode = false;
          runtime.renamingPanelId = item.id;
          renderPanelsPopover();
        }
      },
      {
        label: 'Sobrescribir con actual',
        action: () => {
          overwriteExistingPanel(item.id);
        }
      },
      { separator: true },
      {
        label: 'Exportar .json',
        action: () => {
          exportSinglePanelFile(item);
        }
      },
      {
        label: 'Eliminar',
        action: () => {
          deletePanelById(item.id);
        }
      }
    ]);
  }

  function clearEditorSlotSelection() {
    if (runtime.selectedSlots.size > 0) {
      runtime.selectedSlots.clear();
      updateSelectionVisuals();
    }
  }

  function updateEditorPanelHeaderUI() {
    const disc = config.discipline;
    const list = getPanelsForDiscipline(disc);
    const activeId = syncActivePanelMatch(disc);
    const activePanel = activeId ? list.find((p) => p.id === activeId) : null;

    if (els.btnTogglePanelsPopover) {
      els.btnTogglePanelsPopover.classList.toggle('has-saved-match', Boolean(activePanel));
    }
    if (els.editorActivePanelLabel) {
      els.editorActivePanelLabel.textContent = activePanel ? activePanel.name : 'Sin guardar';
    }
    if (els.editorPanelsCount) {
      els.editorPanelsCount.textContent = `(${list.length})`;
    }
    if (els.btnSavePanelAs) {
      const nextAuto = getNextAutoName('Panel', list);
      els.btnSavePanelAs.title = `Guardar copia rápida como «${nextAuto}»`;
    }
  }

  function renderPanelsPopover() {
    if (!els.panelsPopover) return;
    const disc = config.discipline;
    const discLabel = DISCIPLINE_LABELS[disc] || disc;
    const list = getPanelsForDiscipline(disc);
    const activePanelId = syncActivePanelMatch(disc);

    const rawQuery = els.inputNewPanelName.value;
    const normQuery = normalizeSearchText(rawQuery);
    const tokens = normQuery ? normQuery.split(/\s+/).filter(Boolean) : [];
    const filteredList =
      tokens.length === 0
        ? list
        : list.filter((item) => {
            const normName = normalizeSearchText(item.name);
            return tokens.every((tk) => normName.includes(tk));
          });

    els.panelsPopTitle.textContent = `Paneles · ${discLabel}`;
    els.panelsPopSubtitle.textContent =
      tokens.length > 0 ? `(${filteredList.length} / ${list.length})` : `(${list.length})`;

    const isOverwrite = runtime.panelOverwriteMode && list.length > 0;
    els.panelsOverwriteBanner.classList.toggle('hidden', !isOverwrite);
    if (isOverwrite && els.panelsOverwriteText) {
      const nextAuto = getNextAutoName('Panel', list);
      els.panelsOverwriteText.textContent = isMobileViewport()
        ? `Sobrescribir o crear «${nextAuto}»`
        : `Pulsa un panel para sobrescribir o Guardar de nuevo para crear «${nextAuto}»`;
    }
    els.panelsList.classList.toggle('overwrite-mode', isOverwrite);
    if (els.btnSavePanelPop) {
      els.btnSavePanelPop.textContent = 'Guardar';
      els.btnSavePanelPop.classList.toggle('overwrite-active', isOverwrite);
    }

    els.panelsPopover.classList.toggle('is-empty', list.length === 0);
    els.panelsList.innerHTML = '';

    if (list.length === 0) {
      els.panelsList.innerHTML =
        '<div class="presets-empty-msg">No hay paneles guardados todavía para esta disciplina.</div>';
      return;
    }

    if (filteredList.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'presets-empty-msg';
      emptyEl.textContent = `Sin coincidencias para "${rawQuery.trim()}". Pulsa Guardar para crearlo.`;
      els.panelsList.appendChild(emptyEl);
      return;
    }

    filteredList.forEach((item) => {
      const isActive = item.id === activePanelId;
      const isRenaming = runtime.renamingPanelId === item.id;

      const row = document.createElement('div');
      row.className = `preset-list-item${isActive ? ' active' : ''}`;

      if (isRenaming) {
        const isNewRename = Boolean(runtime.isNewPanelRename);
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'text-input preset-rename-input';
        input.value = isNewRename ? '' : item.name;
        if (isNewRename) {
          input.placeholder = item.name;
        }
        input.maxLength = 40;

        let finished = false;
        const finishRename = (save) => {
          if (finished) return;
          finished = true;
          if (save) {
            commitPanelRename(item.id, input.value);
          } else {
            runtime.renamingPanelId = null;
            runtime.isNewPanelRename = false;
            renderPanelsPopover();
          }
        };

        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            finishRename(true);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            finishRename(false);
          }
        });
        input.addEventListener('blur', () => finishRename(true));

        row.appendChild(input);
        els.panelsList.appendChild(row);
        requestAnimationFrame(() => {
          row.scrollIntoView({ block: 'nearest' });
          input.focus();
          if (!isNewRename) input.select();
        });
        return;
      }

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'preset-load-btn';
      loadBtn.title = isOverwrite
        ? `Sobrescribir "${item.name}" con el panel actual`
        : `${item.name} · Clic derecho para editar`;
      loadBtn.innerHTML =
        '<span class="preset-active-dot"></span><span class="preset-item-name"></span>';
      loadBtn.querySelector('.preset-item-name').textContent = item.name;

      loadBtn.addEventListener('click', () => {
        if (runtime.panelOverwriteMode) {
          overwriteExistingPanel(item.id);
        } else {
          loadSavedPanel(item, true);
        }
      });

      loadBtn.addEventListener('contextmenu', (e) => openPanelContextMenu(e, item));

      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'preset-more-btn';
      moreBtn.title = 'Opciones del panel';
      moreBtn.setAttribute('aria-label', `Opciones para ${item.name}`);
      moreBtn.textContent = '⋮';
      moreBtn.addEventListener('click', (e) => {
        const rect = moreBtn.getBoundingClientRect();
        openPanelContextMenu(e, item, { x: rect.right, y: rect.bottom + 4 });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'preset-del-btn';
      delBtn.title = 'Eliminar panel';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePanelById(item.id);
      });

      row.append(loadBtn, moreBtn, delBtn);
      els.panelsList.appendChild(row);
    });
  }

  async function saveCurrentPanelWithName(rawName) {
    const disc = config.discipline;
    const count = getSlotCountForCurrentConfig();
    const currentSlots = getEditorTargetSlots().slice(0, count);
    const list = getPanelsForDiscipline(disc);

    const existing = list.find((p) => p.name.toLowerCase() === rawName.toLowerCase());
    let savedId;
    if (existing) {
      savedId = existing.id;
      existing.slots = cloneSlots(currentSlots);

    if (disc === 'decimals') {
        existing.decimalLength = config.decimalLength;
        existing.decimalFreeBlockSize = config.decimalFreeBlockSize;
        existing.decimalFreeRows = config.decimalFreeRows;
      } else if (disc === 'hex') {
        existing.hexLength = config.hexLength;
        existing.hexFreeBlockSize = config.hexFreeBlockSize;
        existing.hexFreeRows = config.hexFreeRows;
      } else if (disc === 'cards') {
        existing.cardCount = config.cardCount;
        existing.cardGrouping = config.cardGrouping;
      } else if (disc === 'binaries') {
        existing.binaryLength = config.binaryLength;
        existing.binaryFreeBlockSize = config.binaryFreeBlockSize;
        existing.binaryFreeRows = config.binaryFreeRows;
      }
    } else {
      if (panels.length >= 100) {
        showPanelsNote('Límite de 100 paneles alcanzado.');
        return null;
      }
      savedId = `panel_${Date.now()}`;
      const newPanel = {
        id: savedId,
        name: rawName.slice(0, 40),
        discipline: disc,
        slots: cloneSlots(currentSlots)
      };

    if (disc === 'decimals') {
        newPanel.decimalLength = config.decimalLength;
        newPanel.decimalFreeBlockSize = config.decimalFreeBlockSize;
        newPanel.decimalFreeRows = config.decimalFreeRows;
      } else if (disc === 'hex') {
        newPanel.hexLength = config.hexLength;
        newPanel.hexFreeBlockSize = config.hexFreeBlockSize;
        newPanel.hexFreeRows = config.hexFreeRows;
      } else if (disc === 'cards') {
        newPanel.cardCount = config.cardCount;
        newPanel.cardGrouping = config.cardGrouping;
      } else if (disc === 'binaries') {
        newPanel.binaryLength = config.binaryLength;
        newPanel.binaryFreeBlockSize = config.binaryFreeBlockSize;
        newPanel.binaryFreeRows = config.binaryFreeRows;
      }
      panels.push(newPanel);
    }

    config[getActivePanelIdKey(disc)] = savedId;
    if (!config.freeDraftSlotsByDiscipline) {
      config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
    }
    config.freeDraftSlotsByDiscipline[disc] = cloneSlots(currentSlots);
    runtime.editorDirty = true;
    runtime.editorEnteredFromStandard = false;
    runtime.panelOverwriteMode = false;
    els.inputNewPanelName.value = '';
    showWarning('');
    showPanelsNote('');
    await persistPanels();
    await persistConfig();
    updateEditorPanelHeaderUI();
    if (!els.panelsPopover.classList.contains('hidden')) {
      renderPanelsPopover();
    }
    return savedId;
  }

  async function handleSavePanelClick() {
    const disc = config.discipline;
    const list = getPanelsForDiscipline(disc);
    const rawName = els.inputNewPanelName.value.trim();

    if (!rawName) {
      // Sin paneles guardados -> guardar directamente como "Panel 1"
      if (list.length === 0) {
        await saveCurrentPanelWithName(getNextAutoName('Panel', list));
        return;
      }
      // Segundo clic en Guardar estando en modo sobrescribir -> crear "Panel X"
      if (runtime.panelOverwriteMode) {
        await saveCurrentPanelWithName(getNextAutoName('Panel', list));
        return;
      }
      // Primer clic con paneles existentes -> activar modo sobrescribir
      runtime.renamingPanelId = null;
      runtime.panelOverwriteMode = true;
      showPanelsNote('');
      updateEditorPanelHeaderUI();
      renderPanelsPopover();
      return;
    }

    await saveCurrentPanelWithName(rawName);
  }

  function openEditor() {
    closeMobileDrawers();
    abortTrainingToIdle();
    clearTimers();
    exitEditorReorderMode();
    hideEditorContextMenu();
    closePanelsPopover();
    blurEditorObstacleFocus();
    runtime.phase = 'EDITOR';
    runtime.zenPinned = false;
    runtime.selectedSlots.clear();
    runtime.editorReorderState = null;
    clearEditorHistory();
    setView('EDITOR');
    updateEditorToggleButtons();
    updateAllGroupsSettingsButtons();
    updateZenState();
    renderEditor();
    updateEditorReorderVisuals();
    applyEditorZoom(1);
  }

  function toggleEditor() {
    if (runtime.phase === 'EDITOR') {
      goToIdle();
    } else {
      openEditor();
    }
  }

  function updateSelectionVisuals() {
    const nodes = els.layoutCanvas.querySelectorAll('.draggable-slot');
    nodes.forEach((node) => {
      const idx = Number(node.dataset.slotIdx);
      node.classList.toggle('selected', runtime.selectedSlots.has(idx));
    });

    const selCount = runtime.selectedSlots.size;
    const btnClearSel = document.getElementById('btn-clear-selection');
    if (btnClearSel) {
      btnClearSel.disabled = selCount === 0;
      const prefix = isMobileViewport() ? 'Deselec.' : 'Deseleccionar';
      btnClearSel.textContent = selCount > 0 ? `${prefix} (${selCount})` : prefix;
    }

    const dpadBtns = [els.btnDpadLeft, els.btnDpadUp, els.btnDpadDown, els.btnDpadRight];
    dpadBtns.forEach((btn) => {
      if (btn) btn.disabled = selCount === 0;
    });
    if (els.editorDpadHint) {
      els.editorDpadHint.textContent =
        selCount === 0
          ? 'Toca para mover'
          : selCount === 1
            ? 'Mover ficha'
            : `Mover ${selCount} fichas`;
    }
  }

  function getEditorAspectRatio() {
    const canvas = els.layoutCanvas;
    if (canvas && canvas.clientWidth > 0 && canvas.clientHeight > 0) {
      return canvas.clientWidth / canvas.clientHeight;
    }
    return isMobileViewport() ? 9 / 16 : CANVAS_ASPECT_RATIO;
  }

  function getEditorGridSteps() {
    const stepX = 1;
    const stepY = stepX * getEditorAspectRatio();
    return { stepX, stepY };
  }

  function getSlotHalfSizePct(nodeEl) {
    if (!nodeEl || !els.layoutCanvas) return { halfW: 0, halfH: 0 };
    const cRect = els.layoutCanvas.getBoundingClientRect();
    const sRect = nodeEl.getBoundingClientRect();
    if (!cRect.width || !cRect.height) return { halfW: 0, halfH: 0 };
    return {
      halfW: ((sRect.width / cRect.width) * 100) / 2,
      halfH: ((sRect.height / cRect.height) * 100) / 2
    };
  }

  function snapSlotBoxToGrid(rawCenterX, rawCenterY, halfW = 0, halfH = 0) {
    const { stepX, stepY } = getEditorGridSteps();
    const minK = Math.ceil(-50 / stepX);
    const maxK = Math.max(minK, Math.floor((50 - 2 * halfW) / stepX));
    const k = Math.max(minK, Math.min(maxK, Math.round((rawCenterX - halfW - 50) / stepX)));

    const minM = Math.ceil(-50 / stepY);
    const maxM = Math.max(minM, Math.floor((50 - 2 * halfH) / stepY));
    const m = Math.max(minM, Math.min(maxM, Math.round((rawCenterY - halfH - 50) / stepY)));

    return {
      x: 50 + k * stepX + halfW,
      y: 50 + m * stepY + halfH
    };
  }

  function updateEditorGridVisuals() {
    const svg = els.editorGridSvg;
    if (!svg) return;
    if (!config.snapToGrid) {
      svg.classList.remove('grid-fine-1');
      svg.innerHTML = '';
      return;
    }
    const { stepX, stepY } = getEditorGridSteps();
    svg.classList.toggle('grid-fine-1', stepX <= 1);

    let linesHtml = '';
    const maxKX = Math.ceil(50 / stepX);
    for (let k = -maxKX; k <= maxKX; k++) {
      const x = Math.round((50 + k * stepX) * 10000) / 10000;
      if (x <= 0 || x >= 100) continue;
      const cls = k % 5 === 0 ? 'editor-grid-line major' : 'editor-grid-line';
      linesHtml += `<line x1="${x}" y1="0" x2="${x}" y2="100" class="${cls}" vector-effect="non-scaling-stroke" />`;
    }

    const maxKY = Math.ceil(50 / stepY);
    for (let m = -maxKY; m <= maxKY; m++) {
      const y = Math.round((50 + m * stepY) * 10000) / 10000;
      if (y <= 0 || y >= 100) continue;
      const cls = m % 5 === 0 ? 'editor-grid-line major' : 'editor-grid-line';
      linesHtml += `<line x1="0" y1="${y}" x2="100" y2="${y}" class="${cls}" vector-effect="non-scaling-stroke" />`;
    }
    svg.innerHTML = linesHtml;
  }

  function updateSnapToggleButtonUI() {
    if (els.btnSnapGrid) {
      els.btnSnapGrid.classList.add('active');
      els.btnSnapGrid.setAttribute('aria-pressed', 'true');
    }
    if (els.selectGridStep) {
      els.selectGridStep.disabled = false;
    }
  }

  function buildGridAlignedMatrixSlots(count, existingSlots = null) {
    if (count <= 0) return [];
    const preserveSize = (slot, idx) => {
      const old = existingSlots && existingSlots[idx];
      if (old && Number.isInteger(old.size)) {
        return { ...slot, size: old.size };
      }
      return slot;
    };

    const isStacked = getCurrentDisciplineRows(config.discipline) > 1;
    const binRowsPerStack = isStacked ? getCurrentDisciplineRows(config.discipline) : 1;

    if (!config.snapToGrid || !els.layoutCanvas) {
      return buildStandardSlots(
        config.discipline,
        count,
        undefined,
        undefined,
        getEditorStandardRefDims(count)
      ).map(preserveSize);
    }

    const { stepX, stepY } = getEditorGridSteps();
    const nodes = els.layoutCanvas.querySelectorAll('.draggable-slot');
    if (nodes.length < count) {
      return buildStandardSlots(
        config.discipline,
        count,
        undefined,
        undefined,
        getEditorStandardRefDims(count)
      ).map(preserveSize);
    }

    const colsArr = [];
    const rowsArr = [];
    for (let i = 0; i < count; i++) {
      const n = nodes[i];
      colsArr.push(Math.max(1, Number(n.dataset.gridCols) || 3));
      rowsArr.push(Math.max(1, Number(n.dataset.gridRows) || 3));
    }

    const gapCols = stepX <= 1 ? 2 : 1;
    let gapRows = stepX <= 1 ? 2 : 1;
    const maxCanvasCols = Math.max(8, Math.floor(88 / stepX));
    const maxCanvasRows = Math.max(6, Math.floor(86 / stepY));

    const hasMixedWidths = colsArr.slice(0, -1).some((c) => c !== colsArr[0]);
    if (isStacked && !hasMixedWidths) {
      return buildStandardSlots(
        config.discipline,
        count,
        getCurrentDisciplineCols(),
        getStandardLayoutForRows(binRowsPerStack),
        getEditorStandardRefDims(count)
      ).map(preserveSize);
    }

    if (!hasMixedWidths) {
      const boxCols = colsArr[0];
      const boxRows = Math.max(...rowsArr);
      const maxCols = Math.max(1, Math.floor((maxCanvasCols + gapCols) / (boxCols + gapCols)));
      const matrixCols = Math.min(count, maxCols);
      const numRows = Math.ceil(count / matrixCols);
      if (numRows * boxRows + (numRows - 1) * gapRows > maxCanvasRows) {
        gapRows = 0;
      }

      const totalGridCols = matrixCols * boxCols + (matrixCols - 1) * gapCols;
      const totalGridRows = numRows * boxRows + (numRows - 1) * gapRows;
      const startColK = -Math.floor(totalGridCols / 2);
      const minTopM = Math.ceil((5 - 50) / stepY);
      const maxTopM = Math.floor((96 - 50) / stepY) - boxRows;
      const fitsVertically = totalGridRows <= maxCanvasRows && -Math.floor(totalGridRows / 2) + totalGridRows - boxRows <= maxTopM;
      const startRowM = Math.max(minTopM, -Math.floor(totalGridRows / 2));

      const out = [];
      for (let i = 0; i < count; i++) {
        const r = Math.floor(i / matrixCols);
        const c = i % matrixCols;
        const leftK = startColK + c * (boxCols + gapCols);
        let topM = startRowM + r * (boxRows + gapRows);
        if (!fitsVertically && numRows > 1) {
          const spanM = Math.max(0, maxTopM - minTopM);
          topM = minTopM + Math.round((r / (numRows - 1)) * spanM);
        }
        const x = roundCoord(50 + (leftK + colsArr[i] / 2) * stepX);
        const y = roundCoord(50 + (topM + rowsArr[i] / 2) * stepY);
        out.push(preserveSize({ x, y }, i));
      }
      return out;
    }

    // Tamaños mixtos (tras unir/separar celdas): empaquetado uniforme por filas en la cuadrícula
    const rowsPlan = [];
    let curRow = [];
    let curCols = 0;
    for (let i = 0; i < count; i++) {
      const wCols = colsArr[i];
      const addCols = curRow.length === 0 ? wCols : gapCols + wCols;
      if (curRow.length > 0 && curCols + addCols > maxCanvasCols) {
        rowsPlan.push({ items: curRow, totalCols: curCols });
        curRow = [{ idx: i, cols: wCols, rows: rowsArr[i] }];
        curCols = wCols;
      } else {
        curRow.push({ idx: i, cols: wCols, rows: rowsArr[i] });
        curCols += addCols;
      }
    }
    if (curRow.length > 0) rowsPlan.push({ items: curRow, totalCols: curCols });

    const rowHeights = rowsPlan.map((rp) => Math.max(...rp.items.map((it) => it.rows)));
    const sumHeights = rowHeights.reduce((a, b) => a + b, 0);
    if (sumHeights + (rowsPlan.length - 1) * gapRows > maxCanvasRows) {
      gapRows = 0;
    }
    const totalGridRows = sumHeights + (rowsPlan.length - 1) * gapRows;
    const minTopM = Math.ceil((5 - 50) / stepY);
    let curTopM = Math.max(minTopM, -Math.floor(totalGridRows / 2));

    const out = new Array(count);
    rowsPlan.forEach((rp, rIdx) => {
      let curLeftK = -Math.floor(rp.totalCols / 2);
      rp.items.forEach((it) => {
        const x = roundCoord(50 + (curLeftK + it.cols / 2) * stepX);
        const y = roundCoord(50 + (curTopM + it.rows / 2) * stepY);
        out[it.idx] = preserveSize({ x, y }, it.idx);
        curLeftK += it.cols + gapCols;
      });
      curTopM += rowHeights[rIdx] + gapRows;
    });
    return out;
  }

  function alignStandardMatrixToMeasuredGrid() {
    if (!els.layoutCanvas || runtime.phase !== 'EDITOR') return;
    const nodes = els.layoutCanvas.querySelectorAll('.draggable-slot');
    if (nodes.length === 0) return;
    const targetSlots = getEditorTargetSlots();
    const count = Math.min(getSlotCountForCurrentConfig(), nodes.length, targetSlots.length);
    if (count === 0) return;

    const { stepX, stepY } = getEditorGridSteps();
    const firstNode = nodes[0];
    const cols0 = Math.max(1, Number(firstNode.dataset.gridCols) || 1);
    const rows0 = Math.max(1, Number(firstNode.dataset.gridRows) || 1);
    const snapped0 = snapSlotBoxToGrid(
      targetSlots[0].x,
      targetSlots[0].y,
      (cols0 * stepX) / 2,
      (rows0 * stepY) / 2
    );
    const rawDx = snapped0.x - targetSlots[0].x;
    const rawDy = snapped0.y - targetSlots[0].y;
    const dx = Math.abs(rawDx) >= stepX * 0.2 ? rawDx : 0;
    const dy = Math.abs(rawDy) >= stepY * 0.2 ? rawDy : 0;
    if (dx === 0 && dy === 0) return;

    const next = cloneSlots(targetSlots);
    for (let i = 0; i < count; i++) {
      next[i].x = roundCoord(Math.max(3, Math.min(97, next[i].x + dx)));
      next[i].y = roundCoord(Math.max(5, Math.min(95, next[i].y + dy)));
    }

    setEditorTargetSlots(next, { markDirty: false });
    renderEditorCanvas();
  }

  function renderEditor() {
    updateEditorPanelHeaderUI();
    if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden') && !runtime.renamingPanelId) {
      renderPanelsPopover();
    }

    updateSnapToggleButtonUI();
    if (els.selectGridStep) {
      els.selectGridStep.value = String(config.gridSnapStep);
    }
    updateEditorGridVisuals();

    els.editorAutoActions.innerHTML = '';

    const btnSelectAll = document.createElement('button');
    btnSelectAll.type = 'button';
    btnSelectAll.className = 'auto-btn';
    btnSelectAll.textContent = 'Selec. todo';
    btnSelectAll.addEventListener('click', () => {
      const count = getSlotCountForCurrentConfig();
      runtime.selectedSlots = new Set(Array.from({ length: count }, (_, i) => i));
      updateSelectionVisuals();
    });

    const btnClearSel = document.createElement('button');
    btnClearSel.type = 'button';
    btnClearSel.id = 'btn-clear-selection';
    btnClearSel.className = 'auto-btn';
    btnClearSel.textContent = 'Deseleccionar';
    btnClearSel.addEventListener('click', () => {
      runtime.selectedSlots.clear();
      updateSelectionVisuals();
    });

    const btnResetRow = document.createElement('button');
    btnResetRow.type = 'button';
    btnResetRow.className = 'auto-btn';
    btnResetRow.textContent = 'Restablecer';
    btnResetRow.title = 'Coloca todos los bloques en matriz ordenada';
    btnResetRow.addEventListener('click', () => {
      exitEditorReorderMode();
      const snapBefore = captureEditorSnapshot();
      pushEditorUndoSnapshot(snapBefore);
      const disc = config.discipline;
      const defBlock = getCurrentDisciplineCols(disc);
      const totalLen =
        disc === 'decimals'
          ? config.decimalLength
          : disc === 'hex'
            ? config.hexLength
            : disc === 'cards'
              ? config.cardCount
              : config.binaryLength;
      const rows = getCurrentDisciplineRows(disc);
      const stdCount = Math.ceil(totalLen / (defBlock * rows));
      const resetSlots = buildStandardSlots(
        disc,
        stdCount,
        defBlock,
        getStandardLayoutForRows(rows),
        getEditorStandardRefDims(stdCount)
      );
      runtime.editorEnteredFromStandard = true;
      runtime.editorDirty = false;
      setEditorTargetSlots(resetSlots, { markDirty: false });
      runtime.selectedSlots.clear();
      renderEditorCanvas();
      alignStandardMatrixToMeasuredGrid();
    });

    els.editorAutoActions.append(btnSelectAll, btnClearSel, btnResetRow);

    renderEditorCanvas();
    if (runtime.editorEnteredFromStandard && !runtime.editorDirty) {
      alignStandardMatrixToMeasuredGrid();
    }
  }

  function getSampleTextForSlot(idx, slotSizes = null, visibleSlots = null) {
    const disc = config.discipline;
    const baseCols = getCurrentDisciplineCols(disc);
    const slotObj = Array.isArray(visibleSlots) ? visibleSlots[idx] : null;
    const shape = getBinarySlotShape(slotObj, baseCols, getCurrentDisciplineRows(disc));
    const len = Array.isArray(slotSizes) ? slotSizes[idx] || shape.size : shape.size;
    const rowCols = Math.max(1, shape.cols);
    const numRows = Math.max(1, Math.ceil(len / rowCols));
    let out = '';

    if (disc === 'cards') {
      let offset = 0;
      if (Array.isArray(slotSizes)) {
        for (let i = 0; i < idx; i++) offset += slotSizes[i] || 0;
      } else {
        offset = idx * len;
      }
      const ordered52 = getOrderedCards52();
      const cardsSample = [];
      for (let i = 0; i < len; i++) {
        cardsSample.push(ordered52[(offset + i) % ordered52.length]);
      }
      return cardsSample.join(' ');
    }

    if (disc === 'decimals') {
      let offset = 0;
      if (Array.isArray(slotSizes)) {
        for (let i = 0; i < idx; i++) offset += slotSizes[i] || 0;
      } else {
        offset = idx * len;
      }
      for (let i = 0; i < len; i++) {
        out += (offset + i) % 10;
      }
      return out;
    }

    if (disc === 'hex') {
      let offset = 0;
      if (Array.isArray(slotSizes)) {
        for (let i = 0; i < idx; i++) offset += slotSizes[i] || 0;
      } else {
        offset = idx * len;
      }
      for (let i = 0; i < len; i++) {
        out += HEX_DIGITS[(offset + i) % 16];
      }
      return out;
    }

    const mod = 1 << Math.min(rowCols, 12);
    for (let r = 0; r < numRows; r++) {
      const val = ((idx * Math.max(1, shape.rows) + r) % mod).toString(2).padStart(rowCols, '0');
      out += val.slice(-rowCols);
    }
    return out.slice(0, len);
  }

  function getCanvasFontScale() {
    const canvasWidth = els.layoutCanvas.clientWidth || 720;
    const canvasHeight = els.layoutCanvas.clientHeight || Math.round(canvasWidth / CANVAS_ASPECT_RATIO);
    const { refW, refH } = getStageReferenceDimensions();
    return Math.min(canvasWidth / refW, canvasHeight / refH);
  }

  function updateEditorSlotFontSizes() {
    const previewFontSize = getEditorPreviewFontSize();
    els.layoutCanvas.querySelectorAll('.draggable-slot').forEach((node) => {
      node.style.fontSize = `${previewFontSize}px`;
    });
    fitSlotBoxesToGrid();
  }

  // Ajusta cada caja a un número ENTERO de celdas de la cuadrícula (ancho y alto),
  // de modo que sus cuatro bordes coincidan con las líneas del retículo.
  function fitSlotBoxesToGrid() {
    const canvas = els.layoutCanvas;
    if (!canvas) return;
    const nodes = canvas.querySelectorAll('.draggable-slot');
    nodes.forEach((node) => {
      node.style.width = '';
      node.style.height = '';
      node.classList.remove('grid-fit');
    });
    if (!config.snapToGrid) {
      updateEditorOverlapIndicators();
      return;
    }

    const cRect = canvas.getBoundingClientRect();
    if (!cRect.width || !cRect.height) {
      updateEditorOverlapIndicators();
      return;
    }
    const { stepX, stepY } = getEditorGridSteps();
    const cellW = (cRect.width * stepX) / 100;
    const cellH = (cRect.height * stepY) / 100;
    if (cellW < 1 || cellH < 1) {
      updateEditorOverlapIndicators();
      return;
    }

    Array.from(nodes).forEach((node) => {
      const r = node.getBoundingClientRect();
      node.dataset.gridCols = String(Math.max(1, Math.round(r.width / cellW)));
      node.dataset.gridRows = String(Math.max(1, Math.round(r.height / cellH)));
    });
    updateEditorOverlapIndicators();
  }

  function updateEditorOverlapIndicators() {
    const nodes = Array.from(els.layoutCanvas?.querySelectorAll('.draggable-slot') || []);
    const boxes = nodes
      .map((node) => {
        const rect = node.getBoundingClientRect();
        return {
          node,
          idx: Number(node.dataset.slotIdx),
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom
        };
      })
      .filter((box) => box.right > box.left && box.bottom > box.top)
      .sort((a, b) => a.left - b.left);
    const conflicts = new Map();

    for (let i = 0; i < boxes.length; i++) {
      const current = boxes[i];
      for (let j = i + 1; j < boxes.length && boxes[j].left < current.right; j++) {
        const other = boxes[j];
        if (Math.min(current.bottom, other.bottom) - Math.max(current.top, other.top) <= 1) continue;
        if (Math.min(current.right, other.right) - Math.max(current.left, other.left) <= 1) continue;
        if (!conflicts.has(current.idx)) conflicts.set(current.idx, []);
        if (!conflicts.has(other.idx)) conflicts.set(other.idx, []);
        conflicts.get(current.idx).push(other.idx + 1);
        conflicts.get(other.idx).push(current.idx + 1);
      }
    }

    nodes.forEach((node) => {
      const overlappingWith = conflicts.get(Number(node.dataset.slotIdx)) || [];
      node.classList.toggle('is-overlapping', overlappingWith.length > 0);
      node.title = overlappingWith.length > 0
        ? `Se solapa con ${overlappingWith.slice(0, 5).map((idx) => `#${idx}`).join(', ')}${overlappingWith.length > 5 ? ` y ${overlappingWith.length - 5} más` : ''}`
        : '';
    });
  }

  function updateMobileZoomRailUI() {
    if (!els.mobileZoomTrack) return;
    const pct = Math.max(0, Math.min(100, ((runtime.editorZoom - 1) / 2) * 100));
    if (els.mobileZoomThumb) {
      els.mobileZoomThumb.style.bottom = `calc(8px + (100% - 16px) * ${pct / 100})`;
    }
    if (els.mobileZoomFill) {
      els.mobileZoomFill.style.height = `calc((100% - 16px) * ${pct / 100})`;
    }
    if (els.mobileZoomLabel) {
      els.mobileZoomLabel.textContent = `${Math.round(runtime.editorZoom * 100)}%`;
    }
    els.mobileZoomTrack.setAttribute('aria-valuenow', String(Math.round(runtime.editorZoom * 100)));
  }

  function applyEditorZoom(newZoom, focusEvent = null) {
    const minZoom = isMobileViewport() ? 1 : 0.5;
    const clamped = Math.round(Math.max(minZoom, Math.min(3, newZoom)) * 10) / 10;
    const vp = els.layoutViewport;
    const canvas = els.layoutCanvas;

    let relX = 0.5;
    let relY = 0.5;
    let pointerVpX = vp.clientWidth / 2;
    let pointerVpY = vp.clientHeight / 2;

    if (focusEvent) {
      const canvasRect = canvas.getBoundingClientRect();
      const vpRect = vp.getBoundingClientRect();
      if (canvasRect.width > 0 && canvasRect.height > 0) {
        relX = (focusEvent.clientX - canvasRect.left) / canvasRect.width;
        relY = (focusEvent.clientY - canvasRect.top) / canvasRect.height;
      }
      pointerVpX = focusEvent.clientX - vpRect.left;
      pointerVpY = focusEvent.clientY - vpRect.top;
    }

    runtime.editorZoom = clamped;
    canvas.style.width = `${clamped * 100}%`;
    vp.classList.toggle('is-zoomed', clamped > 1);
    canvas.classList.toggle('zoom-framed', clamped < 1);

    if (clamped > 1) {
      const newW = canvas.offsetWidth;
      const newH = canvas.offsetHeight;
      vp.scrollLeft = Math.max(0, relX * newW - pointerVpX);
      vp.scrollTop = Math.max(0, relY * newH - pointerVpY);
    } else {
      vp.scrollLeft = 0;
      vp.scrollTop = 0;
    }

    els.zoomLevelLabel.textContent = `${Math.round(clamped * 100)}%`;
    els.btnZoomReset.disabled = clamped === 1;
    updateMobileZoomRailUI();
    updateEditorSlotFontSizes();
  }

  function initEditorZoom() {
    els.layoutViewport.addEventListener(
      'wheel',
      (e) => {
        if (runtime.phase !== 'EDITOR') return;
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.1 : -0.1;
        applyEditorZoom(runtime.editorZoom + delta, e);
      },
      { passive: false }
    );

    els.btnZoomIn.addEventListener('click', () => applyEditorZoom(runtime.editorZoom + 0.1));
    els.btnZoomOut.addEventListener('click', () => applyEditorZoom(runtime.editorZoom - 0.1));
    els.btnZoomReset.addEventListener('click', () => applyEditorZoom(1));

    // Rueda vertical de zoom en móvil (abajo = 100%, subir = ampliar hasta 300%)
    if (els.mobileZoomTrack) {
      let scrubbingZoom = false;
      const applyZoomFromPointerY = (clientY) => {
        const rect = els.mobileZoomTrack.getBoundingClientRect();
        const usableH = Math.max(20, rect.height - 16);
        const relFromBottom = (rect.bottom - 8 - clientY) / usableH;
        const ratio = Math.max(0, Math.min(1, relFromBottom));
        applyEditorZoom(1 + ratio * 2);
      };

      els.mobileZoomTrack.addEventListener('pointerdown', (e) => {
        if (runtime.phase !== 'EDITOR' || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        scrubbingZoom = true;
        try {
          els.mobileZoomTrack.setPointerCapture(e.pointerId);
        } catch {}
        applyZoomFromPointerY(e.clientY);
      });

      els.mobileZoomTrack.addEventListener('pointermove', (e) => {
        if (!scrubbingZoom) return;
        e.preventDefault();
        applyZoomFromPointerY(e.clientY);
      });

      const endZoomScrub = () => {
        scrubbingZoom = false;
      };
      els.mobileZoomTrack.addEventListener('pointerup', endZoomScrub);
      els.mobileZoomTrack.addEventListener('pointercancel', endZoomScrub);
    }
  }

  function syncMobileEditorCanvasAspect() {
    if (!els.layoutCanvas) return;
    if (isMobileViewport()) {
      const { refW, refH } = getStageReferenceDimensions();
      if (refW > 0 && refH > 0) {
        const ratioStr = `${Math.round(refW)} / ${Math.round(refH)}`;
        els.layoutCanvas.style.aspectRatio = ratioStr;
        if (els.layoutViewport) els.layoutViewport.style.aspectRatio = ratioStr;
        return;
      }
    }
    els.layoutCanvas.style.aspectRatio = '';
    if (els.layoutViewport) els.layoutViewport.style.aspectRatio = '';
  }

  function renderEditorCanvas() {
    syncMobileEditorCanvasAspect();
    const count = getSlotCountForCurrentConfig();
    const targetSlots = getEditorTargetSlots();
    const visibleSlots = targetSlots.slice(0, count);
    const previewFontSize = getEditorPreviewFontSize();

    Array.from(runtime.selectedSlots).forEach((idx) => {
      if (idx >= count) runtime.selectedSlots.delete(idx);
    });

    els.layoutCanvas.innerHTML = '';
    if (els.editorGridSvg) {
      els.layoutCanvas.appendChild(els.editorGridSvg);
    }

    const slotSizes = getActiveFreeSlotSizes(visibleSlots);
    const baseGroupSize = getCurrentCharsPerItem();
    const baseRows = getCurrentDisciplineRows(config.discipline);
    const totalLenForDisc =
      config.discipline === 'decimals'
        ? config.decimalLength
        : config.discipline === 'hex'
          ? config.hexLength
          : config.binaryLength;
    const legacyFlat = isLegacyFlatBinarySlots(visibleSlots, totalLenForDisc, baseGroupSize, baseRows);
    const effBinRows = legacyFlat ? 1 : baseRows;

    visibleSlots.forEach((slot, idx) => {
      const sampleText = getSampleTextForSlot(idx, slotSizes, visibleSlots);
      const formatted = formatSlotContentHTML(
        sampleText,
        slot,
        config.discipline,
        baseGroupSize,
        effBinRows
      );
      const item = document.createElement('div');
      item.className = `draggable-slot${formatted.isMatrix ? ' is-matrix' : ''}${slot.ignoreFilter ? ' is-random-free' : ''}`;
      item.dataset.slotIdx = String(idx);
      item.style.left = `${slot.x}%`;
      item.style.top = `${slot.y}%`;
      item.style.fontSize = `${previewFontSize}px`;
      const alignMissing = formatted.isMatrix
        ? 0
        : getDecimalSlotAlignMissingChars(sampleText.length, slot, baseGroupSize);
      if (alignMissing > 0) {
        item.style.setProperty('--slot-align-missing', String(alignMissing));
      }
      const badgeLabel = slot.ignoreFilter ? `#${idx + 1} · ~` : `#${idx + 1}`;
      item.innerHTML = `<span class="slot-index">${badgeLabel}</span>${formatted.isMatrix ? formatted.html : `<span>${formatted.html}</span>`}`;

      attachDragHandlers(item, idx);
      item.addEventListener('contextmenu', (e) => openSlotContextMenu(e, idx));
      els.layoutCanvas.appendChild(item);
    });

    fitSlotBoxesToGrid();
    updateSelectionVisuals();
    updateEditorReorderVisuals();
  }

  function attachDragHandlers(el, slotIdx) {
    let dragging = false;
    let moved = false;
    let wasAlreadySelected = false;
    let longPressTriggered = false;
    let longPressTimer = null;
    let startClientX = 0;
    let startClientY = 0;
    let startCursorX = 0;
    let startCursorY = 0;
    let activeIndices = [];
    let startPositions = new Map();
    let snapBeforeDrag = null;
    let groupBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    let selBoxBase = { cx: 0, left: 0, right: 0, cy: 0, top: 0, bottom: 0 };
    let refBoxes = [];
    let anchorHalf = { halfW: 0, halfH: 0 };
    let nodeMap = new Map();

    const clearLongPress = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    };

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      blurEditorObstacleFocus();
      hideEditorContextMenu();
      if (runtime.editorReorderState) {
        if (slotIdx <= runtime.editorReorderState.maxTargetIdx) {
          applyEditorReorder(slotIdx);
        }
        return;
      }
      clearLongPress();
      longPressTriggered = false;

      const isTouchSelectMode = isMobileViewport() && runtime.editorTouchMode === 'select';
      const isToggleKey = e.ctrlKey || e.shiftKey || e.metaKey;
      wasAlreadySelected = runtime.selectedSlots.has(slotIdx);

      if (e.pointerType === 'touch') {
        startClientX = e.clientX;
        startClientY = e.clientY;
        longPressTimer = setTimeout(() => {
          longPressTimer = null;
          longPressTriggered = true;
          dragging = false;
          if (!runtime.selectedSlots.has(slotIdx)) {
            runtime.selectedSlots.add(slotIdx);
            updateSelectionVisuals();
          }
          openSlotContextMenu(
            {
              preventDefault() {},
              stopPropagation() {},
              clientX: startClientX,
              clientY: startClientY
            },
            slotIdx
          );
        }, 480);
      }

      if (isTouchSelectMode) {
        dragging = false;
        return;
      }

      if (isToggleKey) {
        if (wasAlreadySelected) {
          runtime.selectedSlots.delete(slotIdx);
          updateSelectionVisuals();
          return;
        }
        runtime.selectedSlots.add(slotIdx);
        updateSelectionVisuals();
      } else if (!wasAlreadySelected) {
        runtime.selectedSlots.clear();
        runtime.selectedSlots.add(slotIdx);
        updateSelectionVisuals();
      }

      const targetSlots = getEditorTargetSlots();
      dragging = true;
      moved = false;
      snapBeforeDrag = captureEditorSnapshot();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}

      const rect = els.layoutCanvas.getBoundingClientRect();
      startCursorX = ((e.clientX - rect.left) / rect.width) * 100;
      startCursorY = ((e.clientY - rect.top) / rect.height) * 100;

      activeIndices = Array.from(runtime.selectedSlots);
      startPositions = new Map();
      nodeMap = new Map();

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      let bMinX = Infinity;
      let bMaxX = -Infinity;
      let bMinY = Infinity;
      let bMaxY = -Infinity;

      els.layoutCanvas.querySelectorAll('.draggable-slot').forEach((node) => {
        nodeMap.set(Number(node.dataset.slotIdx), node);
      });

      activeIndices.forEach((idx) => {
        const pos = { ...targetSlots[idx] };
        startPositions.set(idx, pos);
        if (pos.x < minX) minX = pos.x;
        if (pos.x > maxX) maxX = pos.x;
        if (pos.y < minY) minY = pos.y;
        if (pos.y > maxY) maxY = pos.y;
        const h = getSlotHalfSizePct(nodeMap.get(idx));
        bMinX = Math.min(bMinX, pos.x - h.halfW);
        bMaxX = Math.max(bMaxX, pos.x + h.halfW);
        bMinY = Math.min(bMinY, pos.y - h.halfH);
        bMaxY = Math.max(bMaxY, pos.y + h.halfH);
      });

      groupBounds = { minX, maxX, minY, maxY };
      selBoxBase = {
        cx: (bMinX + bMaxX) / 2,
        left: bMinX,
        right: bMaxX,
        cy: (bMinY + bMaxY) / 2,
        top: bMinY,
        bottom: bMaxY
      };
      const activeSet = new Set(activeIndices);
      const count = getSlotCountForCurrentConfig();
      refBoxes = [];
      for (let j = 0; j < count; j++) {
        if (activeSet.has(j) || !targetSlots[j]) continue;
        const h = getSlotHalfSizePct(nodeMap.get(j));
        refBoxes.push({
          cx: targetSlots[j].x,
          left: targetSlots[j].x - h.halfW,
          right: targetSlots[j].x + h.halfW,
          cy: targetSlots[j].y,
          top: targetSlots[j].y - h.halfH,
          bottom: targetSlots[j].y + h.halfH
        });
      }
      anchorHalf = getSlotHalfSizePct(el);
    });

    el.addEventListener('pointermove', (e) => {
      if (
        longPressTimer &&
        Math.hypot(e.clientX - startClientX, e.clientY - startClientY) > 6
      ) {
        clearLongPress();
      }
      if (!dragging) return;
      const rect = els.layoutCanvas.getBoundingClientRect();
      const curX = ((e.clientX - rect.left) / rect.width) * 100;
      const curY = ((e.clientY - rect.top) / rect.height) * 100;

      let dx = curX - startCursorX;
      let dy = curY - startCursorY;

      if (!moved && (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2)) {
        moved = true;
      }
      if (!moved) return;

      const anchor = startPositions.get(slotIdx);
      if (config.snapToGrid) {
        const { stepX, stepY } = getEditorGridSteps();
        const snapped = snapSlotBoxToGrid(
          anchor.x + dx,
          anchor.y + dy,
          anchorHalf.halfW,
          anchorHalf.halfH
        );
        dx = snapped.x - anchor.x;
        dy = snapped.y - anchor.y;

        if (selBoxBase.left + dx < 1.2) {
          dx += Math.ceil((1.2 - (selBoxBase.left + dx)) / stepX) * stepX;
        } else if (selBoxBase.right + dx > 98.8) {
          dx -= Math.ceil((selBoxBase.right + dx - 98.8) / stepX) * stepX;
        }
        if (selBoxBase.top + dy < 1.2) {
          dy += Math.ceil((1.2 - (selBoxBase.top + dy)) / stepY) * stepY;
        } else if (selBoxBase.bottom + dy > 98.8) {
          dy -= Math.ceil((selBoxBase.bottom + dy - 98.8) / stepY) * stepY;
        }
      } else {
        const minDx = 1.2 - selBoxBase.left;
        const maxDx = 98.8 - selBoxBase.right;
        const minDy = 1.2 - selBoxBase.top;
        const maxDy = 98.8 - selBoxBase.bottom;
        dx = minDx <= maxDx ? Math.max(minDx, Math.min(maxDx, dx)) : (minDx + maxDx) / 2;
        dy = minDy <= maxDy ? Math.max(minDy, Math.min(maxDy, dy)) : (minDy + maxDy) / 2;

        if (!e.altKey) {
          const threshX = (9 / Math.max(100, rect.width)) * 100;
          const threshY = (9 / Math.max(100, rect.height)) * 100;
          const movedBox = {
            cx: selBoxBase.cx + dx,
            left: selBoxBase.left + dx,
            right: selBoxBase.right + dx,
            cy: selBoxBase.cy + dy,
            top: selBoxBase.top + dy,
            bottom: selBoxBase.bottom + dy
          };
          const { snapDx, snapDy, guides } = computeSmartGuideSnap(
            movedBox,
            refBoxes,
            threshX,
            threshY
          );
          dx += snapDx;
          dy += snapDy;
          dx = minDx <= maxDx ? Math.max(minDx, Math.min(maxDx, dx)) : (minDx + maxDx) / 2;
          dy = minDy <= maxDy ? Math.max(minDy, Math.min(maxDy, dy)) : (minDy + maxDy) / 2;
          renderSmartGuides(guides);
        } else {
          clearSmartGuides();
        }
      }

      const finalCenterX = (groupBounds.minX + groupBounds.maxX) / 2 + dx;
      const finalCenterY = (groupBounds.minY + groupBounds.maxY) / 2 + dy;
      els.layoutCanvas.classList.toggle('aligned-x', Math.abs(finalCenterX - 50) < 0.08);
      els.layoutCanvas.classList.toggle('aligned-y', Math.abs(finalCenterY - 50) < 0.08);

      const targetSlots = getEditorTargetSlots();
      activeIndices.forEach((idx) => {
        const orig = startPositions.get(idx);
        const nx = roundCoord(orig.x + dx);
        const ny = roundCoord(orig.y + dy);
        targetSlots[idx] = { ...orig, x: nx, y: ny };

        const node = nodeMap.get(idx);
        if (node) {
          node.style.left = `${nx}%`;
          node.style.top = `${ny}%`;
        }
      });
    });

    const endDrag = (e) => {
      clearLongPress();
      if (longPressTriggered) {
        dragging = false;
        longPressTriggered = false;
        return;
      }

      const isTouchSelectMode = isMobileViewport() && runtime.editorTouchMode === 'select';
      if (isTouchSelectMode) {
        if (e.type === 'pointerup') {
          if (runtime.selectedSlots.has(slotIdx)) {
            runtime.selectedSlots.delete(slotIdx);
          } else {
            runtime.selectedSlots.add(slotIdx);
          }
          updateSelectionVisuals();
        }
        return;
      }

      if (!dragging) return;
      dragging = false;
      clearSmartGuides();
      els.layoutCanvas.classList.remove('aligned-x', 'aligned-y');

      if (
        !moved &&
        wasAlreadySelected &&
        !(e.ctrlKey || e.shiftKey || e.metaKey) &&
        runtime.selectedSlots.size > 1
      ) {
        runtime.selectedSlots.clear();
        runtime.selectedSlots.add(slotIdx);
        updateSelectionVisuals();
      }

      if (moved) {
        runtime.editorDirty = true;
        pushEditorUndoSnapshot(snapBeforeDrag);
        updateEditorOverlapIndicators();
        syncActivePanelMatch(config.discipline);
        persistConfig();
        updateEditorPanelHeaderUI();
        if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden') && !runtime.renamingPanelId) {
          renderPanelsPopover();
        }
      }
    };

    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  }

  function initCanvasMarquee() {
    let selecting = false;
    let additive = false;
    let baseSelection = new Set();
    let startClientX = 0;
    let startClientY = 0;
    let boxEl = null;

    els.layoutCanvas.addEventListener('contextmenu', (e) => {
      if (runtime.phase !== 'EDITOR') return;
      if (e.target.closest('.draggable-slot')) return;
      openCanvasContextMenu(e);
    });

    els.layoutViewport.addEventListener('contextmenu', (e) => {
      if (runtime.phase !== 'EDITOR') return;
      if (e.target === els.layoutViewport) {
        openCanvasContextMenu(e);
      }
    });

    els.layoutCanvas.addEventListener('pointerdown', (e) => {
      if (runtime.phase !== 'EDITOR' || e.button !== 0) return;
      if (e.target !== els.layoutCanvas) return;
      blurEditorObstacleFocus();
      hideEditorContextMenu();
      if (runtime.editorReorderState) {
        exitEditorReorderMode();
        return;
      }

      // En móvil / táctil no se dibuja el rectángulo de selección al tocar el fondo
      if (isMobileViewport() || e.pointerType === 'touch') {
        if (!(e.ctrlKey || e.shiftKey || e.metaKey) && runtime.editorTouchMode !== 'select') {
          runtime.selectedSlots.clear();
          updateSelectionVisuals();
        }
        return;
      }

      selecting = true;
      additive = e.ctrlKey || e.shiftKey || e.metaKey;
      baseSelection = additive ? new Set(runtime.selectedSlots) : new Set();

      if (!additive) {
        runtime.selectedSlots.clear();
        updateSelectionVisuals();
      }

      startClientX = e.clientX;
      startClientY = e.clientY;
      els.layoutCanvas.setPointerCapture(e.pointerId);
    });

    els.layoutCanvas.addEventListener('pointermove', (e) => {
      if (!selecting) return;
      const dx = Math.abs(e.clientX - startClientX);
      const dy = Math.abs(e.clientY - startClientY);
      if (!boxEl && dx < 4 && dy < 4) return;

      const canvasRect = els.layoutCanvas.getBoundingClientRect();
      if (!boxEl) {
        boxEl = document.createElement('div');
        boxEl.className = 'selection-box';
        els.layoutCanvas.appendChild(boxEl);
      }

      const leftClient = Math.max(canvasRect.left, Math.min(startClientX, e.clientX));
      const rightClient = Math.min(canvasRect.right, Math.max(startClientX, e.clientX));
      const topClient = Math.max(canvasRect.top, Math.min(startClientY, e.clientY));
      const bottomClient = Math.min(canvasRect.bottom, Math.max(startClientY, e.clientY));

      boxEl.style.left = `${leftClient - canvasRect.left}px`;
      boxEl.style.top = `${topClient - canvasRect.top}px`;
      boxEl.style.width = `${rightClient - leftClient}px`;
      boxEl.style.height = `${bottomClient - topClient}px`;

      const nextSet = new Set(baseSelection);
      els.layoutCanvas.querySelectorAll('.draggable-slot').forEach((node) => {
        const r = node.getBoundingClientRect();
        const intersects = !(
          r.right < leftClient ||
          r.left > rightClient ||
          r.bottom < topClient ||
          r.top > bottomClient
        );
        if (intersects) {
          nextSet.add(Number(node.dataset.slotIdx));
        }
      });

      runtime.selectedSlots = nextSet;
      updateSelectionVisuals();
    });

    const endMarquee = () => {
      if (!selecting) return;
      selecting = false;
      if (boxEl) {
        boxEl.remove();
        boxEl = null;
      }
    };

    els.layoutCanvas.addEventListener('pointerup', endMarquee);
    els.layoutCanvas.addEventListener('pointercancel', endMarquee);
  }

  function nudgeSelectedSlots(dirX, dirY, fineMode = false) {
    if (runtime.selectedSlots.size === 0) return;
    const targetSlots = getEditorTargetSlots();
    const indices = Array.from(runtime.selectedSlots);

    let bMinX = Infinity;
    let bMaxX = -Infinity;
    let bMinY = Infinity;
    let bMaxY = -Infinity;

    indices.forEach((idx) => {
      const p = targetSlots[idx];
      if (!p) return;
      const node = els.layoutCanvas?.querySelector(`.draggable-slot[data-slot-idx="${idx}"]`);
      const h = getSlotHalfSizePct(node);
      bMinX = Math.min(bMinX, p.x - h.halfW);
      bMaxX = Math.max(bMaxX, p.x + h.halfW);
      bMinY = Math.min(bMinY, p.y - h.halfH);
      bMaxY = Math.max(bMaxY, p.y + h.halfH);
    });

    const minDx = 1.2 - bMinX;
    const maxDx = 98.8 - bMaxX;
    const minDy = 1.2 - bMinY;
    const maxDy = 98.8 - bMaxY;
    let clampedDx = 0;
    let clampedDy = 0;

    if (!fineMode && config.snapToGrid) {
      const { stepX, stepY } = getEditorGridSteps();
      const anchorIdx = indices[0];
      const anchorPos = targetSlots[anchorIdx];
      const anchorNode = els.layoutCanvas?.querySelector(
        `.draggable-slot[data-slot-idx="${anchorIdx}"]`
      );
      const half = getSlotHalfSizePct(anchorNode);
      const snapped = snapSlotBoxToGrid(
        anchorPos.x + dirX * stepX,
        anchorPos.y + dirY * stepY,
        half.halfW,
        half.halfH
      );
      clampedDx = dirX !== 0 ? snapped.x - anchorPos.x : 0;
      clampedDy = dirY !== 0 ? snapped.y - anchorPos.y : 0;
      if (minDx <= maxDx) clampedDx = Math.max(minDx, Math.min(maxDx, clampedDx));
      if (minDy <= maxDy) clampedDy = Math.max(minDy, Math.min(maxDy, clampedDy));
    } else {
      const fineStep = 0.2;
      clampedDx = minDx <= maxDx ? Math.max(minDx, Math.min(maxDx, dirX * fineStep)) : 0;
      clampedDy =
        minDy <= maxDy
          ? Math.max(minDy, Math.min(maxDy, dirY * fineStep * getEditorAspectRatio()))
          : 0;
    }

    if (Math.abs(clampedDx) < 0.001 && Math.abs(clampedDy) < 0.001) return;

    runtime.editorDirty = true;
    pushEditorUndoSnapshot(captureEditorSnapshot());

    indices.forEach((idx) => {
      const p = targetSlots[idx];
      if (!p) return;
      p.x = roundCoord(p.x + clampedDx);
      p.y = roundCoord(p.y + clampedDy);
    });

    syncActivePanelMatch(config.discipline);
    persistConfig();
    updateEditorPanelHeaderUI();
    if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden') && !runtime.renamingPanelId) {
      renderPanelsPopover();
    }
    renderEditorCanvas();
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      if (runtime.phase === 'RECALL' && config.discipline === 'cards' && isMobileViewport()) {
        if (runtime.cardRecallActiveInput === 'casillero') {
          scrollActiveCardSlotIntoView();
        } else {
          renderCardsRecallUI();
        }
      }
    });
  }
  // Evitar zoom táctil del navegador en móvil (pinch-to-zoom / gesturestart)
  document.addEventListener('gesturestart', (e) => {
    if (isMobileViewport()) e.preventDefault();
  });
  document.addEventListener(
    'touchmove',
    (e) => {
      if (isMobileViewport() && e.touches && e.touches.length > 1) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  let lastResizeViewportWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    const prevWidth = lastResizeViewportWidth;
    lastResizeViewportWidth = window.innerWidth;
    if (!isMobileViewport()) {
      closeMobileDrawers();
    }
    updateZenState();
    if (runtime.phase === 'EDITOR') {
      syncMobileEditorCanvasAspect();
      updateEditorGridVisuals();
      updateEditorSlotFontSizes();
    } else if (runtime.phase === 'IDLE' && !runtime.zenPinned) {
      renderIdlePreview();
    } else if (runtime.phase === 'HISTORY') {
      renderLastAttemptView();
    } else if (runtime.phase === 'RECALL') {
      if (config.discipline === 'cards') {
        if (isMobileViewport() && runtime.cardRecallActiveInput === 'casillero' && window.innerWidth === prevWidth) {
          scrollActiveCardSlotIntoView();
          return;
        }
        if (els.recallSlotsBoard) {
          els.recallSlotsBoard.innerHTML = '';
          els.recallSlotsBoard.classList.add('hidden');
        }
        renderCardsRecallUI();
        return;
      }
      if (isMobileViewport() && runtime.mobileUseSystemKeyboard && window.innerWidth === prevWidth) {
        return;
      }
      if (isSlotRecallMode()) {
        const activeIdx = runtime.recallUsingSlotMode
          ? isMobileViewport()
            ? runtime.mobileActiveSlotIdx
            : Math.max(0, runtime.recallSlotInputs.indexOf(document.activeElement))
          : 0;
        const preserved = runtime.recallUsingSlotMode
          ? runtime.recallSlotInputs.map((inp) => inp.value)
          : Array.isArray(runtime.recallSparseSnapshot)
            ? runtime.recallSparseSnapshot
            : (() => {
                const raw = els.answerInput.value || '';
                let pos = 0;
                return runtime.currentItems.map((it) => {
                  const slice = raw.slice(pos, pos + it.length);
                  pos += it.length;
                  return slice;
                });
              })();
        runtime.recallSparseSnapshot = null;
        runtime.recallUsingSlotMode = true;
        els.stage.classList.add('recall-slots-stage');
        els.views.RECALL.classList.add('slot-recall-mode');
        applyMobileRecallInputMode();
        renderRecallSlotsBoard(runtime.currentItems, preserved);
        applyMobileRecallInputMode();
        updateAnswerCounter();
        if (isMobileViewport() && !runtime.mobileUseSystemKeyboard) {
          setMobileActiveRecallSlot(activeIdx, { armReplaceIfFull: false });
        } else if (activeIdx >= 0 && activeIdx < runtime.recallSlotInputs.length) {
          focusRecallSlot(activeIdx, 'end');
        }
      } else {
        if (runtime.recallUsingSlotMode) {
          runtime.recallSparseSnapshot = runtime.recallSlotInputs.map((inp) => inp.value);
          els.answerInput.value = runtime.recallSparseSnapshot.join('');
          resetRecallSlotsUI();
        }
        applyMobileRecallInputMode();
        updateAnswerCounter();
      }
    } else if (runtime.phase === 'RESULT') {
      if (config.discipline === 'cards' && Array.isArray(runtime.currentItems) && runtime.currentItems.length > 0) {
        renderSlowDiffResult(runtime.fullSequence, '');
      }
    } else if (runtime.phase === 'MEMORIZE') {
      if (isFreeModeActive() && !isMobileViewport()) {
        applyMemorizeFreeFrame(els.sequenceDisplay, true, config.fontSize);
      } else if (Array.isArray(runtime.currentItems) && runtime.currentItems.length > 0) {
        renderMemorizeSequence(runtime.currentItems);
      }
    }
  });

  function goToIdle() {
    if (runtime.phase === 'EDITOR') {
      const disc = config.discipline;
      if (runtime.editorEnteredFromStandard && !runtime.editorDirty) {
        // Entró desde modo estándar y no editó nada (o pulsó Restablecer): volver al modo predeterminado
        if (disc === 'decimals') {
          config.decimalGrouping =
            runtime.editorStandardBaseline ||
            (config.decimalFreeBlockSize === 3 ? '3' : '2');
        } else if (disc === 'hex') {
          config.hexGrouping = 'grid';
        } else if (disc === 'cards') {
          config.cardPanelFree = false;
        } else {
          config.binaryGrouping = 'grid';
        }
        if (config.freeDraftSlotsByDiscipline) {
          config.freeDraftSlotsByDiscipline[disc] = null;
        }
        persistConfig();
      } else {
        // Mantiene vigente la configuración de panel libre actual
        persistConfig();
      }
    }
    runtime.editorEnteredFromStandard = false;
    runtime.editorDirty = false;
    runtime.editorStandardBaseline = null;

    clearTimers();
    exitEditorReorderMode();
    hideEditorContextMenu();
    closePanelsPopover();
    els.sequenceDisplay.innerHTML = '';
    els.sequenceDisplay.classList.remove('free-mode', 'bin-stacked-mode');
    runtime.phase = 'IDLE';
    runtime.startKeyArmed = false;
    runtime.mobileUseSystemKeyboard = false;
    els.answerInput.blur();
    runtime.selectedSlots.clear();
    clearEditorHistory();
    setView('IDLE');
    updateEditorToggleButtons();
    updateZenState();
    syncUI();
  }

  // --- EVENTOS DE CONTROLES ---
  function closeHotkeysPopover() {
    els.hotkeysConfigBody.classList.add('hidden');
    els.btnToggleHotkeys.classList.remove('open');
    if (runtime.capturingHotkey) {
      runtime.capturingHotkey = null;
      renderHotkeySettings();
    }
  }

  els.hotkeysConfigBody.addEventListener('click', (e) => {
    e.stopPropagation();
    if (runtime.capturingHotkey && !e.target.closest('.hotkey-bind-btn')) {
      runtime.capturingHotkey = null;
      renderHotkeySettings();
    }
  });

  els.decGroupsPopover.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  els.presetsPopover.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!els.editorContextMenu.classList.contains('hidden')) {
      hideEditorContextMenu();
    }
  });

  if (els.panelsPopover) {
    els.panelsPopover.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!els.editorContextMenu.classList.contains('hidden')) {
        hideEditorContextMenu();
      }
    });
  }

  // Cerrar el desplegable de paneles inmediatamente al pulsar fuera (evita arrastrar fichas mientras está abierto)
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!els.panelsPopover || els.panelsPopover.classList.contains('hidden')) return;
      const target = e.target;
      if (
        els.panelsPopover.contains(target) ||
        (els.btnTogglePanelsPopover && els.btnTogglePanelsPopover.contains(target)) ||
        (els.editorContextMenu && els.editorContextMenu.contains(target))
      ) {
        return;
      }
      closePanelsPopover();
      if (els.layoutViewport && els.layoutViewport.contains(target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  function closeDesktopMenu() {
    if (els.desktopMenuPopover) els.desktopMenuPopover.classList.add('hidden');
    if (els.btnDesktopMenu) els.btnDesktopMenu.setAttribute('aria-expanded', 'false');
  }

  if (els.desktopMenuPopover) {
    els.desktopMenuPopover.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  if (els.btnDesktopMenu) {
    els.btnDesktopMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      closeHotkeysPopover();
      closeDecGroupsPopover();
      closePresetsPopover();
      closePanelsPopover();
      hideEditorContextMenu();
      const willOpen = els.desktopMenuPopover && els.desktopMenuPopover.classList.contains('hidden');
      if (willOpen) {
        els.desktopMenuPopover.classList.remove('hidden');
        els.btnDesktopMenu.setAttribute('aria-expanded', 'true');
      } else {
        closeDesktopMenu();
      }
    });
  }

  if (els.binGroupsPopover) {
    els.binGroupsPopover.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  if (els.hexGroupsPopover) {
    els.hexGroupsPopover.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  document.addEventListener('click', () => {
    if (els.desktopMenuPopover && !els.desktopMenuPopover.classList.contains('hidden')) {
      closeDesktopMenu();
    }
    if (!els.hotkeysConfigBody.classList.contains('hidden')) {
      closeHotkeysPopover();
    }
    if (!els.decGroupsPopover.classList.contains('hidden')) {
      closeDecGroupsPopover();
    }
    if (els.binGroupsPopover && !els.binGroupsPopover.classList.contains('hidden')) {
      closeBinGroupsPopover();
    }
    if (els.hexGroupsPopover && !els.hexGroupsPopover.classList.contains('hidden')) {
      closeHexGroupsPopover();
    }
    if (!els.presetsPopover.classList.contains('hidden')) {
      closePresetsPopover();
    }
    if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden')) {
      closePanelsPopover();
    }
    if (!els.editorContextMenu.classList.contains('hidden')) {
      hideEditorContextMenu();
    }
  });

  els.btnToggleHotkeys.addEventListener('click', (e) => {
    e.stopPropagation();
    closeDecGroupsPopover();
    closeBinGroupsPopover();
    closeHexGroupsPopover();
    closePresetsPopover();
    const willOpen = els.hotkeysConfigBody.classList.contains('hidden');
    if (willOpen) {
      els.hotkeysConfigBody.classList.remove('hidden');
      els.btnToggleHotkeys.classList.add('open');
    } else {
      closeHotkeysPopover();
    }
  });

  if (els.btnDecGroupsSettings) {
    els.btnDecGroupsSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleGroupsView();
    });
  }

  // --- EVENTOS DEL PANEL DERECHO DE AGRUPACIONES PERMITIDAS ---
  if (els.btnCloseGroupsView) {
    els.btnCloseGroupsView.addEventListener('click', () => closeGroupsView());
  }

  if (els.chkGroupsShowNumbers) {
    els.chkGroupsShowNumbers.addEventListener('change', () => {
      config.groupsShowNumbers = Boolean(els.chkGroupsShowNumbers.checked);
      persistConfig();
      renderGroupsView();
    });
  }

  if (els.chkGroupsShowWords) {
    els.chkGroupsShowWords.addEventListener('change', () => {
      config.groupsShowWords = Boolean(els.chkGroupsShowWords.checked);
      persistConfig();
      renderGroupsView();
    });
  }

  if (els.inputGroupsSearch) {
    els.inputGroupsSearch.addEventListener('input', () => {
      runtime.groupsViewSearch = els.inputGroupsSearch.value;
      runtime.groupsViewRenderLimit = 256;
      renderGroupsView();
    });
    els.inputGroupsSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && runtime.groupsViewSearch.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        runtime.groupsViewSearch = '';
        els.inputGroupsSearch.value = '';
        runtime.groupsViewRenderLimit = 256;
        renderGroupsView();
      }
    });
  }

  if (els.btnClearGroupsSearch) {
    els.btnClearGroupsSearch.addEventListener('click', () => {
      runtime.groupsViewSearch = '';
      runtime.groupsViewRenderLimit = 256;
      if (els.inputGroupsSearch) {
        els.inputGroupsSearch.value = '';
        els.inputGroupsSearch.focus();
      }
      renderGroupsView();
    });
  }

  els.groupsFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.groupsFilter || 'all';
      if (next === runtime.groupsViewFilter) return;
      runtime.groupsViewFilter = next;
      runtime.groupsViewRenderLimit = 256;
      renderGroupsView();
    });
  });

  if (els.btnGroupsAll) {
    els.btnGroupsAll.addEventListener('click', () => {
      const ctx = getGroupsViewContext();
      if (!ctx.supported) return;
      const q = runtime.groupsViewSearch.trim();
      const activeSet = getActiveGroupSetForContext(ctx);
      if (q) {
        ctx.allGroups.forEach((code) => {
          if (matchesGroupViewSearch(ctx, code, q)) activeSet.add(code);
        });
      } else {
        ctx.allGroups.forEach((code) => activeSet.add(code));
      }
      applyActiveGroupSetForContext(ctx, activeSet);
      renderGroupsView();
    });
  }

  if (els.btnGroupsNone) {
    els.btnGroupsNone.addEventListener('click', () => {
      const ctx = getGroupsViewContext();
      if (!ctx.supported) return;
      const q = runtime.groupsViewSearch.trim();
      const activeSet = getActiveGroupSetForContext(ctx);
      if (q) {
        ctx.allGroups.forEach((code) => {
          if (matchesGroupViewSearch(ctx, code, q)) activeSet.delete(code);
        });
      } else {
        activeSet.clear();
      }
      applyActiveGroupSetForContext(ctx, activeSet);
      renderGroupsView();
    });
  }

  if (els.btnGroupsInvert) {
    els.btnGroupsInvert.addEventListener('click', () => {
      const ctx = getGroupsViewContext();
      if (!ctx.supported) return;
      const q = runtime.groupsViewSearch.trim();
      const activeSet = getActiveGroupSetForContext(ctx);
      const targets = q
        ? ctx.allGroups.filter((code) => matchesGroupViewSearch(ctx, code, q))
        : ctx.allGroups;
      targets.forEach((code) => {
        if (activeSet.has(code)) activeSet.delete(code);
        else activeSet.add(code);
      });
      applyActiveGroupSetForContext(ctx, activeSet);
      renderGroupsView();
    });
  }

  if (els.btnSaveGroupRange) {
    els.btnSaveGroupRange.addEventListener('click', () => {
      const ctx = getGroupsViewContext();
      if (!ctx.supported) return;
      const q = runtime.groupsViewSearch.trim().slice(0, 48);
      if (!q) return;
      if (!config.savedGroupRanges) config.savedGroupRanges = {};
      const list = Array.isArray(config.savedGroupRanges[ctx.key])
        ? [...config.savedGroupRanges[ctx.key]]
        : [];
      if (list.length >= 6 || list.some((s) => s.toUpperCase() === q.toUpperCase())) return;
      list.push(q);
      config.savedGroupRanges[ctx.key] = list.slice(0, 6);
      persistConfig();
      renderGroupsSavedRanges(ctx);
    });
  }

  if (els.btnGroupsViewMore) {
    els.btnGroupsViewMore.addEventListener('click', () => {
      runtime.groupsViewRenderLimit += 256;
      renderGroupsView();
    });
  }

  if (els.groupsViewGridWrap && typeof ResizeObserver !== 'undefined') {
    let lastGroupsColsRendered = null;
    const ro = new ResizeObserver(() => {
      if (runtime.phase !== 'GROUPS') return;
      const ctx = getGroupsViewContext();
      if (!ctx.supported) return;
      const nextCols = computeDivisibleGroupsGridCols(ctx);
      if (nextCols !== lastGroupsColsRendered) {
        lastGroupsColsRendered = nextCols;
        if (els.groupsViewGrid) {
          els.groupsViewGrid.style.gridTemplateColumns = `repeat(${nextCols}, minmax(0, 1fr))`;
        }
      }
    });
    ro.observe(els.groupsViewGridWrap);
  }

  // Selección por rango en móvil: mantener pulsado (y opcionalmente deslizar) marca todo el rango continuo
  (function initGroupsViewTouchRange() {
    if (!els.groupsViewGrid) return;
    let rangeDrag = null;
    let touchHoldTimer = null;
    let pendingTouch = null;

    const clearTouchHold = () => {
      if (touchHoldTimer) {
        clearTimeout(touchHoldTimer);
        touchHoldTimer = null;
      }
      pendingTouch = null;
    };

    const getVisibleChips = () =>
      Array.from(els.groupsViewGrid.querySelectorAll('.groups-stage-chip'));

    const applyRangePreview = (targetIdx) => {
      if (!rangeDrag) return;
      const { ctx, chips, baseSet, anchorIdx, targetActive } = rangeDrag;
      const lo = Math.min(anchorIdx, targetIdx);
      const hi = Math.max(anchorIdx, targetIdx);
      const nextSet = new Set(baseSet);
      for (let i = lo; i <= hi; i++) {
        const code = chips[i]?.dataset?.group;
        if (!code) continue;
        if (targetActive) nextSet.add(code);
        else nextSet.delete(code);
      }
      rangeDrag.currentSet = nextSet;
      chips.forEach((c) => {
        c.classList.toggle('active', nextSet.has(c.dataset.group));
      });
      if (els.groupsViewBadge) {
        els.groupsViewBadge.textContent = `${nextSet.size} / ${ctx.allGroups.length} activas`;
      }
    };

    const startTouchRange = (chipEl) => {
      const code = chipEl?.dataset?.group;
      if (!code) return;
      const ctx = getGroupsViewContext();
      if (!ctx.supported) return;
      const chips = getVisibleChips();
      const touchIdx = chips.indexOf(chipEl);
      if (touchIdx === -1) return;

      const baseSet = getActiveGroupSetForContext(ctx);
      let anchorIdx = touchIdx;
      let targetActive = !baseSet.has(code);

      if (runtime.groupsViewAnchor && runtime.groupsViewAnchor.key === ctx.key) {
        const prevIdx = chips.findIndex((c) => c.dataset.group === runtime.groupsViewAnchor.code);
        if (prevIdx !== -1 && prevIdx !== touchIdx) {
          anchorIdx = prevIdx;
          targetActive = runtime.groupsViewAnchor.active;
        }
      }

      rangeDrag = { ctx, chips, baseSet, anchorIdx, targetActive, currentSet: baseSet };
      els.groupsViewGrid.classList.add('is-drag-selecting');
      if (els.groupsViewGridWrap) els.groupsViewGridWrap.classList.add('is-drag-selecting');
      groupsViewDragSuppressClickUntil = performance.now() + 500;
      applyRangePreview(touchIdx);
    };

    const finishTouchRange = () => {
      clearTouchHold();
      if (!rangeDrag) return;
      const finished = rangeDrag;
      rangeDrag = null;
      els.groupsViewGrid.classList.remove('is-drag-selecting');
      if (els.groupsViewGridWrap) els.groupsViewGridWrap.classList.remove('is-drag-selecting');
      groupsViewDragSuppressClickUntil = performance.now() + 350;
      applyActiveGroupSetForContext(finished.ctx, finished.currentSet);
      renderGroupsView();
    };

    els.groupsViewGrid.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.groups-stage-chip')) {
        e.preventDefault();
      }
    });

    els.groupsViewGrid.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) {
          clearTouchHold();
          return;
        }
        const t = e.touches[0];
        const chip = e.target.closest('.groups-stage-chip');
        if (!chip) return;
        pendingTouch = { x: t.clientX, y: t.clientY, chip };
        touchHoldTimer = setTimeout(() => {
          if (!pendingTouch) return;
          startTouchRange(pendingTouch.chip);
          pendingTouch = null;
          touchHoldTimer = null;
        }, 260);
      },
      { passive: true }
    );

    els.groupsViewGrid.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        if (pendingTouch) {
          if (Math.hypot(t.clientX - pendingTouch.x, t.clientY - pendingTouch.y) > 10) {
            clearTouchHold();
          }
          return;
        }
        if (!rangeDrag) return;
        e.preventDefault();
        const el = document.elementFromPoint(t.clientX, t.clientY);
        const chip = el?.closest?.('.groups-stage-chip');
        if (chip && els.groupsViewGrid.contains(chip)) {
          const idx = rangeDrag.chips.indexOf(chip);
          if (idx !== -1) applyRangePreview(idx);
        }
      },
      { passive: false }
    );

    els.groupsViewGrid.addEventListener('touchend', finishTouchRange, { passive: true });
    els.groupsViewGrid.addEventListener('touchcancel', finishTouchRange, { passive: true });
  })();

  function openPresetsPopoverPanel({ focusInput = !isMobileViewport() } = {}) {
    closeHotkeysPopover();
    closeDecGroupsPopover();
    closeBinGroupsPopover();
    closeHexGroupsPopover();
    els.inputPresetName.value = '';
    runtime.presetOverwriteMode = false;
    runtime.renamingPresetId = null;
    els.presetsPopover.classList.remove('hidden');
    els.btnTogglePresets.classList.add('active');
    if (isMobileViewport() && els.configPanel) {
      els.configPanel.scrollTop = 0;
    }
    renderPresetsPopover();
    if (focusInput) {
      requestAnimationFrame(() => els.inputPresetName.focus());
    }
  }

  els.btnTogglePresets.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = els.presetsPopover.classList.contains('hidden');
    if (willOpen) {
      openPresetsPopoverPanel();
    } else {
      closePresetsPopover();
    }
  });

  els.btnClosePresets.addEventListener('click', (e) => {
    e.stopPropagation();
    closePresetsPopover();
  });

  if (els.btnCancelOverwrite) {
    els.btnCancelOverwrite.addEventListener('click', (e) => {
      e.stopPropagation();
      exitPresetOverwriteMode();
    });
  }

  els.btnSavePreset.addEventListener('click', handleSavePresetClick);

  els.inputPresetName.addEventListener('input', () => {
    if (runtime.presetOverwriteMode && els.inputPresetName.value.trim().length > 0) {
      runtime.presetOverwriteMode = false;
    }
    showPresetsNote('');
    renderPresetsPopover();
  });

  els.inputPresetName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSavePresetClick();
    }
  });

  els.btnImportSinglePreset.addEventListener('click', () => {
    els.inputImportSinglePreset.click();
  });

  els.inputImportSinglePreset.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) {
        throw new Error('Archivo demasiado grande.');
      }
      const parsed = JSON.parse(await file.text());
      if (!isPlainJsonObj(parsed) || hasUnsafeJsonKeys(parsed)) {
        throw new Error('Archivo no válido.');
      }
      const disc = config.discipline;
      const fallbackName = file.name.replace(/\.json$/i, '').slice(0, 40) || 'Importado';
      const presetName =
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim().slice(0, 40)
          : fallbackName;

      applyLoadedPresetObject(parsed, null, false);

      if (!Array.isArray(internalPresets[disc])) internalPresets[disc] = [];
      const payload = buildCurrentPresetPayload(presetName);
      const existingIdx = internalPresets[disc].findIndex(
        (p) => p.name.toLowerCase() === presetName.toLowerCase()
      );
      let savedId;
      if (existingIdx >= 0) {
        savedId = internalPresets[disc][existingIdx].id;
        internalPresets[disc][existingIdx] = { id: savedId, ...payload };
      } else {
        if (internalPresets[disc].length >= 100) {
          throw new Error('Límite de 100 configuraciones alcanzado.');
        }
        savedId = `preset_${Date.now()}`;
        internalPresets[disc].push({ id: savedId, ...payload });
      }
      config.activePresetIdByDiscipline[disc] = savedId;
      await persistInternalPresets();
      await persistConfig();
      showPresetsNote('');
      renderPresetsPopover();
    } catch (err) {
      showPresetsNote(err?.message || 'Archivo .json no válido.');
    } finally {
      els.inputImportSinglePreset.value = '';
    }
  });

  els.btnCloseDecGroups.addEventListener('click', (e) => {
    e.stopPropagation();
    closeDecGroupsPopover();
  });

  els.inputDecGroupsSearch.addEventListener('input', () => {
    runtime.decGroupsRenderLimit = GROUPS_RENDER_BATCH;
    renderDecGroupsPopover();
  });

  els.btnDecGroupsMore.addEventListener('click', () => {
    runtime.decGroupsRenderLimit += GROUPS_RENDER_BATCH;
    renderDecGroupsPopover();
  });

  els.btnDecGroupsAll.addEventListener('click', () => {
    abortTrainingToIdle();
    runtime.lastDecGroupAnchor = null;
    const cols = getCurrentDecimalGroupSize();
    const rows = getCurrentDecimalRows();
    if (cols * rows > 3) return;
    setCustomDecimalGroupPool(cols, rows, null);
    syncAllowedDigitsFromCurrentGroups();
    showWarning('');
    persistConfig();
    renderDecimalPool();
    renderDecGroupsPopover();
    renderIdlePreview();
  });

  els.btnDecGroupsNone.addEventListener('click', () => {
    abortTrainingToIdle();
    runtime.lastDecGroupAnchor = null;
    const cols = getCurrentDecimalGroupSize();
    const rows = getCurrentDecimalRows();
    if (cols * rows > 3) return;
    setCustomDecimalGroupPool(cols, rows, []);
    syncAllowedDigitsFromCurrentGroups();
    persistConfig();
    renderDecimalPool();
    renderDecGroupsPopover();
    renderIdlePreview();
  });

  let decGroupsDragSuppressClickUntil = 0;

  // Selección por pulsación larga + arrastre con auto-scroll en móvil (#dec-groups-grid)
  (() => {
    const dragState = {
      holdTimer: null,
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      cols: 2,
      rows: 1,
      size: 2,
      allGroups: [],
      baseSet: null,
      startIdx: -1,
      lastEndIdx: -1,
      targetActive: true,
      scrollRaf: null
    };

    function clearHoldTimer() {
      if (dragState.holdTimer) {
        clearTimeout(dragState.holdTimer);
        dragState.holdTimer = null;
      }
    }

    function getInitialActiveSet(cols, rows, allGroups) {
      const current = getCustomDecimalGroupPool(cols, rows);
      const digitSet = new Set(config.allowedDecimals);
      const initialList =
        current === null
          ? digitSet.size === 10
            ? allGroups
            : allGroups.filter((g) => g.split('').every((ch) => digitSet.has(Number(ch))))
          : current;
      return new Set(initialList);
    }

    function applyRangeSelection(endIdx) {
      if (endIdx === -1 || endIdx === dragState.lastEndIdx) return;
      dragState.lastEndIdx = endIdx;
      const nextSet = new Set(dragState.baseSet);
      const from = Math.min(dragState.startIdx, endIdx);
      const to = Math.max(dragState.startIdx, endIdx);
      for (let i = from; i <= to; i++) {
        if (dragState.targetActive) nextSet.add(dragState.allGroups[i]);
        else nextSet.delete(dragState.allGroups[i]);
      }

      delete runtime.savedCustomGroupsByDigit;
      runtime.savedCustomGroupsByDigit = {};
      runtime.lastDecGroupAnchor = {
        key: getDecimalGroupPoolKey(dragState.cols, dragState.rows),
        size: dragState.size,
        code: dragState.allGroups[endIdx],
        active: dragState.targetActive
      };

      if (nextSet.size === dragState.allGroups.length) {
        setCustomDecimalGroupPool(dragState.cols, dragState.rows, null);
      } else {
        setCustomDecimalGroupPool(
          dragState.cols,
          dragState.rows,
          dragState.allGroups.filter((g) => nextSet.has(g))
        );
      }

      syncAllowedDigitsFromCurrentGroups();
      showWarning('');
      renderDecimalPool();
      renderIdlePreview();

      els.decGroupsGrid.querySelectorAll('.dec-group-chip').forEach((chip) => {
        chip.classList.toggle('active', nextSet.has(chip.dataset.group));
      });
      els.decGroupsCount.textContent = `(${nextSet.size}/${dragState.allGroups.length})`;
      updateDecimalGroupsButtonState();
    }

    function updateAtPoint(clientX, clientY) {
      const rect = els.decGroupsGrid.getBoundingClientRect();
      const probeX = Math.min(rect.right - 6, Math.max(rect.left + 6, clientX));
      const probeY = Math.min(rect.bottom - 6, Math.max(rect.top + 6, clientY));
      const hit = document.elementFromPoint(probeX, probeY);
      const chip = hit ? hit.closest('.dec-group-chip') : null;
      if (!chip || !els.decGroupsGrid.contains(chip)) return;
      const idx = dragState.allGroups.indexOf(chip.dataset.group);
      if (idx !== -1) applyRangeSelection(idx);
    }

    function stepAutoScroll() {
      if (!dragState.active) {
        dragState.scrollRaf = null;
        return;
      }
      const rect = els.decGroupsGrid.getBoundingClientRect();
      const edgeZone = 38;
      let speed = 0;
      if (dragState.lastY > rect.bottom - edgeZone) {
        const ratio = Math.min(1.8, (dragState.lastY - (rect.bottom - edgeZone)) / edgeZone);
        speed = 3 + ratio * 7;
      } else if (dragState.lastY < rect.top + edgeZone) {
        const ratio = Math.min(1.8, (rect.top + edgeZone - dragState.lastY) / edgeZone);
        speed = -(3 + ratio * 7);
      }

      if (speed !== 0) {
        const prevScroll = els.decGroupsGrid.scrollTop;
        els.decGroupsGrid.scrollTop += speed;
        if (els.decGroupsGrid.scrollTop !== prevScroll) {
          updateAtPoint(dragState.lastX, dragState.lastY);
        }
        dragState.scrollRaf = requestAnimationFrame(stepAutoScroll);
      } else {
        dragState.scrollRaf = null;
      }
    }

    function ensureAutoScroll() {
      if (dragState.active && !dragState.scrollRaf) {
        dragState.scrollRaf = requestAnimationFrame(stepAutoScroll);
      }
    }

    function finishDragSelection() {
      clearHoldTimer();
      if (!dragState.active) return;
      dragState.active = false;
      if (dragState.scrollRaf) {
        cancelAnimationFrame(dragState.scrollRaf);
        dragState.scrollRaf = null;
      }
      els.decGroupsGrid.classList.remove('is-drag-selecting');
      decGroupsDragSuppressClickUntil = performance.now() + 400;
      persistConfig();
      renderDecGroupsPopover();
    }

    els.decGroupsGrid.addEventListener(
      'touchstart',
      (e) => {
        if (!isMobileViewport() || e.touches.length !== 1) return;
        const chip = e.target.closest('.dec-group-chip');
        if (!chip) return;
        const t = e.touches[0];
        clearHoldTimer();
        dragState.startX = t.clientX;
        dragState.startY = t.clientY;
        dragState.lastX = t.clientX;
        dragState.lastY = t.clientY;

        dragState.holdTimer = setTimeout(() => {
          dragState.holdTimer = null;
          const cols = getCurrentDecimalGroupSize();
          const rows = getCurrentDecimalRows();
          const size = cols * rows;
          if (size > 3) return;
          const allGroups = generateAllDecimalGroups(size);
          const startIdx = allGroups.indexOf(chip.dataset.group);
          if (startIdx === -1) return;
          abortTrainingToIdle();
          dragState.active = true;
          dragState.cols = cols;
          dragState.rows = rows;
          dragState.size = size;
          dragState.allGroups = allGroups;
          dragState.baseSet = getInitialActiveSet(cols, rows, allGroups);
          dragState.startIdx = startIdx;
          dragState.lastEndIdx = -1;
          dragState.targetActive = !dragState.baseSet.has(chip.dataset.group);
          els.decGroupsGrid.classList.add('is-drag-selecting');
          if (navigator.vibrate) navigator.vibrate(15);
          applyRangeSelection(startIdx);
        }, 260);
      },
      { passive: true }
    );

    els.decGroupsGrid.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 1) {
          finishDragSelection();
          return;
        }
        const t = e.touches[0];
        dragState.lastX = t.clientX;
        dragState.lastY = t.clientY;
        if (!dragState.active) {
          if (
            dragState.holdTimer &&
            (Math.abs(t.clientX - dragState.startX) > 10 || Math.abs(t.clientY - dragState.startY) > 10)
          ) {
            clearHoldTimer();
          }
          return;
        }
        e.preventDefault();
        updateAtPoint(t.clientX, t.clientY);
        ensureAutoScroll();
      },
      { passive: false }
    );

    els.decGroupsGrid.addEventListener('touchend', finishDragSelection, { passive: true });
    els.decGroupsGrid.addEventListener('touchcancel', finishDragSelection, { passive: true });
    els.decGroupsGrid.addEventListener('contextmenu', (e) => {
      if (isMobileViewport()) e.preventDefault();
    });
  })();

  let binGroupsDragSuppressClickUntil = 0;

  // Selección por pulsación larga + arrastre con auto-scroll en móvil (#bin-groups-grid)
  (() => {
    if (!els.binGroupsGrid) return;
    const dragState = {
      holdTimer: null,
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      cols: 3,
      rows: 1,
      allGroups: [],
      baseSet: null,
      startIdx: -1,
      lastEndIdx: -1,
      targetActive: true,
      scrollRaf: null
    };

    function clearHoldTimer() {
      if (dragState.holdTimer) {
        clearTimeout(dragState.holdTimer);
        dragState.holdTimer = null;
      }
    }

    function getInitialActiveSet(cols, rows, allGroups) {
      const current = getCustomBinaryGroupPool(cols, rows);
      const baseSet = new Set(config.allowedBinariesByBits?.[cols] || []);
      const initialList =
        current === null
          ? allGroups.filter((g) => splitCodeIntoRows(g, cols).every((c) => baseSet.has(c)))
          : current;
      return new Set(initialList);
    }

    function applyRangeSelection(endIdx) {
      if (endIdx === -1 || endIdx === dragState.lastEndIdx) return;
      dragState.lastEndIdx = endIdx;
      const nextSet = new Set(dragState.baseSet);
      const from = Math.min(dragState.startIdx, endIdx);
      const to = Math.max(dragState.startIdx, endIdx);
      for (let i = from; i <= to; i++) {
        if (dragState.targetActive) nextSet.add(dragState.allGroups[i]);
        else nextSet.delete(dragState.allGroups[i]);
      }

      const key = getBinaryGroupPoolKey(dragState.cols, dragState.rows);
      runtime.savedCustomBinaryGroupsByChain = {};
      runtime.lastBinGroupAnchor = {
        key,
        code: dragState.allGroups[endIdx],
        active: dragState.targetActive
      };

      if (!config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits = {};
      if (nextSet.size === dragState.allGroups.length) {
        config.allowedBinaryGroupsByBits[key] = null;
      } else {
        config.allowedBinaryGroupsByBits[key] = dragState.allGroups.filter((g) => nextSet.has(g));
      }

      syncAllowedBinaryChainsFromGroups(dragState.cols, dragState.rows);
      showWarning('');
      renderBinaryPool();
      renderIdlePreview();

      els.binGroupsGrid.querySelectorAll('.dec-group-chip').forEach((chip) => {
        chip.classList.toggle('active', nextSet.has(chip.dataset.group));
      });
      if (els.binGroupsCount) {
        els.binGroupsCount.textContent = `(${nextSet.size}/${dragState.allGroups.length})`;
      }
      updateBinaryGroupsButtonState();
    }

    function updateAtPoint(clientX, clientY) {
      const rect = els.binGroupsGrid.getBoundingClientRect();
      const probeX = Math.min(rect.right - 6, Math.max(rect.left + 6, clientX));
      const probeY = Math.min(rect.bottom - 6, Math.max(rect.top + 6, clientY));
      const hit = document.elementFromPoint(probeX, probeY);
      const chip = hit ? hit.closest('.dec-group-chip') : null;
      if (!chip || !els.binGroupsGrid.contains(chip)) return;
      const idx = dragState.allGroups.indexOf(chip.dataset.group);
      if (idx !== -1) applyRangeSelection(idx);
    }

    function stepAutoScroll() {
      if (!dragState.active) {
        dragState.scrollRaf = null;
        return;
      }
      const rect = els.binGroupsGrid.getBoundingClientRect();
      const edgeZone = 38;
      let speed = 0;
      if (dragState.lastY > rect.bottom - edgeZone) {
        const ratio = Math.min(1.8, (dragState.lastY - (rect.bottom - edgeZone)) / edgeZone);
        speed = 3 + ratio * 7;
      } else if (dragState.lastY < rect.top + edgeZone) {
        const ratio = Math.min(1.8, (rect.top + edgeZone - dragState.lastY) / edgeZone);
        speed = -(3 + ratio * 7);
      }

      if (speed !== 0) {
        const prevScroll = els.binGroupsGrid.scrollTop;
        els.binGroupsGrid.scrollTop += speed;
        if (els.binGroupsGrid.scrollTop !== prevScroll) {
          updateAtPoint(dragState.lastX, dragState.lastY);
        }
        dragState.scrollRaf = requestAnimationFrame(stepAutoScroll);
      } else {
        dragState.scrollRaf = null;
      }
    }

    function ensureAutoScroll() {
      if (dragState.active && !dragState.scrollRaf) {
        dragState.scrollRaf = requestAnimationFrame(stepAutoScroll);
      }
    }

    function finishDragSelection() {
      clearHoldTimer();
      if (!dragState.active) return;
      dragState.active = false;
      if (dragState.scrollRaf) {
        cancelAnimationFrame(dragState.scrollRaf);
        dragState.scrollRaf = null;
      }
      els.binGroupsGrid.classList.remove('is-drag-selecting');
      binGroupsDragSuppressClickUntil = performance.now() + 400;
      persistConfig();
      renderBinGroupsPopover();
    }

    els.binGroupsGrid.addEventListener(
      'touchstart',
      (e) => {
        if (!isMobileViewport() || e.touches.length !== 1) return;
        const chip = e.target.closest('.dec-group-chip');
        if (!chip) return;
        const t = e.touches[0];
        clearHoldTimer();
        dragState.startX = t.clientX;
        dragState.startY = t.clientY;
        dragState.lastX = t.clientX;
        dragState.lastY = t.clientY;

        dragState.holdTimer = setTimeout(() => {
          dragState.holdTimer = null;
          const cols = getCurrentBinaryGroupSize();
          const rows = getCurrentBinaryRows();
          const allGroups = generateAllBinaryStrings(cols * rows);
          const startIdx = allGroups.indexOf(chip.dataset.group);
          if (startIdx === -1) return;
          abortTrainingToIdle();
          dragState.active = true;
          dragState.cols = cols;
          dragState.rows = rows;
          dragState.allGroups = allGroups;
          dragState.baseSet = getInitialActiveSet(cols, rows, allGroups);
          dragState.startIdx = startIdx;
          dragState.lastEndIdx = -1;
          dragState.targetActive = !dragState.baseSet.has(chip.dataset.group);
          els.binGroupsGrid.classList.add('is-drag-selecting');
          if (navigator.vibrate) navigator.vibrate(15);
          applyRangeSelection(startIdx);
        }, 260);
      },
      { passive: true }
    );

    els.binGroupsGrid.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 1) {
          finishDragSelection();
          return;
        }
        const t = e.touches[0];
        dragState.lastX = t.clientX;
        dragState.lastY = t.clientY;
        if (!dragState.active) {
          if (
            dragState.holdTimer &&
            (Math.abs(t.clientX - dragState.startX) > 10 || Math.abs(t.clientY - dragState.startY) > 10)
          ) {
            clearHoldTimer();
          }
          return;
        }
        e.preventDefault();
        updateAtPoint(t.clientX, t.clientY);
        ensureAutoScroll();
      },
      { passive: false }
    );

    els.binGroupsGrid.addEventListener('touchend', finishDragSelection, { passive: true });
    els.binGroupsGrid.addEventListener('touchcancel', finishDragSelection, { passive: true });
    els.binGroupsGrid.addEventListener('contextmenu', (e) => {
      if (isMobileViewport()) e.preventDefault();
    });
  })();

  let hexGroupsDragSuppressClickUntil = 0;

  // Selección por pulsación larga + arrastre con auto-scroll en móvil (#hex-groups-grid)
  (() => {
    if (!els.hexGroupsGrid) return;
    const dragState = {
      holdTimer: null,
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      cols: 2,
      rows: 1,
      allGroups: [],
      baseSet: null,
      startIdx: -1,
      lastEndIdx: -1,
      targetActive: true,
      scrollRaf: null
    };

    function clearHoldTimer() {
      if (dragState.holdTimer) {
        clearTimeout(dragState.holdTimer);
        dragState.holdTimer = null;
      }
    }

    function getInitialActiveSet(cols, rows, allGroups) {
      const current = getCustomHexGroupPool(cols, rows);
      const hexSet = new Set(getActiveHexPool());
      const initialList =
        current === null
          ? hexSet.size === 16
            ? allGroups
            : allGroups.filter((g) => g.split('').every((ch) => hexSet.has(ch)))
          : current;
      return new Set(initialList);
    }

    function applyRangeSelection(endIdx) {
      if (endIdx === -1 || endIdx === dragState.lastEndIdx) return;
      dragState.lastEndIdx = endIdx;
      const nextSet = new Set(dragState.baseSet);
      const from = Math.min(dragState.startIdx, endIdx);
      const to = Math.max(dragState.startIdx, endIdx);
      for (let i = from; i <= to; i++) {
        if (dragState.targetActive) nextSet.add(dragState.allGroups[i]);
        else nextSet.delete(dragState.allGroups[i]);
      }

      const key = getHexGroupPoolKey(dragState.cols, dragState.rows);
      runtime.savedCustomHexGroupsByDigit = {};
      runtime.lastHexGroupAnchor = {
        key,
        code: dragState.allGroups[endIdx],
        active: dragState.targetActive
      };

      if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
      if (nextSet.size === dragState.allGroups.length) {
        delete config.allowedHexGroupsByKey[key];
      } else {
        config.allowedHexGroupsByKey[key] = dragState.allGroups.filter((g) => nextSet.has(g));
      }

      syncAllowedHexFromGroups(dragState.cols, dragState.rows);
      showWarning('');
      renderHexPool();
      renderIdlePreview();

      els.hexGroupsGrid.querySelectorAll('.dec-group-chip').forEach((chip) => {
        chip.classList.toggle('active', nextSet.has(chip.dataset.group));
      });
      if (els.hexGroupsCount) {
        els.hexGroupsCount.textContent = `(${nextSet.size}/${dragState.allGroups.length})`;
      }
      updateHexGroupsButtonState();
    }

    function updateAtPoint(clientX, clientY) {
      const rect = els.hexGroupsGrid.getBoundingClientRect();
      const probeX = Math.min(rect.right - 6, Math.max(rect.left + 6, clientX));
      const probeY = Math.min(rect.bottom - 6, Math.max(rect.top + 6, clientY));
      const hit = document.elementFromPoint(probeX, probeY);
      const chip = hit ? hit.closest('.dec-group-chip') : null;
      if (!chip || !els.hexGroupsGrid.contains(chip)) return;
      const idx = dragState.allGroups.indexOf(chip.dataset.group);
      if (idx !== -1) applyRangeSelection(idx);
    }

    function stepAutoScroll() {
      if (!dragState.active) {
        dragState.scrollRaf = null;
        return;
      }
      const rect = els.hexGroupsGrid.getBoundingClientRect();
      const edgeZone = 38;
      let speed = 0;
      if (dragState.lastY > rect.bottom - edgeZone) {
        const ratio = Math.min(1.8, (dragState.lastY - (rect.bottom - edgeZone)) / edgeZone);
        speed = 3 + ratio * 7;
      } else if (dragState.lastY < rect.top + edgeZone) {
        const ratio = Math.min(1.8, (rect.top + edgeZone - dragState.lastY) / edgeZone);
        speed = -(3 + ratio * 7);
      }

      if (speed !== 0) {
        const prevScroll = els.hexGroupsGrid.scrollTop;
        els.hexGroupsGrid.scrollTop += speed;
        if (els.hexGroupsGrid.scrollTop !== prevScroll) {
          updateAtPoint(dragState.lastX, dragState.lastY);
        }
        dragState.scrollRaf = requestAnimationFrame(stepAutoScroll);
      } else {
        dragState.scrollRaf = null;
      }
    }

    function ensureAutoScroll() {
      if (dragState.active && !dragState.scrollRaf) {
        dragState.scrollRaf = requestAnimationFrame(stepAutoScroll);
      }
    }

    function finishDragSelection() {
      clearHoldTimer();
      if (!dragState.active) return;
      dragState.active = false;
      if (dragState.scrollRaf) {
        cancelAnimationFrame(dragState.scrollRaf);
        dragState.scrollRaf = null;
      }
      els.hexGroupsGrid.classList.remove('is-drag-selecting');
      hexGroupsDragSuppressClickUntil = performance.now() + 400;
      persistConfig();
      renderHexGroupsPopover();
    }

    els.hexGroupsGrid.addEventListener(
      'touchstart',
      (e) => {
        if (!isMobileViewport() || e.touches.length !== 1) return;
        const chip = e.target.closest('.dec-group-chip');
        if (!chip) return;
        const t = e.touches[0];
        clearHoldTimer();
        dragState.startX = t.clientX;
        dragState.startY = t.clientY;
        dragState.lastX = t.clientX;
        dragState.lastY = t.clientY;

        dragState.holdTimer = setTimeout(() => {
          dragState.holdTimer = null;
          const cols = getCurrentHexGroupSize();
          const rows = getCurrentHexRows();
          const totalLen = cols * rows;
          if (totalLen > 3) return;
          const allGroups = generateAllHexGroups(totalLen);
          const startIdx = allGroups.indexOf(chip.dataset.group);
          if (startIdx === -1) return;
          abortTrainingToIdle();
          dragState.active = true;
          dragState.cols = cols;
          dragState.rows = rows;
          dragState.allGroups = allGroups;
          dragState.baseSet = getInitialActiveSet(cols, rows, allGroups);
          dragState.startIdx = startIdx;
          dragState.lastEndIdx = -1;
          dragState.targetActive = !dragState.baseSet.has(chip.dataset.group);
          els.hexGroupsGrid.classList.add('is-drag-selecting');
          if (navigator.vibrate) navigator.vibrate(15);
          applyRangeSelection(startIdx);
        }, 260);
      },
      { passive: true }
    );

    els.hexGroupsGrid.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 1) {
          finishDragSelection();
          return;
        }
        const t = e.touches[0];
        dragState.lastX = t.clientX;
        dragState.lastY = t.clientY;
        if (!dragState.active) {
          if (
            dragState.holdTimer &&
            (Math.abs(t.clientX - dragState.startX) > 10 || Math.abs(t.clientY - dragState.startY) > 10)
          ) {
            clearHoldTimer();
          }
          return;
        }
        e.preventDefault();
        updateAtPoint(t.clientX, t.clientY);
        ensureAutoScroll();
      },
      { passive: false }
    );

    els.hexGroupsGrid.addEventListener('touchend', finishDragSelection, { passive: true });
    els.hexGroupsGrid.addEventListener('touchcancel', finishDragSelection, { passive: true });
    els.hexGroupsGrid.addEventListener('contextmenu', (e) => {
      if (isMobileViewport()) e.preventDefault();
    });
  })();

  els.triggerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      config.startTrigger = btn.dataset.trigger;
      runtime.startKeyArmed = false;
      persistConfig();
      renderHotkeySettings();
    });
  });

  els.btnResetHotkeys.addEventListener('click', () => {
    abortTrainingToIdle();
    config.hotkeys = { ...DEFAULT_HOTKEYS };
    config.startTrigger = 'keydown';
    runtime.capturingHotkey = null;
    runtime.startKeyArmed = false;
    persistConfig();
    syncUI();
  });

  function switchActiveDiscipline(nextDisc) {
    if (!ALL_DISCIPLINES.includes(nextDisc) || nextDisc === config.discipline) return;
    abortTrainingToIdle();
    closeDecGroupsPopover();
    closeBinGroupsPopover();
    closeHexGroupsPopover();

    saveCurrentIntoActiveTimeSlot(config.discipline);
    if (NUMBER_SYSTEMS.includes(nextDisc)) {
      config.lastNumberDiscipline = nextDisc;
    }

    config.discipline = nextDisc;
    runtime.draftSlots = null;
    runtime.editorClipboard = null;
    runtime.presetOverwriteMode = false;
    runtime.renamingPresetId = null;
    els.inputPresetName.value = '';
    showWarning('');

    const lockedMode = config.mode;
    const nextSlot = getActiveTimeSlot(nextDisc);
    const savedNextProfile = config.timeProfiles?.[nextDisc]?.[nextSlot];
    if (savedNextProfile) {
      applyDisciplineProfile(savedNextProfile, nextDisc);
      if (nextSlot === '1') config.duration = 1;
      else if (nextSlot === '4') config.duration = 4;
    } else {
      config.zenAnchor = { x: 50, y: 50 };
    }
    config.mode = lockedMode;

    persistConfig();

    if (runtime.phase === 'GROUPS') {
      runtime.groupsViewSearch = '';
      runtime.groupsViewRenderLimit = 256;
      runtime.groupsViewAnchor = null;
      if (els.inputGroupsSearch) els.inputGroupsSearch.value = '';
      syncUI();
    } else if (runtime.phase !== 'IDLE') {
      goToIdle();
    } else {
      syncUI();
    }

    if (!els.presetsPopover.classList.contains('hidden')) {
      renderPresetsPopover();
    }
  }

  function switchNumberSystem(nextDisc) {
    if (!NUMBER_SYSTEMS.includes(nextDisc)) return;
    switchActiveDiscipline(nextDisc);
  }

  function switchDisciplineGroup(group) {
    if (group === 'cards') {
      switchActiveDiscipline('cards');
    } else if (group === 'numbers') {
      const target = NUMBER_SYSTEMS.includes(config.lastNumberDiscipline)
        ? config.lastNumberDiscipline
        : 'decimals';
      switchActiveDiscipline(target);
    }
  }

  els.tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      closeMobileDrawers();
      if (btn.disabled) return;
      switchDisciplineGroup(btn.dataset.discipline);
    });
  });

  if (els.numSysBtns) {
    els.numSysBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchNumberSystem(btn.dataset.numSys);
      });
    });
  }

  if (els.btnToggleTheme) {
    let activeThemeTransition = null;
    els.btnToggleTheme.addEventListener('click', () => {
      if (activeThemeTransition) {
        try {
          activeThemeTransition.skipTransition();
        } catch {}
        activeThemeTransition = null;
      }
      const nextTheme = config.theme === 'light' ? 'dark' : 'light';
      els.btnToggleTheme.blur();
      const rect = els.btnToggleTheme.getBoundingClientRect();
      const cx = Math.round(rect.left + rect.width / 2);
      const cy = Math.round(rect.top + rect.height / 2);
      const endRadius = Math.ceil(
        Math.hypot(
          Math.max(cx, window.innerWidth - cx),
          Math.max(cy, window.innerHeight - cy)
        )
      );
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const toDark = nextTheme === 'dark';
      const syncMetaColor = () => {
        if (els.metaThemeColor) {
          els.metaThemeColor.setAttribute('content', nextTheme === 'light' ? '#eef2f6' : '#0b0f17');
        }
      };
      const commitTheme = (deferMetaColor = false) => {
        config.theme = nextTheme;
        persistConfig();
        applyTheme(true, { deferMetaColor });
      };
      if (typeof document.startViewTransition === 'function' && !reduceMotion) {
        const root = document.documentElement;
        root.style.setProperty('--vt-x', `${cx}px`);
        root.style.setProperty('--vt-y', `${cy}px`);
        root.style.setProperty('--vt-r', `${endRadius}px`);
        root.classList.remove('theme-vt-to-light', 'theme-vt-to-dark');
        root.classList.add(toDark ? 'theme-vt-to-dark' : 'theme-vt-to-light');
        let metaTimer = null;
        const transition = document.startViewTransition(() => {
          commitTheme(true);
        });
        activeThemeTransition = transition;
        transition.ready.then(() => {
          metaTimer = setTimeout(syncMetaColor, toDark ? 120 : 195);
        }).catch(() => {});
        transition.finished.finally(() => {
          if (metaTimer) clearTimeout(metaTimer);
          root.classList.remove('theme-vt-to-light', 'theme-vt-to-dark');
          syncMetaColor();
          if (activeThemeTransition === transition) {
            activeThemeTransition = null;
          }
        });
      } else {
        commitTheme(false);
      }
    });
  }

  els.btnToggleZen.addEventListener('click', toggleZenPinned);

  function getActiveCasilleroOpenOptions() {
    const disc = config.discipline;
    if (disc === 'decimals') {
      const len = Math.max(1, Math.min(3, (Number(config.decimalCols) || 2) * (Number(config.decimalRows) || 1)));
      return { subview: String(len) };
    }
    if (disc === 'binaries') {
      return { subview: String(Math.max(1, Math.min(3, Number(config.binaryRows) || 1))) };
    }
    if (disc === 'hex') {
      const len = Math.max(1, Math.min(3, (Number(config.hexCols) || 2) * (Number(config.hexRows) || 1)));
      return { subview: String(len) };
    }
    if (disc === 'cards') {
      if (config.mode === 'casillero') {
        if (config.cardStudyTarget === 'ranks') {
          return {
            cardsTab: 'ranks',
            cardsRankMode: Number(config.cardRankUnitSize) === 2 ? '169' : '13'
          };
        }
        if (config.cardStudyTarget === 'suits') {
          const suitMode = ({ 1: '4', 2: '16', 3: '64', 4: '256' })[Number(config.cardSuitUnitSize)] || '4';
          return {
            cardsTab: 'suits',
            cardsSuitMode: suitMode
          };
        }
      }
      return {
        cardsTab: config.cardRecallMethod === 'pao' ? 'pao' : 'cards'
      };
    }
    return {};
  }

  function getActiveStatsOpenOptions() {
    if (config.mode === 'casillero') {
      const casFormat =
        config.discipline === 'cards'
          ? getCardsGroupsContext().subKey
          : `${getCurrentDisciplineCols()}x${getCurrentDisciplineRows()}`;
      return { tab: 'casillero', casFormat };
    }
    return { tab: 'overview' };
  }

  function commitCurrentCasDrillIfRevealed() {
    const d = runtime.casDrill;
    if (runtime.phase !== 'CAS_DRILL' || !d || d.stage !== 'REVEAL') return;
    const codes =
      Array.isArray(d.currentCodes) && d.currentCodes.length > 0
        ? d.currentCodes
        : d.currentCode
          ? [d.currentCode]
          : [];
    if (codes.length === 0) return;
    const n = Math.max(1, codes.length);
    const perBlockMs = Math.min(10000, Math.max(50, Math.round(d.lastElapsedMs / n)));
    const recordedOutcomes = codes.map((code) => recordCasDrillOutcome(code, perBlockMs, false));
    pushCasDrillHistoryEntry(codes, d.lastElapsedMs, perBlockMs, false, recordedOutcomes);
    d.stage = 'COMMITTED';
  }

  function openCasilleroFromAnyPhase() {
    closeDesktopMenu();
    closeMobileDrawers();
    if (runtime.phase === 'EDITOR') {
      if (runtime.editorReorderState) exitEditorReorderMode();
      goToIdle();
    } else if (runtime.phase === 'GROUPS') {
      goToIdle();
    }
    commitCurrentCasDrillIfRevealed();
    abortTrainingToIdle();
    window.CasilleroManager.open(
      config.discipline,
      getCurrentBinaryGroupSize(),
      getActiveCasilleroOpenOptions()
    );
  }

  els.btnOpenCasillero.addEventListener('click', openCasilleroFromAnyPhase);

  function openAccountFromAnyPhase() {
    closeDesktopMenu();
    closeMobileDrawers();
    abortTrainingToIdle();
    if (window.CloudSync && typeof window.CloudSync.openModal === 'function') {
      window.CloudSync.openModal();
      if (typeof syncMobileBackGuard === 'function') {
        setTimeout(syncMobileBackGuard, 0);
      }
    }
  }

  if (els.btnOpenAccount) {
    els.btnOpenAccount.addEventListener('click', openAccountFromAnyPhase);
  }

  function openStatsFromAnyPhase() {
    closeDesktopMenu();
    closeMobileDrawers();
    commitCurrentCasDrillIfRevealed();
    abortTrainingToIdle();
    if (window.StatsManager && typeof window.StatsManager.open === 'function') {
      window.StatsManager.open(config.discipline, getActiveStatsOpenOptions());
    }
  }

  if (els.btnOpenStats) {
    els.btnOpenStats.addEventListener('click', openStatsFromAnyPhase);
  }

  // --- EVENTOS DE CAJONES LATERALES MÓVILES ---
  if (els.btnMobileConfig) {
    els.btnMobileConfig.addEventListener('click', (e) => {
      e.stopPropagation();
      if (document.body.classList.contains('drawer-left-open')) {
        closeMobileDrawers();
      } else {
        openLeftDrawer();
      }
    });
  }

  if (els.btnMobileMenu) {
    els.btnMobileMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      if (document.body.classList.contains('drawer-right-open')) {
        closeMobileDrawers();
      } else {
        openRightDrawer();
      }
    });
  }

  if (els.btnCloseConfigDrawer) {
    els.btnCloseConfigDrawer.addEventListener('click', (e) => {
      e.stopPropagation();
      closeMobileDrawers();
    });
  }

  if (els.btnCloseMenuDrawer) {
    els.btnCloseMenuDrawer.addEventListener('click', (e) => {
      e.stopPropagation();
      closeMobileDrawers();
    });
  }

  if (els.mobileDrawerBackdrop) {
    els.mobileDrawerBackdrop.addEventListener('click', () => {
      closeMobileDrawers();
    });
  }

  if (els.btnMobilePresets) {
    els.btnMobilePresets.addEventListener('click', (e) => {
      e.stopPropagation();
      openLeftDrawer();
      openPresetsPopoverPanel({ focusInput: false });
    });
  }

  if (els.btnMobileCasillero) {
    els.btnMobileCasillero.addEventListener('click', () => {
      openCasilleroFromAnyPhase();
    });
  }

  if (els.btnMobileStats) {
    els.btnMobileStats.addEventListener('click', () => {
      openStatsFromAnyPhase();
    });
  }

  if (els.btnMobileAccount) {
    els.btnMobileAccount.addEventListener('click', () => {
      openAccountFromAnyPhase();
    });
  }

  if (els.btnMobileHistory) {
    els.btnMobileHistory.addEventListener('click', (e) => {
      e.stopPropagation();
      closeMobileDrawers();
      toggleHistoryView();
    });
  }

  if (els.stage) {
    els.stage.addEventListener('click', (e) => {
      if (!isMobileViewport()) return;
      if (e.target.closest('#btn-mobile-history, button, a, input, select, textarea')) return;
      if (runtime.phase === 'CAS_DRILL') {
        if (e.target.closest('#cas-drill-card, .cas-drill-topbar')) return;
        if (runtime.casDrill?.stage === 'STIMULUS') {
          revealCasilleroDrill();
        } else {
          advanceCasilleroDrill(false);
        }
      }
    });
  }

  if (els.btnMobileExportDb) {
    els.btnMobileExportDb.addEventListener('click', () => {
      closeMobileDrawers();
      els.btnExportDb.click();
    });
  }

  if (els.btnMobileImportDb) {
    els.btnMobileImportDb.addEventListener('click', () => {
      closeMobileDrawers();
      els.inputImportDb.click();
    });
  }

  // Gestos horizontales en móvil para abrir/cerrar los cajones laterales
  (() => {
    const swipeState = {
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      startTime: 0
    };

    function canHandleDrawerSwipe(target) {
      if (!isMobileViewport()) return false;
      if (document.querySelector('.modal-backdrop:not(.hidden)')) return false;
      if (
        target &&
        target.closest(
          'input:not(.recall-slot-input[readonly]), textarea, select, [contenteditable="true"], #dec-groups-grid, #bin-groups-grid, #hex-groups-grid, #groups-view-grid'
        )
      ) {
        return false;
      }
      if (!hasOpenMobileDrawer()) {
        if (document.body.classList.contains('zen-active')) return false;
        if (runtime.phase === 'EDITOR') {
          if (
            target &&
            target.closest(
              '.draggable-slot, .mobile-zoom-rail-wrap, .mobile-count-rail-wrap, .editor-mobile-dpad, .editor-subbar, #panels-popover, #editor-context-menu, button, select'
            )
          ) {
            return false;
          }
          if (target && target.closest('#layout-viewport')) {
            if (runtime.editorZoom > 1 || runtime.editorTouchMode === 'select') {
              return false;
            }
          }
          return true;
        }
      }
      return true;
    }

    document.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1 || !canHandleDrawerSwipe(e.target)) {
          swipeState.active = false;
          return;
        }
        const t = e.touches[0];
        swipeState.active = true;
        swipeState.startX = t.clientX;
        swipeState.startY = t.clientY;
        swipeState.lastX = t.clientX;
        swipeState.lastY = t.clientY;
        swipeState.startTime = performance.now();
      },
      { passive: true }
    );

    document.addEventListener(
      'touchmove',
      (e) => {
        if (!swipeState.active) return;
        if (e.touches.length !== 1) {
          swipeState.active = false;
          return;
        }
        const t = e.touches[0];
        swipeState.lastX = t.clientX;
        swipeState.lastY = t.clientY;
        const dx = swipeState.lastX - swipeState.startX;
        const dy = swipeState.lastY - swipeState.startY;
        if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx) * 1.1) {
          swipeState.active = false;
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'touchend',
      (e) => {
        if (!swipeState.active) return;
        swipeState.active = false;
        const t = e.changedTouches && e.changedTouches[0];
        const endX = t ? t.clientX : swipeState.lastX;
        const endY = t ? t.clientY : swipeState.lastY;
        const dx = endX - swipeState.startX;
        const dy = endY - swipeState.startY;
        const dt = Math.max(1, performance.now() - swipeState.startTime);
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);
        const velocity = absDx / dt;

        if (dt > 480 || absDx < 55 || absDx < absDy * 1.4 || absDy > 90) return;
        if (absDx < 90 && velocity < 0.35) return;

        if (document.body.classList.contains('drawer-left-open')) {
          if (dx < 0) closeMobileDrawers();
        } else if (document.body.classList.contains('drawer-right-open')) {
          if (dx > 0) closeMobileDrawers();
        } else if (dx > 0) {
          openLeftDrawer();
        } else if (dx < 0) {
          if (runtime.phase === 'EDITOR') {
            goToIdle();
          } else {
            openRightDrawer();
          }
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'touchcancel',
      () => {
        swipeState.active = false;
      },
      { passive: true }
    );
  })();

  els.btnLastAttempt.addEventListener('click', toggleHistoryView);
  els.btnCloseHistory.addEventListener('click', goToIdle);
  els.btnHistoryNext.addEventListener('click', startRound);

  // Cambiar entre Lento y Rápido no desvincula el ajuste guardado activo
  els.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      config.mode = btn.dataset.mode;
      if (config.mode !== 'fast' && runtime.phase === 'HISTORY') {
        goToIdle();
      }
      persistConfig();
      syncUI();
    });
  });

  // Botones de tiempo 1s / 4s
  els.presetTimeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTimeSlot(btn.dataset.time);
    });
  });

  // Campo de tiempo personalizado (recupera perfil personalizado al enfocar + rueda en hover + bloqueo de e/E/+/-)
  if (els.customTimeWrap) {
    els.customTimeWrap.addEventListener('click', (e) => {
      if (e.target !== els.inputTime) {
        els.inputTime.focus();
      }
    });
  }

  if (els.customDelayWrap) {
    els.customDelayWrap.addEventListener('click', (e) => {
      if (e.target !== els.inputDelay) {
        els.inputDelay.focus();
      }
    });
  }

  els.inputTime.addEventListener('focus', () => {
    const disc = config.discipline;
    if (getActiveTimeSlot(disc) !== 'custom' && config.timeProfiles?.[disc]?.custom) {
      switchTimeSlot('custom');
    }
    requestAnimationFrame(() => els.inputTime.select());
  });

  els.inputTime.addEventListener('keydown', (e) => {
    if (['e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
  });

  els.inputTime.addEventListener('paste', (e) => {
    const pasted = (e.clipboardData || window.clipboardData).getData('text');
    if (!/^\d*([.,]\d*)?$/.test(pasted.trim())) {
      e.preventDefault();
    }
  });

  els.customTimeWrap.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (e.deltaY === 0) return;
      const step = e.shiftKey ? 1 : 0.1;
      const delta = e.deltaY < 0 ? step : -step;
      const nextVal = Math.round(Math.min(120, Math.max(0.1, config.duration + delta)) * 10) / 10;
      if (nextVal === 1) switchTimeSlot('1');
      else if (nextVal === 4) switchTimeSlot('4');
      else switchTimeSlot('custom', nextVal);
    },
    { passive: false }
  );

  bindTouchVerticalScrubber(els.inputTime, (dir) => {
    const nextVal = Math.round(Math.min(120, Math.max(0.1, config.duration + dir * 0.1)) * 10) / 10;
    if (nextVal === 1) switchTimeSlot('1');
    else if (nextVal === 4) switchTimeSlot('4');
    else switchTimeSlot('custom', nextVal);
  });

  els.inputTime.addEventListener('input', () => {
    if (isTrainingPhase()) abortTrainingToIdle();
  });

  els.inputTime.addEventListener('change', () => {
    const val = parseFloat(els.inputTime.value);
    const cleanVal = Number.isFinite(val)
      ? Math.round(Math.min(120, Math.max(0.1, val)) * 10) / 10
      : 1;

    if (cleanVal === 1) {
      switchTimeSlot('1');
    } else if (cleanVal === 4) {
      switchTimeSlot('4');
    } else {
      switchTimeSlot('custom', cleanVal);
    }
  });

  // Espera previa (0 a 3 s)
  els.delayPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      config.countdown = Number(btn.dataset.delay);
      persistConfig();
      syncUI();
    });
  });

  const delayWheelTarget =
    els.customDelayWrap || els.inputDelay.closest('.custom-input-wrap');
  if (delayWheelTarget) {
    delayWheelTarget.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (e.deltaY === 0) return;
        const step = e.shiftKey ? 1 : 0.1;
        const delta = e.deltaY < 0 ? step : -step;
        const nextVal =
          Math.round(Math.min(3, Math.max(0, config.countdown + delta)) * 10) / 10;
        if (nextVal === config.countdown) return;
        abortTrainingToIdle();
        config.countdown = nextVal;
        persistConfig();
        syncUI();
      },
      { passive: false }
    );
  }

  bindTouchVerticalScrubber(els.inputDelay, (dir) => {
    const nextVal = Math.round(Math.min(3, Math.max(0, config.countdown + dir * 0.1)) * 10) / 10;
    if (nextVal === config.countdown) return;
    abortTrainingToIdle();
    config.countdown = nextVal;
    persistConfig();
    syncUI();
  });

  els.inputDelay.addEventListener('keydown', (e) => {
    if (['e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
  });

  els.inputDelay.addEventListener('paste', (e) => {
    const pasted = (e.clipboardData || window.clipboardData).getData('text');
    if (!/^\d*([.,]\d*)?$/.test(pasted.trim())) {
      e.preventDefault();
    }
  });

  els.inputDelay.addEventListener('input', () => {
    if (isTrainingPhase()) abortTrainingToIdle();
  });

  els.inputDelay.addEventListener('change', () => {
    abortTrainingToIdle();
    const val = parseFloat(els.inputDelay.value);
    config.countdown = Number.isFinite(val)
      ? Math.round(Math.min(3, Math.max(0, val)) * 10) / 10
      : 1;
    persistConfig();
    syncUI();
  });

  function bindHoldStepperButton(btn, stepFn) {
    let holdDelayTimer = null;
    let holdRepeatTimer = null;

    const stopHold = () => {
      if (holdDelayTimer) {
        clearTimeout(holdDelayTimer);
        holdDelayTimer = null;
      }
      if (holdRepeatTimer) {
        clearInterval(holdRepeatTimer);
        holdRepeatTimer = null;
      }
    };

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
      stopHold();
      stepFn();
      holdDelayTimer = setTimeout(() => {
        holdRepeatTimer = setInterval(stepFn, 65);
      }, 350);
    });

    btn.addEventListener('pointerup', stopHold);
    btn.addEventListener('pointercancel', stopHold);
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('blur', stopHold);

    btn.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        stepFn();
      }
    });
  }

  function bindTouchVerticalScrubber(inputEl, stepFn) {
    let startY = 0;
    let lastY = 0;
    let accumY = 0;
    let dragging = false;
    const DRAG_THRESHOLD_PX = 8;
    const STEP_PX = 16;

    inputEl.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        startY = e.touches[0].clientY;
        lastY = startY;
        accumY = 0;
        dragging = false;
      },
      { passive: true }
    );

    inputEl.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 1) return;
        const y = e.touches[0].clientY;
        if (!dragging) {
          if (Math.abs(y - startY) < DRAG_THRESHOLD_PX) return;
          dragging = true;
          inputEl.blur();
        }
        e.preventDefault();
        accumY += y - lastY;
        lastY = y;

        // Deslizar hacia arriba (accumY < 0) -> baja el número; hacia abajo (accumY > 0) -> sube
        while (Math.abs(accumY) >= STEP_PX) {
          if (accumY < 0) {
            stepFn(-1);
            accumY += STEP_PX;
          } else {
            stepFn(1);
            accumY -= STEP_PX;
          }
        }
      },
      { passive: false }
    );

    const endTouch = (e) => {
      if (dragging && e.cancelable) {
        e.preventDefault();
      }
      dragging = false;
      accumY = 0;
    };

    inputEl.addEventListener('touchend', endTouch, { passive: false });
    inputEl.addEventListener('touchcancel', endTouch, { passive: false });
  }

  function setupNumberInputControls(inputEl, stepFn) {
    inputEl.addEventListener('keydown', (e) => {
      if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
        e.preventDefault();
      }
    });

    inputEl.addEventListener('paste', (e) => {
      const pasted = (e.clipboardData || window.clipboardData).getData('text');
      if (!/^\d+$/.test(pasted.trim())) {
        e.preventDefault();
      }
    });

    inputEl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (e.deltaY === 0) return;
        stepFn(e.deltaY < 0 ? 1 : -1);
      },
      { passive: false }
    );

    bindTouchVerticalScrubber(inputEl, stepFn);
  }

  function refreshUntouchedEditorMatrixIfNeeded() {
    if (runtime.phase !== 'EDITOR' || !runtime.editorEnteredFromStandard || runtime.editorDirty) {
      return;
    }
    const cols = getCurrentDisciplineCols();
    const rows = getCurrentDisciplineRows();
    const cnt = getSlotCountForCurrentConfig();
    const layout = getStandardLayoutForRows(rows);
    setEditorTargetSlots(
      buildStandardSlots(config.discipline, cnt, cols, layout, getEditorStandardRefDims(cnt)),
      { markDirty: false }
    );
  }

  // Decimales
  function changeDecimalLength(delta) {
    abortTrainingToIdle();
    const nextVal = Math.min(200, Math.max(1, config.decimalLength + delta));
    if (nextVal === config.decimalLength) return;
    if (runtime.phase === 'EDITOR') {
      pushEditorUndoSnapshot(captureEditorSnapshot());
    }
    config.decimalLength = nextVal;
    refreshUntouchedEditorMatrixIfNeeded();
    syncActivePanelMatch('decimals');
    persistConfig();
    syncUI();
  }

  function changeCasDrillBlocks(delta) {
    abortTrainingToIdle();
    const nextVal = Math.min(4, Math.max(1, (config.casDrillBlocks || 1) + delta));
    if (nextVal === config.casDrillBlocks) return;
    config.casDrillBlocks = nextVal;
    persistConfig();
    syncUI();
  }

  if (els.btnCasBlocksDec && els.btnCasBlocksInc && els.inputCasBlocks) {
    bindHoldStepperButton(els.btnCasBlocksDec, () => changeCasDrillBlocks(-1));
    bindHoldStepperButton(els.btnCasBlocksInc, () => changeCasDrillBlocks(1));
    setupNumberInputControls(els.inputCasBlocks, (delta) => changeCasDrillBlocks(delta));

    els.inputCasBlocks.addEventListener('input', () => {
      if (isTrainingPhase()) abortTrainingToIdle();
    });

    els.inputCasBlocks.addEventListener('change', () => {
      abortTrainingToIdle();
      const val = parseInt(els.inputCasBlocks.value, 10);
      const nextVal = Number.isFinite(val) ? Math.min(4, Math.max(1, val)) : 1;
      config.casDrillBlocks = nextVal;
      persistConfig();
      syncUI();
    });
  }

  bindHoldStepperButton(els.btnDecLenDec, () => changeDecimalLength(-1));
  bindHoldStepperButton(els.btnDecLenInc, () => changeDecimalLength(1));
  setupNumberInputControls(els.inputDecLength, (delta) => changeDecimalLength(delta));

  els.inputDecLength.addEventListener('input', () => {
    if (isTrainingPhase()) abortTrainingToIdle();
  });

  els.inputDecLength.addEventListener('change', () => {
    abortTrainingToIdle();
    const val = parseInt(els.inputDecLength.value, 10);
    const nextVal = Number.isFinite(val) ? Math.min(200, Math.max(1, val)) : 8;
    if (runtime.phase === 'EDITOR' && nextVal !== config.decimalLength) {
      pushEditorUndoSnapshot(captureEditorSnapshot());
    }
    config.decimalLength = nextVal;
    refreshUntouchedEditorMatrixIfNeeded();
    syncActivePanelMatch('decimals');
    persistConfig();
    syncUI();
  });

  els.decColsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      const nextCols = Number(btn.dataset.cols);
      config.decimalCols = nextCols;
      if (runtime.phase === 'EDITOR') {
        if (config.decimalFreeBlockSize !== nextCols) {
          pushEditorUndoSnapshot(captureEditorSnapshot());
          config.decimalFreeBlockSize = nextCols;
          const rows = config.decimalFreeRows || config.decimalRows || 1;
          if (runtime.editorEnteredFromStandard && !runtime.editorDirty) {
            runtime.editorStandardBaseline = String(nextCols);
          }
          const newCount = Math.ceil(config.decimalLength / (nextCols * rows));
          const layout = getStandardLayoutForRows(rows);
          setEditorTargetSlots(
            buildStandardSlots('decimals', newCount, nextCols, layout, getEditorStandardRefDims(newCount)),
            {
              markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty
            }
          );
          runtime.selectedSlots.clear();
        }
      } else {
        config.decimalGrouping = String(nextCols);
      }
      runtime.decGroupsRenderLimit = GROUPS_RENDER_BATCH;
      syncAllowedDigitsFromCurrentGroups();
      showWarning('');
      persistConfig();
      syncUI();
    });
  });

  els.decRowsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      const nextRows = Number(btn.dataset.rows);
      config.decimalRows = nextRows;
      if (runtime.phase === 'EDITOR') {
        pushEditorUndoSnapshot(captureEditorSnapshot());
        config.decimalFreeRows = nextRows;
        const cols = getCurrentDecimalGroupSize();
        const newCount = Math.ceil(config.decimalLength / (cols * nextRows));
        const layout = getStandardLayoutForRows(nextRows);
        setEditorTargetSlots(
          buildStandardSlots('decimals', newCount, cols, layout, getEditorStandardRefDims(newCount)),
          {
            markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty
          }
        );
        runtime.selectedSlots.clear();
      } else {
        config.decimalGrouping = String(getCurrentDecimalGroupSize());
      }
      runtime.decGroupsRenderLimit = GROUPS_RENDER_BATCH;
      syncAllowedDigitsFromCurrentGroups();
      showWarning('');
      persistConfig();
      syncUI();
    });
  });

  els.btnDecPoolAll.addEventListener('click', (e) => {
    e.stopPropagation();
    abortTrainingToIdle();
    runtime.lastDecGroupAnchor = null;
    runtime.savedCustomGroupsByDigit = {};
    config.allowedDecimals = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    VALID_GROUP_SIZES.forEach((size) => {
      config.allowedDecimalGroupsBySize[size] = null;
    });
    config.allowedDecimalGroupsByKey = {};
    showWarning('');
    persistConfig();
    syncUI();
  });

  els.btnDecPoolNone.addEventListener('click', (e) => {
    e.stopPropagation();
    abortTrainingToIdle();
    runtime.lastDecGroupAnchor = null;
    runtime.savedCustomGroupsByDigit = {};
    config.allowedDecimals = [];
    VALID_GROUP_SIZES.forEach((size) => {
      config.allowedDecimalGroupsBySize[size] = null;
    });
    config.allowedDecimalGroupsByKey = {};
    persistConfig();
    syncUI();
  });

  // Binarios
  function changeBinaryLength(delta) {
    abortTrainingToIdle();
    const nextVal = Math.min(504, Math.max(1, config.binaryLength + delta));
    if (nextVal === config.binaryLength) return;
    if (runtime.phase === 'EDITOR') {
      pushEditorUndoSnapshot(captureEditorSnapshot());
    }
    config.binaryLength = nextVal;
    refreshUntouchedEditorMatrixIfNeeded();
    syncActivePanelMatch('binaries');
    persistConfig();
    syncUI();
  }

  bindHoldStepperButton(els.btnBinLenDec, () => changeBinaryLength(-1));
  bindHoldStepperButton(els.btnBinLenInc, () => changeBinaryLength(1));
  setupNumberInputControls(els.inputBinLength, (delta) => changeBinaryLength(delta));

  els.inputBinLength.addEventListener('input', () => {
    if (isTrainingPhase()) abortTrainingToIdle();
  });

  els.inputBinLength.addEventListener('change', () => {
    abortTrainingToIdle();
    const val = parseInt(els.inputBinLength.value, 10);
    const nextVal = Number.isFinite(val) ? Math.min(504, Math.max(1, val)) : 12;
    if (runtime.phase === 'EDITOR' && nextVal !== config.binaryLength) {
      pushEditorUndoSnapshot(captureEditorSnapshot());
    }
    config.binaryLength = nextVal;
    refreshUntouchedEditorMatrixIfNeeded();
    syncActivePanelMatch('binaries');
    persistConfig();
    syncUI();
  });

  function changeCardCount(delta) {
    abortTrainingToIdle();
    const maxCnt = config.cardNoRepeat ? 52 : 208;
    const next = Math.min(maxCnt, Math.max(1, (Number(config.cardCount) || 12) + delta));
    if (next === config.cardCount) return;
    if (runtime.phase === 'EDITOR') {
      pushEditorUndoSnapshot(captureEditorSnapshot());
    }
    config.cardCount = next;
    refreshUntouchedEditorMatrixIfNeeded();
    syncActivePanelMatch('cards');
    persistConfig();
    syncUI();
  }

  function changeActiveDisciplineCount(delta) {
    if (config.discipline === 'cards') {
      changeCardCount(delta);
    } else if (config.discipline === 'decimals') {
      changeDecimalLength(delta);
    } else if (config.discipline === 'hex') {
      changeHexLength(delta);
    } else {
      changeBinaryLength(delta);
    }
  }

  if (els.btnMobileEditorCountInc && els.btnMobileEditorCountDec && els.inputMobileEditorCount) {
    bindHoldStepperButton(els.btnMobileEditorCountInc, () => changeActiveDisciplineCount(1));
    bindHoldStepperButton(els.btnMobileEditorCountDec, () => changeActiveDisciplineCount(-1));
    setupNumberInputControls(els.inputMobileEditorCount, (delta) => changeActiveDisciplineCount(delta));

    els.inputMobileEditorCount.addEventListener('input', () => {
      if (isTrainingPhase()) abortTrainingToIdle();
    });

    els.inputMobileEditorCount.addEventListener('change', () => {
      abortTrainingToIdle();
      const val = parseInt(els.inputMobileEditorCount.value, 10);
      if (config.discipline === 'cards') {
        const maxCnt = config.cardNoRepeat ? 52 : 208;
        config.cardCount = Number.isFinite(val) ? Math.min(maxCnt, Math.max(1, val)) : 12;
      } else if (config.discipline === 'decimals') {
        const nextVal = Number.isFinite(val) ? Math.min(200, Math.max(1, val)) : 8;
        if (runtime.phase === 'EDITOR' && nextVal !== config.decimalLength) {
          pushEditorUndoSnapshot(captureEditorSnapshot());
        }
        config.decimalLength = nextVal;
        refreshUntouchedEditorMatrixIfNeeded();
        syncActivePanelMatch('decimals');
      } else if (config.discipline === 'hex') {
        const nextVal = Number.isFinite(val) ? Math.min(200, Math.max(1, val)) : 12;
        if (runtime.phase === 'EDITOR' && nextVal !== config.hexLength) {
          pushEditorUndoSnapshot(captureEditorSnapshot());
        }
        config.hexLength = nextVal;
        refreshUntouchedEditorMatrixIfNeeded();
        syncActivePanelMatch('hex');
      } else {
        const nextVal = Number.isFinite(val) ? Math.min(504, Math.max(1, val)) : 12;
        if (runtime.phase === 'EDITOR' && nextVal !== config.binaryLength) {
          pushEditorUndoSnapshot(captureEditorSnapshot());
        }
        config.binaryLength = nextVal;
        refreshUntouchedEditorMatrixIfNeeded();
        syncActivePanelMatch('binaries');
      }
      persistConfig();
      syncUI();
    });
  }

  if (els.btnMobileEditorUndo) {
    els.btnMobileEditorUndo.addEventListener('click', () => undoEditor());
  }
  if (els.btnMobileEditorRedo) {
    els.btnMobileEditorRedo.addEventListener('click', () => redoEditor());
  }

  els.binColsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      const nextCols = Number(btn.dataset.cols);
      config.binaryCols = nextCols;
      if (runtime.phase === 'EDITOR') {
        if (config.binaryFreeBlockSize !== nextCols) {
          pushEditorUndoSnapshot(captureEditorSnapshot());
          config.binaryFreeBlockSize = nextCols;
          const rows = config.binaryFreeRows || config.binaryRows || 1;
          const newCount = Math.ceil(config.binaryLength / (nextCols * rows));
          const layout = rows === 2 ? 'stack2' : rows === 3 ? 'stack3' : 'inline';
          setEditorTargetSlots(
            buildStandardSlots('binaries', newCount, nextCols, layout, getEditorStandardRefDims(newCount)),
            {
              markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty
            }
          );
          runtime.selectedSlots.clear();
        }
      } else {
        config.binaryGrouping = 'grid';
      }
      runtime.binGroupsRenderLimit = GROUPS_RENDER_BATCH;
      syncAllowedBinaryChainsFromGroups();
      showWarning('');
      persistConfig();
      syncUI();
    });
  });

  els.binRowsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      const nextRows = Number(btn.dataset.rows);
      config.binaryRows = nextRows;
      if (runtime.phase === 'EDITOR') {
        pushEditorUndoSnapshot(captureEditorSnapshot());
        config.binaryFreeRows = nextRows;
        const cols = getCurrentBinaryGroupSize();
        const newCount = Math.ceil(config.binaryLength / (cols * nextRows));
        const layout = nextRows === 2 ? 'stack2' : nextRows === 3 ? 'stack3' : 'inline';
        setEditorTargetSlots(
          buildStandardSlots('binaries', newCount, cols, layout, getEditorStandardRefDims(newCount)),
          {
            markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty
          }
        );
        runtime.selectedSlots.clear();
      } else {
        config.binaryGrouping = 'grid';
      }
      runtime.binGroupsRenderLimit = GROUPS_RENDER_BATCH;
      syncAllowedBinaryChainsFromGroups();
      showWarning('');
      persistConfig();
      syncUI();
    });
  });

  els.binBlockBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      const newBlockSize = Number(btn.dataset.block);
      if (config.binaryFreeBlockSize === newBlockSize) return;

      if (runtime.phase === 'EDITOR') {
        pushEditorUndoSnapshot(captureEditorSnapshot());
      }

      config.binaryFreeBlockSize = newBlockSize;

      const newCount = getSlotCountForCurrentConfig();
      const freshSlots = buildCompactRowSlots(newCount, newBlockSize);
      setEditorTargetSlots(freshSlots);

      runtime.selectedSlots.clear();
      persistConfig();
      syncUI();
    });
  });

  els.btnBinPoolAll.addEventListener('click', (e) => {
    e.stopPropagation();
    abortTrainingToIdle();
    const bits = getCurrentBinaryGroupSize();
    const rows = getCurrentBinaryRows();
    const key = getBinaryGroupPoolKey(bits, rows);
    runtime.lastBinGroupAnchor = null;
    runtime.savedCustomBinaryGroupsByChain = {};
    if (config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits[key] = null;
    config.allowedBinariesByBits[bits] = generateAllBinaryStrings(bits);
    showWarning('');
    persistConfig();
    syncUI();
  });

  els.btnBinPoolNone.addEventListener('click', (e) => {
    e.stopPropagation();
    abortTrainingToIdle();
    const bits = getCurrentBinaryGroupSize();
    const rows = getCurrentBinaryRows();
    const key = getBinaryGroupPoolKey(bits, rows);
    runtime.lastBinGroupAnchor = null;
    runtime.savedCustomBinaryGroupsByChain = {};
    if (config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits[key] = null;
    config.allowedBinariesByBits[bits] = [];
    persistConfig();
    syncUI();
  });

  if (els.btnBinGroupsSettings) {
    els.btnBinGroupsSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleGroupsView();
    });
  }

  if (els.btnCloseBinGroups) {
    els.btnCloseBinGroups.addEventListener('click', (e) => {
      e.stopPropagation();
      closeBinGroupsPopover();
    });
  }

  if (els.inputBinGroupsSearch) {
    els.inputBinGroupsSearch.addEventListener('input', () => {
      runtime.binGroupsRenderLimit = GROUPS_RENDER_BATCH;
      renderBinGroupsPopover();
    });
  }

  if (els.btnBinGroupsMore) {
    els.btnBinGroupsMore.addEventListener('click', () => {
      runtime.binGroupsRenderLimit += GROUPS_RENDER_BATCH;
      renderBinGroupsPopover();
    });
  }

  if (els.btnBinGroupsAll) {
    els.btnBinGroupsAll.addEventListener('click', () => {
      abortTrainingToIdle();
      runtime.lastBinGroupAnchor = null;
      const bits = getCurrentBinaryGroupSize();
      const rows = getCurrentBinaryRows();
      const key = getBinaryGroupPoolKey(bits, rows);
      if (!config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits = {};
      config.allowedBinaryGroupsByBits[key] = null;
      syncAllowedBinaryChainsFromGroups(bits, rows);
      showWarning('');
      persistConfig();
      renderBinaryPool();
      renderBinGroupsPopover();
      renderIdlePreview();
    });
  }

  if (els.btnBinGroupsNone) {
    els.btnBinGroupsNone.addEventListener('click', () => {
      abortTrainingToIdle();
      runtime.lastBinGroupAnchor = null;
      const bits = getCurrentBinaryGroupSize();
      const rows = getCurrentBinaryRows();
      const key = getBinaryGroupPoolKey(bits, rows);
      if (!config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits = {};
      config.allowedBinaryGroupsByBits[key] = [];
      syncAllowedBinaryChainsFromGroups(bits, rows);
      persistConfig();
      renderBinaryPool();
      renderBinGroupsPopover();
      renderIdlePreview();
    });
  }

  // Hexadecimal
  function changeHexLength(delta) {
    abortTrainingToIdle();
    const nextVal = Math.min(200, Math.max(1, config.hexLength + delta));
    if (nextVal === config.hexLength) return;
    if (runtime.phase === 'EDITOR') {
      pushEditorUndoSnapshot(captureEditorSnapshot());
    }
    config.hexLength = nextVal;
    refreshUntouchedEditorMatrixIfNeeded();
    syncActivePanelMatch('hex');
    persistConfig();
    syncUI();
  }

  if (els.btnHexLenDec && els.btnHexLenInc && els.inputHexLength) {
    bindHoldStepperButton(els.btnHexLenDec, () => changeHexLength(-1));
    bindHoldStepperButton(els.btnHexLenInc, () => changeHexLength(1));
    setupNumberInputControls(els.inputHexLength, (delta) => changeHexLength(delta));

    els.inputHexLength.addEventListener('input', () => {
      if (isTrainingPhase()) abortTrainingToIdle();
    });

    els.inputHexLength.addEventListener('change', () => {
      abortTrainingToIdle();
      const val = parseInt(els.inputHexLength.value, 10);
      const nextVal = Number.isFinite(val) ? Math.min(200, Math.max(1, val)) : 12;
      if (runtime.phase === 'EDITOR' && nextVal !== config.hexLength) {
        pushEditorUndoSnapshot(captureEditorSnapshot());
      }
      config.hexLength = nextVal;
      refreshUntouchedEditorMatrixIfNeeded();
      syncActivePanelMatch('hex');
      persistConfig();
      syncUI();
    });
  }

  els.hexColsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      const nextCols = Number(btn.dataset.cols);
      config.hexCols = nextCols;
      if (runtime.phase === 'EDITOR') {
        if (config.hexFreeBlockSize !== nextCols) {
          pushEditorUndoSnapshot(captureEditorSnapshot());
          config.hexFreeBlockSize = nextCols;
          const rows = config.hexFreeRows || config.hexRows || 1;
          if (runtime.editorEnteredFromStandard && !runtime.editorDirty) {
            runtime.editorStandardBaseline = 'grid';
          }
          const newCount = Math.ceil(config.hexLength / (nextCols * rows));
          const layout = getStandardLayoutForRows(rows);
          setEditorTargetSlots(
            buildStandardSlots('hex', newCount, nextCols, layout, getEditorStandardRefDims(newCount)),
            {
              markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty
            }
          );
          runtime.selectedSlots.clear();
        }
      } else {
        config.hexGrouping = 'grid';
      }
      runtime.hexGroupsRenderLimit = GROUPS_RENDER_BATCH;
      syncAllowedHexFromGroups();
      showWarning('');
      persistConfig();
      syncUI();
    });
  });

  els.hexRowsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      abortTrainingToIdle();
      const nextRows = Number(btn.dataset.rows);
      config.hexRows = nextRows;
      if (runtime.phase === 'EDITOR') {
        pushEditorUndoSnapshot(captureEditorSnapshot());
        config.hexFreeRows = nextRows;
        const cols = getCurrentHexGroupSize();
        const newCount = Math.ceil(config.hexLength / (cols * nextRows));
        const layout = getStandardLayoutForRows(nextRows);
        setEditorTargetSlots(
          buildStandardSlots('hex', newCount, cols, layout, getEditorStandardRefDims(newCount)),
          {
            markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty
          }
        );
        runtime.selectedSlots.clear();
      } else {
        config.hexGrouping = 'grid';
      }
      runtime.hexGroupsRenderLimit = GROUPS_RENDER_BATCH;
      syncAllowedHexFromGroups();
      showWarning('');
      persistConfig();
      syncUI();
    });
  });

  if (els.btnHexPoolAll) {
    els.btnHexPoolAll.addEventListener('click', (e) => {
      e.stopPropagation();
      abortTrainingToIdle();
      runtime.lastHexGroupAnchor = null;
      runtime.savedCustomHexGroupsByDigit = {};
      config.allowedHex = [...HEX_DIGITS];
      config.allowedHexGroupsByKey = {};
      showWarning('');
      persistConfig();
      syncUI();
    });
  }

  if (els.btnHexPoolNone) {
    els.btnHexPoolNone.addEventListener('click', (e) => {
      e.stopPropagation();
      abortTrainingToIdle();
      runtime.lastHexGroupAnchor = null;
      runtime.savedCustomHexGroupsByDigit = {};
      config.allowedHex = [];
      config.allowedHexGroupsByKey = {};
      persistConfig();
      syncUI();
    });
  }

  if (els.btnHexGroupsSettings) {
    els.btnHexGroupsSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleGroupsView();
    });
  }

  if (els.btnCloseHexGroups) {
    els.btnCloseHexGroups.addEventListener('click', (e) => {
      e.stopPropagation();
      closeHexGroupsPopover();
    });
  }

  if (els.inputHexGroupsSearch) {
    els.inputHexGroupsSearch.addEventListener('input', () => {
      runtime.hexGroupsRenderLimit = GROUPS_RENDER_BATCH;
      renderHexGroupsPopover();
    });
  }

  if (els.btnHexGroupsMore) {
    els.btnHexGroupsMore.addEventListener('click', () => {
      runtime.hexGroupsRenderLimit += GROUPS_RENDER_BATCH;
      renderHexGroupsPopover();
    });
  }

  if (els.btnHexGroupsAll) {
    els.btnHexGroupsAll.addEventListener('click', () => {
      abortTrainingToIdle();
      runtime.lastHexGroupAnchor = null;
      const cols = getCurrentHexGroupSize();
      const rows = getCurrentHexRows();
      if (cols * rows > 3) return;
      const key = getHexGroupPoolKey(cols, rows);
      if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
      delete config.allowedHexGroupsByKey[key];
      syncAllowedHexFromGroups(cols, rows);
      showWarning('');
      persistConfig();
      renderHexPool();
      renderHexGroupsPopover();
      renderIdlePreview();
    });
  }

  if (els.btnHexGroupsNone) {
    els.btnHexGroupsNone.addEventListener('click', () => {
      abortTrainingToIdle();
      runtime.lastHexGroupAnchor = null;
      const cols = getCurrentHexGroupSize();
      const rows = getCurrentHexRows();
      if (cols * rows > 3) return;
      const key = getHexGroupPoolKey(cols, rows);
      if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
      config.allowedHexGroupsByKey[key] = [];
      syncAllowedHexFromGroups(cols, rows);
      persistConfig();
      renderHexPool();
      renderHexGroupsPopover();
      renderIdlePreview();
    });
  }

  // Controles de Cartas
  if (els.cardColorBtns) {
    els.cardColorBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = Number(btn.dataset.cardColors) === 2 ? 2 : 4;
        if (nextMode === Number(config.cardColorMode)) return;
        abortTrainingToIdle();
        config.cardColorMode = nextMode;
        persistConfig();
        syncUI();
        if (runtime.phase === 'GROUPS') {
          renderGroupsView();
        }
        if (window.CasilleroManager && typeof window.CasilleroManager.refresh === 'function') {
          window.CasilleroManager.refresh();
        }
      });
    });
  }

  if (els.cardStudyBtns) {
    els.cardStudyBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTarget = btn.dataset.cardStudy;
        if (!['cards', 'ranks', 'suits'].includes(nextTarget)) return;
        if (nextTarget === config.cardStudyTarget) return;
        abortTrainingToIdle();
        config.cardStudyTarget = nextTarget;
        runtime.groupsViewSearch = '';
        runtime.groupsViewRenderLimit = 256;
        runtime.groupsViewAnchor = null;
        if (els.inputGroupsSearch) els.inputGroupsSearch.value = '';
        persistConfig();
        syncUI();
      });
    });
  }

  if (els.btnCardsLenDec && els.btnCardsLenInc && els.inputCardsLength) {
    bindHoldStepperButton(els.btnCardsLenDec, () => changeCardCount(-1));
    bindHoldStepperButton(els.btnCardsLenInc, () => changeCardCount(1));
    setupNumberInputControls(els.inputCardsLength, (delta) => changeCardCount(delta));
    els.inputCardsLength.addEventListener('input', () => {
      if (isTrainingPhase()) abortTrainingToIdle();
    });
    els.inputCardsLength.addEventListener('change', () => {
      abortTrainingToIdle();
      const maxCnt = config.cardNoRepeat ? 52 : 208;
      const val = parseInt(els.inputCardsLength.value, 10);
      const next = Number.isFinite(val) ? Math.min(maxCnt, Math.max(1, val)) : 12;
      if (runtime.phase === 'EDITOR' && next !== config.cardCount) {
        pushEditorUndoSnapshot(captureEditorSnapshot());
      }
      config.cardCount = next;
      refreshUntouchedEditorMatrixIfNeeded();
      syncActivePanelMatch('cards');
      persistConfig();
      syncUI();
    });
  }

  if (els.cardsRepeatBtns) {
    els.cardsRepeatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextNoRepeat = btn.dataset.cardsNoRepeat === 'true';
        if (nextNoRepeat === Boolean(config.cardNoRepeat)) return;
        abortTrainingToIdle();
        config.cardNoRepeat = nextNoRepeat;
        if (config.cardNoRepeat && config.cardCount > 52) {
          config.cardCount = 52;
        }
        showWarning('');
        persistConfig();
        syncUI();
      });
    });
  }

  if (els.cardGroupBtns) {
    els.cardGroupBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.cardGroup);
        if (![1, 2, 3, 4].includes(val)) return;
        if (runtime.phase === 'EDITOR' && config.discipline === 'cards') {
          if (val === config.cardGrouping) return;
          pushEditorUndoSnapshot(captureEditorSnapshot());
          config.cardGrouping = val;
          const newCount = Math.ceil(Math.max(1, Number(config.cardCount) || 12) / val);
          const rebuilt = buildStandardSlots('cards', newCount, val, 'inline', getEditorStandardRefDims(newCount));
          setEditorTargetSlots(rebuilt, { markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty });
          syncActivePanelMatch('cards');
          persistConfig();
          syncUI();
          if (runtime.editorEnteredFromStandard && !runtime.editorDirty) {
            alignStandardMatrixToMeasuredGrid();
          }
          return;
        }
        if (val === config.cardGrouping && !config.cardPanelFree) return;
        abortTrainingToIdle();
        config.cardPanelFree = false;
        config.cardGrouping = val;
        persistConfig();
        syncUI();
      });
    });
  }

  if (els.btnCardsAll) {
    els.btnCardsAll.addEventListener('click', () => {
      abortTrainingToIdle();
      const ctx = getCardsGroupsContext();
      config[ctx.configField] = null;
      showWarning('');
      persistConfig();
      renderCardsSidebarPool();
      updateCardsGroupsButtonState();
      if (runtime.phase === 'GROUPS') renderGroupsView();
      renderIdlePreview();
    });
  }

  if (els.btnCardsNone) {
    els.btnCardsNone.addEventListener('click', () => {
      abortTrainingToIdle();
      const ctx = getCardsGroupsContext();
      config[ctx.configField] = [];
      showWarning('');
      persistConfig();
      renderCardsSidebarPool();
      updateCardsGroupsButtonState();
      if (runtime.phase === 'GROUPS') renderGroupsView();
      renderIdlePreview();
    });
  }

  if (els.btnCardsGroupsSettings) {
    els.btnCardsGroupsSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleGroupsView();
    });
  }

  if (els.cardsRecallMethodBtns) {
    els.cardsRecallMethodBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const m = btn.dataset.cardRecall;
        if (!['keyboard', 'cas52', 'pao', 'palos4'].includes(m)) return;
        const isCardRecallActive = runtime.phase === 'RECALL' && config.discipline === 'cards';
        if (!isCardRecallActive) abortTrainingToIdle();
        config.cardRecallMethod = m;
        if (isCardRecallActive) {
          runtime.cardRecallActiveInput = m === 'keyboard' ? 'keyboard' : 'casillero';
          runtime.cardRecallPendingRank = null;
          runtime.cardRecallBlockWords = [];
          if (els.cardsCasInput) els.cardsCasInput.value = '';
        }
        persistConfig();
        if (isCardRecallActive) {
          updateCardsRecallMethodUI();
          renderCardsRecallUI();
          if (runtime.cardRecallActiveInput === 'casillero' && els.cardsCasInput) {
            els.cardsCasInput.focus();
          }
        } else {
          syncUI();
        }
      });
    });
  }
  if (els.btnCardsModeCas) {
    els.btnCardsModeCas.addEventListener('click', () => {
      if (getEffectiveCardRecallMethod() === 'keyboard') return;
      runtime.cardRecallActiveInput = 'casillero';
      runtime.cardRecallPendingRank = null;
      renderCardsRecallUI();
      if (els.cardsCasInput) els.cardsCasInput.focus();
    });
  }
  if (els.btnCardsModeKbd) {
    els.btnCardsModeKbd.addEventListener('click', () => {
      runtime.cardRecallActiveInput = 'keyboard';
      renderCardsRecallUI();
    });
  }
  if (els.btnCardsRecallKeys) {
    els.btnCardsRecallKeys.addEventListener('click', () => {
      runtime.cardRecallKeysOpen = !runtime.cardRecallKeysOpen;
      renderCardsRecallUI();
    });
  }
  document.querySelectorAll('[data-suit-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.suitPreset;
      if (p === 'CPDT') config.cardSuitKeys = { S: 'P', H: 'C', D: 'D', C: 'T' };
      else if (p === 'QWER') config.cardSuitKeys = { H: 'Q', S: 'W', D: 'E', C: 'R' };
      else if (p === 'ASDF') config.cardSuitKeys = { H: 'A', S: 'S', D: 'D', C: 'F' };
      persistConfig();
      renderCardsRecallUI();
    });
  });
  if (els.cardsCasInput) {
    els.cardsCasInput.addEventListener('input', renderCardsCasMatches);
    els.cardsCasInput.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !els.cardsCasInput.value) {
        e.preventDefault();
        handleCardRecallUndo();
      } else if (e.key === ' ' || e.key === 'Enter') {
        const val = els.cardsCasInput.value.trim();
        if (val) {
          e.preventDefault();
          const first = els.cardsCasMatches?.querySelector('.cards-cas-match-chip');
          if (first) first.click();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          submitSlowAnswer();
        }
      }
    });
  }
  if (els.btnCardsRecallUndo) {
    els.btnCardsRecallUndo.addEventListener('click', handleCardRecallUndo);
  }

  // Tamaño de dígitos
  function applyFontSizeChange(nextSize) {
    abortTrainingToIdle();
    const clamped = Math.min(120, Math.max(16, nextSize));
    if (clamped === config.fontSize) return;
    config.fontSize = clamped;
    els.inputFontSize.value = config.fontSize;
    els.fontSizeVal.textContent = `${config.fontSize} px`;
    if (els.views.CAS_DRILL) {
      const scale = Math.max(0.35, Math.min(2.0, (Number(config.fontSize) || 64) / 64));
      els.views.CAS_DRILL.style.setProperty('--cas-font-scale', scale.toFixed(3));
    }
    persistConfig();
    if (!els.presetsPopover.classList.contains('hidden') && !runtime.renamingPresetId) {
      renderPresetsPopover();
    }
    if (runtime.phase === 'EDITOR') {
      if (runtime.editorEnteredFromStandard && !runtime.editorDirty) {
        refreshUntouchedEditorMatrixIfNeeded();
        renderEditorCanvas();
      } else {
        updateEditorGridVisuals();
        updateEditorSlotFontSizes();
      }
    } else if (runtime.phase === 'IDLE') {
      if (runtime.zenPinned) {
        renderZenGhostBoxes();
      } else {
        renderIdlePreview();
      }
    }
  }

  els.inputFontSize.addEventListener('input', () => {
    applyFontSizeChange(Number(els.inputFontSize.value));
  });

  const fontSizeWheelTarget =
    els.fontSizeGroup || els.inputFontSize.closest('.control-group');
  if (fontSizeWheelTarget) {
    fontSizeWheelTarget.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (e.deltaY === 0) return;
        const baseStep = Number(els.inputFontSize.step) || 4;
        const step = e.shiftKey ? baseStep * 3 : baseStep;
        const delta = e.deltaY < 0 ? step : -step;
        applyFontSizeChange(config.fontSize + delta);
      },
      { passive: false }
    );
  }

  els.btnFontSizeDefault.addEventListener('click', () => {
    abortTrainingToIdle();
    config.fontSize = DEFAULT_FONT_SIZE;
    refreshUntouchedEditorMatrixIfNeeded();
    persistConfig();
    syncUI();
  });

  // Entrada estricta en Modo Lento (con soporte sin retardo para dígrafos como "ch")
  els.answerInput.addEventListener('keydown', (e) => {
    const normKey = normalizeEventKey(e);

    if (normKey === config.hotkeys.submit || e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      runtime.recallPending = null;
      submitSlowAnswer();
      return;
    }

    if (normKey === config.hotkeys.cancel) {
      runtime.recallPending = null;
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const allowedControlKeys = new Set([
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'Home',
      'End',
      'Tab',
      'Escape'
    ]);
    if (allowedControlKeys.has(e.key)) {
      runtime.recallPending = null;
      return;
    }
    if (e.key.length !== 1) return;

    const input = els.answerInput;
    const keyLower = e.key.toLowerCase();
    const lookup = window.CasilleroManager.getHotkeyLookup(
      config.discipline,
      getCurrentDisciplineCols()
    );
    const lookupKeys = Object.keys(lookup);
    const isPrefixOfLonger = (seq) =>
      lookupKeys.some((k) => k.length > seq.length && k.startsWith(seq));

    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const now = performance.now();

    const replaceRange = (text, rStart, rEnd) => {
      const remainingRoom = runtime.fullSequence.length - (input.value.length - (rEnd - rStart));
      if (text.length > remainingRoom) return false;
      input.value = input.value.slice(0, rStart) + text + input.value.slice(rEnd);
      const nextPos = rStart + text.length;
      input.setSelectionRange(nextPos, nextPos);
      updateAnswerCounter();
      return true;
    };

    // 1) Comprobar si completa un dígrafo abierto (ej: "c" -> "4", luego "h" -> reemplaza por "8")
    if (runtime.recallPending) {
      const pend = runtime.recallPending;
      const cursorMatches = start === pend.end && end === pend.end;
      const keyIsIndependent = Boolean(lookup[keyLower]);
      const windowMs = keyIsIndependent ? 320 : 550;

      if (cursorMatches && now - pend.time <= windowMs) {
        const combined = pend.seq + keyLower;
        const combinedMapped = lookup[combined];
        const combinedCanExtend = isPrefixOfLonger(combined);

        if (combinedMapped || combinedCanExtend) {
          e.preventDefault();
          if (combinedMapped) {
            if (replaceRange(combinedMapped, pend.start, pend.end)) {
              runtime.recallPending = combinedCanExtend
                ? {
                    seq: combined,
                    start: pend.start,
                    end: pend.start + combinedMapped.length,
                    time: now
                  }
                : null;
            }
          } else {
            runtime.recallPending = { ...pend, seq: combined, time: now };
          }
          return;
        }
      }
      runtime.recallPending = null;
    }

    // 2) Procesar la tecla actual
    const mapped = lookup[keyLower];
    const isDirectDigit =
      config.discipline === 'binaries'
        ? /^[01]$/.test(e.key)
        : config.discipline === 'hex'
          ? /^[0-9a-fA-F]$/.test(e.key)
          : /^[0-9]$/.test(e.key);
    const directChar = isDirectDigit
      ? config.discipline === 'hex'
        ? e.key.toUpperCase()
        : e.key
      : null;
    const toInsert = mapped ?? directChar;
    const canExtend = isPrefixOfLonger(keyLower);

    if (!toInsert && !canExtend) {
      e.preventDefault();
      return;
    }

    e.preventDefault();

    if (toInsert) {
      if (replaceRange(toInsert, start, end)) {
        runtime.recallPending = canExtend
          ? { seq: keyLower, start, end: start + toInsert.length, time: now }
          : null;
      }
    } else if (canExtend) {
      runtime.recallPending = { seq: keyLower, start, end, time: now };
    }
  });

  // Editor
  if (els.btnOpenDecEditor) {
    els.btnOpenDecEditor.addEventListener('click', () => {
      if (runtime.phase === 'EDITOR') {
        toggleEditor();
        return;
      }
      if (config.decimalGrouping !== 'free') {
        runtime.editorEnteredFromStandard = true;
        runtime.editorDirty = false;
        runtime.editorStandardBaseline = config.decimalGrouping;
        config.decimalFreeBlockSize = config.decimalCols || Number(config.decimalGrouping) || 2;
        config.decimalFreeRows = config.decimalRows || 1;
        config.decimalGrouping = 'free';
        config.activeDecimalPanelId = null;
        if (!config.freeDraftSlotsByDiscipline) {
          config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
        }
        const cols = config.decimalFreeBlockSize || 2;
        const rows = config.decimalFreeRows || 1;
        const count = Math.ceil(config.decimalLength / (cols * rows));
        const layout = getStandardLayoutForRows(rows);
        config.freeDraftSlotsByDiscipline.decimals = cloneSlots(
          buildStandardSlots('decimals', count, cols, layout, getEditorStandardRefDims(count))
        );
        persistConfig();
        syncUI();
      } else {
        runtime.editorEnteredFromStandard = false;
        runtime.editorDirty = true;
        runtime.editorStandardBaseline = null;
        if ([1, 2, 3].includes(Number(config.decimalFreeBlockSize))) {
          config.decimalCols = Number(config.decimalFreeBlockSize);
        }
        if ([1, 2, 3].includes(Number(config.decimalFreeRows))) {
          config.decimalRows = Number(config.decimalFreeRows);
        }
        syncUI();
      }
      openEditor();
    });
  }
  if (els.btnOpenBinEditor) {
    els.btnOpenBinEditor.addEventListener('click', () => {
      if (runtime.phase === 'EDITOR') {
        toggleEditor();
        return;
      }
      if (config.binaryGrouping !== 'free') {
        runtime.editorEnteredFromStandard = true;
        runtime.editorDirty = false;
        runtime.editorStandardBaseline = 'grid';
        config.binaryFreeBlockSize = config.binaryCols || 3;
        config.binaryFreeRows = config.binaryRows || 1;
        config.binaryGrouping = 'free';
        config.activeBinaryPanelId = null;
        if (!config.freeDraftSlotsByDiscipline) {
          config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
        }
        const cols = config.binaryFreeBlockSize || 3;
        const rows = config.binaryFreeRows || 1;
        const count = Math.ceil(config.binaryLength / (cols * rows));
        const layout = getStandardLayoutForRows(rows);
        config.freeDraftSlotsByDiscipline.binaries = cloneSlots(
          buildStandardSlots('binaries', count, cols, layout, getEditorStandardRefDims(count))
        );
        persistConfig();
        syncUI();
      } else {
        runtime.editorEnteredFromStandard = false;
        runtime.editorDirty = true;
        runtime.editorStandardBaseline = null;
        if ([2, 3, 4].includes(Number(config.binaryFreeBlockSize))) {
          config.binaryCols = Number(config.binaryFreeBlockSize);
        }
        if ([1, 2, 3].includes(Number(config.binaryFreeRows))) {
          config.binaryRows = Number(config.binaryFreeRows);
        }
        syncUI();
      }
      openEditor();
    });
  }
  if (els.btnOpenHexEditor) {
    els.btnOpenHexEditor.addEventListener('click', () => {
      if (runtime.phase === 'EDITOR') {
        toggleEditor();
        return;
      }
      if (config.hexGrouping !== 'free') {
        runtime.editorEnteredFromStandard = true;
        runtime.editorDirty = false;
        runtime.editorStandardBaseline = 'grid';
        config.hexFreeBlockSize = config.hexCols || 2;
        config.hexFreeRows = config.hexRows || 1;
        config.hexGrouping = 'free';
        config.activeHexPanelId = null;
        if (!config.freeDraftSlotsByDiscipline) {
          config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
        }
        const cols = config.hexFreeBlockSize || 2;
        const rows = config.hexFreeRows || 1;
        const count = Math.ceil(config.hexLength / (cols * rows));
        const layout = getStandardLayoutForRows(rows);
        config.freeDraftSlotsByDiscipline.hex = cloneSlots(
          buildStandardSlots('hex', count, cols, layout, getEditorStandardRefDims(count))
        );
        persistConfig();
        syncUI();
      } else {
        runtime.editorEnteredFromStandard = false;
        runtime.editorDirty = true;
        runtime.editorStandardBaseline = null;
        if ([1, 2, 3].includes(Number(config.hexFreeBlockSize))) {
          config.hexCols = Number(config.hexFreeBlockSize);
        }
        if ([1, 2, 3].includes(Number(config.hexFreeRows))) {
          config.hexRows = Number(config.hexFreeRows);
        }
        syncUI();
      }
      openEditor();
    });
  }
  if (els.btnOpenCardsEditor) {
    els.btnOpenCardsEditor.addEventListener('click', () => {
      if (runtime.phase === 'EDITOR') {
        toggleEditor();
        return;
      }
      if (!config.cardPanelFree) {
        runtime.editorEnteredFromStandard = true;
        runtime.editorDirty = false;
        runtime.editorStandardBaseline = String(config.cardGrouping || 2);
        config.cardPanelFree = true;
        config.activeCardsPanelId = null;
        if (!config.freeDraftSlotsByDiscipline) {
          config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null, cards: null };
        }
        const cols = Math.max(1, Math.min(4, Number(config.cardGrouping) || 2));
        const count = Math.ceil(Math.max(1, Number(config.cardCount) || 12) / cols);
        config.freeDraftSlotsByDiscipline.cards = cloneSlots(
          buildStandardSlots('cards', count, cols, 'inline', getEditorStandardRefDims(count))
        );
        persistConfig();
        syncUI();
      } else {
        runtime.editorEnteredFromStandard = false;
        runtime.editorDirty = true;
        runtime.editorStandardBaseline = null;
        syncUI();
      }
      openEditor();
    });
  }
  els.btnCloseEditor.addEventListener('click', goToIdle);
  if (els.btnCancelReorder) {
    els.btnCancelReorder.addEventListener('click', (e) => {
      e.stopPropagation();
      exitEditorReorderMode();
    });
  }

  if (els.btnTogglePanelsPopover) {
    els.btnTogglePanelsPopover.addEventListener('click', (e) => {
      e.stopPropagation();
      clearEditorSlotSelection();
      const willOpen = els.panelsPopover.classList.contains('hidden');
      if (willOpen) {
        openPanelsPopover({ focusInput: !isMobileViewport(), overwriteMode: false });
      } else {
        closePanelsPopover();
      }
    });
  }

  if (els.btnClosePanelsPopover) {
    els.btnClosePanelsPopover.addEventListener('click', (e) => {
      e.stopPropagation();
      closePanelsPopover();
    });
  }

  if (els.btnCancelPanelOverwrite) {
    els.btnCancelPanelOverwrite.addEventListener('click', (e) => {
      e.stopPropagation();
      exitPanelOverwriteMode();
    });
  }

  if (els.btnSavePanelAs) {
    els.btnSavePanelAs.addEventListener('click', async (e) => {
      e.stopPropagation();
      clearEditorSlotSelection();
      const list = getPanelsForDiscipline(config.discipline);
      const savedId = await saveCurrentPanelWithName(getNextAutoName('Panel', list));
      runtime.renamingPanelId = savedId;
      runtime.isNewPanelRename = true;
      openPanelsPopover({ focusInput: false, keepRenaming: true });
    });
  }

  if (els.btnSavePanelPop) {
    els.btnSavePanelPop.addEventListener('click', (e) => {
      e.stopPropagation();
      clearEditorSlotSelection();
      handleSavePanelClick();
    });
  }

  if (els.inputNewPanelName) {
    els.inputNewPanelName.addEventListener('input', () => {
      if (runtime.panelOverwriteMode && els.inputNewPanelName.value.trim().length > 0) {
        runtime.panelOverwriteMode = false;
        updateEditorPanelHeaderUI();
      }
      showPanelsNote('');
      renderPanelsPopover();
    });

    els.inputNewPanelName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSavePanelClick();
      }
    });
  }

  if (els.btnImportSinglePanel && els.inputImportSinglePanel) {
    els.btnImportSinglePanel.addEventListener('click', () => {
      els.inputImportSinglePanel.click();
    });

    els.inputImportSinglePanel.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        if (file.size > 2 * 1024 * 1024) {
          throw new Error('Archivo demasiado grande.');
        }
        const parsed = JSON.parse(await file.text());
        if (!isPlainJsonObj(parsed) || hasUnsafeJsonKeys(parsed)) {
          throw new Error('Archivo no válido.');
        }

        const rawSlots = Array.isArray(parsed.slots)
          ? parsed.slots
          : Array.isArray(parsed.panel?.slots)
            ? parsed.panel.slots
            : null;

        if (!rawSlots || rawSlots.length === 0 || rawSlots.length > 504) {
          throw new Error('El archivo no contiene coordenadas de panel válidas.');
        }

        const cleanSlots = [];
        for (let i = 0; i < rawSlots.length; i++) {
          const s = rawSlots[i];
          if (!isPlainJsonObj(s)) throw new Error('Coordenada no válida.');
          const x = Number(s.x);
          const y = Number(s.y);
          if (!Number.isFinite(x) || !Number.isFinite(y)) {
            throw new Error('Coordenada no válida.');
          }
          cleanSlots.push({
            x: roundCoord(Math.max(0, Math.min(100, x))),
            y: roundCoord(Math.max(0, Math.min(100, y)))
          });
        }

        const disc = config.discipline;
        const fallbackName = file.name.replace(/\.json$/i, '').slice(0, 40) || getNextAutoName('Panel', getPanelsForDiscipline(disc));
        const rawName =
          typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name.trim().slice(0, 40)
            : typeof parsed.panel?.name === 'string' && parsed.panel.name.trim()
              ? parsed.panel.name.trim().slice(0, 40)
              : fallbackName;

        const rawMeta = isPlainJsonObj(parsed.panel) ? parsed.panel : parsed;
        const importedPanelMeta = {};

    if (disc === 'decimals') {
          const impDecLen = Number(rawMeta.decimalLength);
          if (Number.isInteger(impDecLen) && impDecLen >= 1 && impDecLen <= 200) {
            importedPanelMeta.decimalLength = impDecLen;
          }
          const impBlk = Number(rawMeta.decimalFreeBlockSize);
          if ([1, 2, 3].includes(impBlk)) {
            importedPanelMeta.decimalFreeBlockSize = impBlk;
          }
          const impDecRows = Number(rawMeta.decimalFreeRows);
          if ([1, 2, 3].includes(impDecRows)) {
            importedPanelMeta.decimalFreeRows = impDecRows;
          }
        } else if (disc === 'hex') {
          const impHexLen = Number(rawMeta.hexLength);
          if (Number.isInteger(impHexLen) && impHexLen >= 1 && impHexLen <= 200) {
            importedPanelMeta.hexLength = impHexLen;
          }
          const impHexBlk = Number(rawMeta.hexFreeBlockSize);
          if ([1, 2, 3].includes(impHexBlk)) {
            importedPanelMeta.hexFreeBlockSize = impHexBlk;
          }
          const impHexRows = Number(rawMeta.hexFreeRows);
          if ([1, 2, 3].includes(impHexRows)) {
            importedPanelMeta.hexFreeRows = impHexRows;
          }
        } else if (disc === 'cards') {
          const impCardCnt = Number(rawMeta.cardCount);
          if (Number.isInteger(impCardCnt) && impCardCnt >= 1 && impCardCnt <= 208) {
            importedPanelMeta.cardCount = impCardCnt;
          }
          const impCardGrp = Number(rawMeta.cardGrouping);
          if ([1, 2, 3, 4].includes(impCardGrp)) {
            importedPanelMeta.cardGrouping = impCardGrp;
          }
        } else if (disc === 'binaries') {
          const impBinCount = Number(rawMeta.binaryChainCount);
          if (Number.isInteger(impBinCount) && impBinCount >= 1 && impBinCount <= 80) {
            importedPanelMeta.binaryChainCount = impBinCount;
          }
        }

        const existing = getPanelsForDiscipline(disc).find(
          (p) => p.name.toLowerCase() === rawName.toLowerCase()
        );
        let savedId;
        let importedPanelRef;
        if (existing) {
          savedId = existing.id;
          existing.slots = cloneSlots(cleanSlots);
          Object.assign(existing, importedPanelMeta);
          importedPanelRef = existing;
        } else {
          if (panels.length >= 100) {
            throw new Error('Límite de 100 paneles alcanzado.');
          }
          savedId = `panel_${Date.now()}`;
          importedPanelRef = {
            id: savedId,
            name: rawName,
            discipline: disc,
            slots: cloneSlots(cleanSlots),
            ...importedPanelMeta
          };
          panels.push(importedPanelRef);
        }


    if (disc === 'decimals') {
          if ([1, 2, 3].includes(Number(importedPanelRef.decimalFreeBlockSize))) {
            config.decimalFreeBlockSize = Number(importedPanelRef.decimalFreeBlockSize);
            config.decimalCols = Number(importedPanelRef.decimalFreeBlockSize);
          }
          if ([1, 2, 3].includes(Number(importedPanelRef.decimalFreeRows))) {
            config.decimalFreeRows = Number(importedPanelRef.decimalFreeRows);
            config.decimalRows = Number(importedPanelRef.decimalFreeRows);
          }
          config.decimalLength = getPanelTargetCount(importedPanelRef, 'decimals');
          syncAllowedDigitsFromCurrentGroups();
        } else if (disc === 'hex') {
          if ([1, 2, 3].includes(Number(importedPanelRef.hexFreeBlockSize))) {
            config.hexFreeBlockSize = Number(importedPanelRef.hexFreeBlockSize);
            config.hexCols = Number(importedPanelRef.hexFreeBlockSize);
          }
          if ([1, 2, 3].includes(Number(importedPanelRef.hexFreeRows))) {
            config.hexFreeRows = Number(importedPanelRef.hexFreeRows);
            config.hexRows = Number(importedPanelRef.hexFreeRows);
          }
          config.hexLength = getPanelTargetCount(importedPanelRef, 'hex');
          syncAllowedHexFromGroups();
        } else if (disc === 'cards') {
          if ([1, 2, 3, 4].includes(Number(importedPanelRef.cardGrouping))) {
            config.cardGrouping = Number(importedPanelRef.cardGrouping);
          }
          config.cardCount = getPanelTargetCount(importedPanelRef, 'cards');
        } else if (disc === 'binaries') {
          config.binaryChainCount = getPanelTargetCount(importedPanelRef, 'binaries');
        }

        if (!config.freeDraftSlotsByDiscipline) {
          config.freeDraftSlotsByDiscipline = { decimals: null, binaries: null, hex: null };
        }
        config.freeDraftSlotsByDiscipline[disc] = cloneSlots(cleanSlots);
        config[getActivePanelIdKey()] = savedId;
        runtime.panelOverwriteMode = false;
        runtime.selectedSlots.clear();
        clearEditorHistory();

        await persistPanels();
        await persistConfig();
        showPanelsNote('');
        syncUI();
        renderPanelsPopover();
      } catch (err) {
        showPanelsNote(err?.message || 'Archivo .json de panel no válido.');
      } finally {
        els.inputImportSinglePanel.value = '';
      }
    });
  }

  // Reacopla todas las fichas a la cuadrícula vigente sin provocar solapamientos
  function resnapAllSlotsToGrid({ recordUndo = true } = {}) {
    if (!config.snapToGrid || runtime.phase !== 'EDITOR') {
      fitSlotBoxesToGrid();
      return;
    }
    fitSlotBoxesToGrid();
    const targetSlots = getEditorTargetSlots();
    const count = getSlotCountForCurrentConfig();
    const before = recordUndo ? captureEditorSnapshot() : null;
    let changed = false;
    const next = cloneSlots(targetSlots);
    const limit = Math.min(count, next.length);

    const cRect = els.layoutCanvas?.getBoundingClientRect();
    const canvasH = cRect?.height || 400;
    const { stepX, stepY } = getEditorGridSteps();
    const previewFs = getEditorPreviewFontSize();
    const minTextDyPct = Math.max(stepY, Math.ceil((((0.92 * previewFs) / canvasH) * 100) / stepY) * stepY);

    const items = [];
    for (let i = 0; i < limit; i++) {
      const node = els.layoutCanvas.querySelector(`.draggable-slot[data-slot-idx="${i}"]`);
      const half = getSlotHalfSizePct(node);
      const slotRows = getBinarySlotShape(next[i]).rows;
      items.push({
        idx: i,
        origX: next[i].x,
        origY: next[i].y,
        halfW: half.halfW,
        halfH: half.halfH,
        rows: slotRows
      });
    }

    // Procesar de arriba a abajo y de izquierda a derecha para evitar que dos filas cercanas colapsen al mismo renglón
    const ordered = [...items].sort((a, b) =>
      Math.abs(a.origY - b.origY) > 0.5 ? a.origY - b.origY : a.origX - b.origX
    );
    const placed = [];

    ordered.forEach((it) => {
      const snapped = snapSlotBoxToGrid(it.origX, it.origY, it.halfW, it.halfH);
      let nx = snapped.x;
      let ny = snapped.y;

      // Comprobar contra fichas ya colocadas que compartan columna y estuvieran separadas antes de ajustar
      for (let p = 0; p < placed.length; p++) {
        const prev = placed[p];
        const origDx = Math.abs(it.origX - prev.origX);
        const origDy = it.origY - prev.origY;
        const xOverlap = Math.abs(nx - prev.x) < (it.halfW + prev.halfW) * 0.75;
        const pairTextDy = Math.max(
          stepY,
          Math.ceil(((((prev.rows + it.rows) * 0.52 * previewFs) / canvasH) * 100) / stepY) * stepY
        );
        if (xOverlap && origDy > 0.5) {
          const safeMinDy = Math.max(minTextDyPct, pairTextDy);
          if (ny - prev.y < safeMinDy - 0.05) {
            const stepsNeeded = Math.ceil((prev.y + safeMinDy - ny) / stepY);
            ny = Math.min(96, ny + stepsNeeded * stepY);
          }
        } else if (Math.abs(ny - prev.y) < pairTextDy * 0.6 && origDx > 0.5) {
          const minDx = Math.max(stepX, Math.ceil((it.halfW + prev.halfW) / stepX) * stepX);
          if (Math.abs(nx - prev.x) < minDx - 0.05) {
            const dir = it.origX >= prev.origX ? 1 : -1;
            const targetX = prev.x + dir * minDx;
            const stepsX = Math.round((targetX - nx) / stepX);
            nx = Math.max(3, Math.min(97, nx + stepsX * stepX));
          }
        }
      }

      nx = roundCoord(nx);
      ny = roundCoord(ny);
      placed.push({ ...it, x: nx, y: ny });

      if (Math.abs(nx - next[it.idx].x) > 0.001 || Math.abs(ny - next[it.idx].y) > 0.001) {
        next[it.idx] = { ...next[it.idx], x: nx, y: ny };
        changed = true;
      }
    });

    if (changed) {
      if (recordUndo && before) pushEditorUndoSnapshot(before);
      setEditorTargetSlots(next, {
        markDirty: !runtime.editorEnteredFromStandard || runtime.editorDirty
      });
    }
    renderEditorCanvas();
  }

  if (els.editorTouchModeBtns && els.editorTouchModeBtns.length > 0) {
    els.editorTouchModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.touchMode === 'select' ? 'select' : 'move';
        runtime.editorTouchMode = nextMode;
        els.editorTouchModeBtns.forEach((b) =>
          b.classList.toggle('active', b.dataset.touchMode === nextMode)
        );
      });
    });
  }

  if (els.btnDpadLeft) {
    bindHoldStepperButton(els.btnDpadLeft, () => nudgeSelectedSlots(-1, 0, false));
  }
  if (els.btnDpadUp) {
    bindHoldStepperButton(els.btnDpadUp, () => nudgeSelectedSlots(0, -1, false));
  }
  if (els.btnDpadDown) {
    bindHoldStepperButton(els.btnDpadDown, () => nudgeSelectedSlots(0, 1, false));
  }
  if (els.btnDpadRight) {
    bindHoldStepperButton(els.btnDpadRight, () => nudgeSelectedSlots(1, 0, false));
  }

  if (els.btnSnapGrid) {
    els.btnSnapGrid.addEventListener('click', () => {
      blurEditorObstacleFocus();
      config.snapToGrid = !config.snapToGrid;
      updateSnapToggleButtonUI();
      persistConfig();
      resnapAllSlotsToGrid();
    });
  }

  if (els.selectGridStep) {
    els.selectGridStep.addEventListener('change', () => {
      const val = parseFloat(els.selectGridStep.value);
      config.gridSnapStep = VALID_GRID_STEPS.includes(val) ? val : DEFAULT_CONFIG.gridSnapStep;
      updateEditorGridVisuals();
      persistConfig();
      resnapAllSlotsToGrid();
      els.selectGridStep.blur();
    });
  }

  // Instantánea compacta (omite valores por defecto y disciplinas intactas) y validación defensiva
  async function buildFullBackupPayload() {
    saveCurrentIntoActiveTimeSlot(config.discipline);
    const casilleroData =
      typeof window.CasilleroManager.getExportData === 'function'
        ? window.CasilleroManager.getExportData()
        : typeof window.CasilleroManager.getData === 'function'
          ? window.CasilleroManager.getData()
          : await window.SpeedMemoryDB.get('casillero', null);
    const statsData =
      typeof window.StatsManager?.getData === 'function'
        ? window.StatsManager.getData()
        : await window.SpeedMemoryDB.get('stats', []);

    const payload = {
      schemaVersion: 2,
      config: compactConfigForExport(config)
    };

    if (Array.isArray(panels) && panels.length > 0) {
      payload.panels = structuredClone(panels);
    }

    const compactPresets = compactPresetsForExport(internalPresets);
    if (compactPresets) {
      payload.configPresets = compactPresets;
    }

    if (casilleroData) {
      payload.casillero = casilleroData;
    }

    if (Array.isArray(statsData) && statsData.length > 0) {
      payload.stats = statsData;
    }

    const casSrs = loadCasDrillSrs();
    if (casSrs && Object.keys(casSrs).length > 0) {
      payload.casilleroSrs = casSrs;
    }

    return payload;
  }

  function mergeStatsArrays(existing, incoming) {
    const byId = new Map();
    (Array.isArray(existing) ? existing : []).forEach((s) => {
      if (s && s.id) byId.set(s.id, s);
    });
    (Array.isArray(incoming) ? incoming : []).forEach((s) => {
      if (s && s.id && !byId.has(s.id)) byId.set(s.id, s);
    });
    return Array.from(byId.values())
      .sort((a, b) => a.ts - b.ts)
      .slice(-10000);
  }

  async function validateAndApplyPayload(parsed, options = {}) {
    if (!isPlainJsonObj(parsed) || hasUnsafeJsonKeys(parsed)) {
      throw new Error('Datos incompatibles o con estructura no válida.');
    }

    if (parsed.schemaVersion !== 2 || !isPlainJsonObj(parsed.config)) {
      throw new Error(
        'Copia de seguridad antigua o incompatible. No se ha modificado ningún dato.'
      );
    }

    if (
      (parsed.panels !== undefined && !Array.isArray(parsed.panels)) ||
      (parsed.configPresets !== undefined && !isPlainJsonObj(parsed.configPresets))
    ) {
      throw new Error('Estructura de copia incompleta o incompatible.');
    }

    // Validar estrictamente el casillero antes de tocar nada (si se omitió, restaura el casillero por defecto)
    let validatedCasillero = null;
    if (parsed.casillero !== undefined && parsed.casillero !== null) {
      if (typeof window.CasilleroManager.validateFullCasillero === 'function') {
        validatedCasillero = window.CasilleroManager.validateFullCasillero(parsed.casillero);
        if (!validatedCasillero) {
          throw new Error(
            'El casillero de esta copia pertenece a una versión antigua o incompatible. Operación cancelada.'
          );
        }
      }
    } else if (typeof window.CasilleroManager.createDefaultData === 'function') {
      validatedCasillero = window.CasilleroManager.createDefaultData();
    }

    // Validar estrictamente las estadísticas si vienen incluidas (se combinan sin borrar las locales)
    let mergedStats = null;
    if (parsed.stats !== undefined && parsed.stats !== null) {
      if (typeof window.StatsManager?.validateStatsPayload === 'function') {
        const validatedStats = window.StatsManager.validateStatsPayload(parsed.stats);
        if (!validatedStats) {
          throw new Error(
            'Las estadísticas de esta copia no tienen un formato válido. Operación cancelada.'
          );
        }
        const currentStats =
          typeof window.StatsManager.getData === 'function' ? window.StatsManager.getData() : [];
        mergedStats = mergeStatsArrays(currentStats, validatedStats);
      }
    }

    const nextConfig = mergeConfig(parsed.config);
    const nextPanels = mergePanels(parsed.panels);
    const nextPresets = mergeInternalPresets(parsed.configPresets);

    // Aplicar solo cuando todo ha pasado la validación
    config = nextConfig;
    panels = nextPanels;
    internalPresets = nextPresets;
    saveCurrentIntoActiveTimeSlot(config.discipline);
    reconcileSlotPresets();
    runtime.editorDirty = isFreeModeActive();
    runtime.editorEnteredFromStandard = false;
    runtime.editorStandardBaseline = null;
    runtime.presetOverwriteMode = false;
    runtime.renamingPresetId = null;

    const dbOpts = options?.silentDb ? { silent: true } : undefined;
    writeBootCache();
    await window.SpeedMemoryDB.set('config', config, dbOpts);
    await window.SpeedMemoryDB.set('panels', panels, dbOpts);
    await window.SpeedMemoryDB.set('configPresets', internalPresets, dbOpts);
    if (validatedCasillero) {
      await window.SpeedMemoryDB.set('casillero', validatedCasillero, dbOpts);
    }
    if (mergedStats) {
      await window.SpeedMemoryDB.set('stats', mergedStats, dbOpts);
    }

    if (parsed.casilleroSrs !== undefined && isPlainJsonObj(parsed.casilleroSrs) && !hasUnsafeJsonKeys(parsed.casilleroSrs)) {
      try {
        localStorage.setItem(CAS_DRILL_SRS_KEY, JSON.stringify(parsed.casilleroSrs));
      } catch {}
      await window.SpeedMemoryDB.set('casilleroSrs', parsed.casilleroSrs, dbOpts);
    }

    await window.CasilleroManager.reload();
    if (window.StatsManager && typeof window.StatsManager.reload === 'function') {
      await window.StatsManager.reload();
    }
    if (runtime.phase === 'EDITOR') {
      if (isFreeModeActive()) {
        renderEditor();
      } else {
        goToIdle();
      }
    }
    syncUI();
    writeBootCache();
    if (!els.presetsPopover.classList.contains('hidden')) {
      renderPresetsPopover();
    }
  }

  function applyTargetedDrill({ discipline, granularity, codes }) {
    if (!['decimals', 'binaries', 'hex', 'cards'].includes(discipline) || !Array.isArray(codes) || codes.length === 0) {
      return;
    }
    abortTrainingToIdle();

    if (discipline === 'cards') {
      const valid = sanitizeCardsSubset(codes, ALL_CARDS_52);
      if (valid !== null && valid.length === 0) return;
      config.discipline = 'cards';
      config.allowedCards = valid;
      config.mode = 'slow';
      persistConfig();
      goToIdle();
      const countShown = valid === null ? 52 : valid.length;
      showWarning(
        `Entrenamiento enfocado activo: ${countShown} ${countShown === 1 ? 'carta seleccionada' : 'cartas seleccionadas'} desde Estadísticas.`
      );
      return;
    }

    if (discipline === 'binaries') {
      const bits = [2, 3, 4].includes(Number(granularity)) ? Number(granularity) : getCurrentBinaryGroupSize() || 3;
      const binRegex = new RegExp(`^[01]{${bits}}$`);
      const validCodes = Array.from(new Set(codes.filter((c) => typeof c === 'string' && binRegex.test(c)))).sort();
      if (validCodes.length === 0) return;
      config.discipline = 'binaries';
      config.binaryCols = bits;
      config.binaryRows = 1;
      config.binaryGrouping = 'grid';
      config.allowedBinariesByBits[bits] = validCodes;
      config.mode = 'slow';
      persistConfig();
      goToIdle();
      showWarning(
        `Entrenamiento enfocado activo: ${validCodes.length} ${validCodes.length === 1 ? 'cadena seleccionada' : 'cadenas seleccionadas'} desde Estadísticas.`
      );
      return;
    }

    if (discipline === 'hex') {
      const size = [1, 2, 3].includes(Number(granularity)) ? Number(granularity) : 2;
      config.discipline = 'hex';
      if (size === 1) {
        const hexChars = sanitizeAllowedHex(codes);
        if (hexChars.length === 0) return;
        config.allowedHex = hexChars;
        config.allowedHexGroupsByKey = {};
        [1, 2, 3].forEach((sz) => {
          const allG = generateAllHexGroups(sz);
          const hSet = new Set(hexChars);
          const filtered = allG.filter((g) => g.split('').every((ch) => hSet.has(ch)));
          if (filtered.length < allG.length) {
            config.allowedHexGroupsByKey[`${sz}x1`] = filtered;
          }
        });
      } else {
        const hexRx = new RegExp(`^[0-9A-F]{${size}}$`);
        const validCodes = Array.from(
          new Set(codes.map((c) => String(c || '').trim().toUpperCase()).filter((c) => hexRx.test(c)))
        ).sort();
        if (validCodes.length === 0) return;
        config.hexCols = size;
        config.hexRows = 1;
        config.hexFreeBlockSize = size;
        config.hexFreeRows = 1;
        config.hexGrouping = 'grid';
        if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
        config.allowedHexGroupsByKey[`${size}x1`] = validCodes;
        syncAllowedHexFromGroups(size, 1);
      }
      config.mode = 'slow';
      persistConfig();
      goToIdle();
      showWarning(
        `Entrenamiento enfocado activo: ${codes.length} ${codes.length === 1 ? 'elemento seleccionado' : 'elementos seleccionados'} desde Estadísticas.`
      );
      return;
    }

    const size = [1, 2, 3].includes(Number(granularity)) ? Number(granularity) : 2;
    config.discipline = 'decimals';

    if (size === 1) {
      const digits = Array.from(
        new Set(codes.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 9))
      ).sort((a, b) => a - b);
      if (digits.length === 0) return;
      config.allowedDecimals = digits;
      VALID_GROUP_SIZES.forEach((sz) => {
        const allG = generateAllDecimalGroups(sz);
        const dSet = new Set(digits);
        const filtered = allG.filter((g) => g.split('').every((ch) => dSet.has(Number(ch))));
        config.allowedDecimalGroupsBySize[sz] = filtered.length === allG.length ? null : filtered;
      });
    } else {
      const validCodes = Array.from(
        new Set(codes.filter((c) => typeof c === 'string' && c.length === size && /^\d+$/.test(c)))
      ).sort();
      if (validCodes.length === 0) return;
      config.decimalCols = size;
      config.decimalRows = 1;
      if (config.decimalGrouping === 'free') {
        config.decimalFreeBlockSize = size;
        config.decimalFreeRows = 1;
      } else {
        config.decimalGrouping = String(size);
      }
      config.allowedDecimalGroupsBySize[size] = validCodes;
      syncAllowedDigitsFromCurrentGroups();
    }

    config.mode = 'slow';
    persistConfig();
    goToIdle();
    showWarning(
      `Entrenamiento enfocado activo: ${codes.length} ${codes.length === 1 ? 'elemento seleccionado' : 'elementos seleccionados'} desde Estadísticas.`
    );
  }

  // Exportar / Importar copia completa (config + perfiles de tiempo + miniperfiles + paneles + casillero + estadísticas)
  els.btnExportDb.addEventListener('click', async () => {
    closeDesktopMenu();
    saveCurrentIntoActiveTimeSlot(config.discipline);
    await persistConfig();
    await persistPanels();
    await persistInternalPresets();

    const payload = await buildFullBackupPayload();
    const fullBackup = {
      type: 'speed-memory-backup',
      schemaVersion: payload.schemaVersion,
      exportedAt: new Date().toISOString(),
      config: payload.config
    };
    if (payload.panels) fullBackup.panels = payload.panels;
    if (payload.configPresets) fullBackup.configPresets = payload.configPresets;
    if (payload.casillero) fullBackup.casillero = payload.casillero;
    if (payload.stats) fullBackup.stats = payload.stats;

    const json = JSON.stringify(fullBackup, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `speed-memory-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  els.btnImportDb.addEventListener('click', () => {
    closeDesktopMenu();
    els.inputImportDb.click();
  });
  els.inputImportDb.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) {
        throw new Error('Archivo demasiado grande (máximo 20 MB).');
      }

      const text = await file.text();
      const parsed = JSON.parse(text);

      await validateAndApplyPayload(parsed);
      showWarning('');
    } catch (err) {
      showWarning(
        err?.message || 'No se pudo importar el archivo. Verifica que sea una copia compatible.'
      );
    } finally {
      els.inputImportDb.value = '';
    }
  });

  // Ejecución y vista previa
  if (els.btnTogglePreview) {
    els.btnTogglePreview.addEventListener('click', () => {
      config.showPreview = !config.showPreview;
      els.btnTogglePreview.blur();
      persistConfig();
      renderIdlePreview();
    });
  }

  els.btnStart.addEventListener('click', startRound);
  window.addEventListener('speed-memory-casillero-updated', () => {
    if (config.discipline === 'binaries') {
      renderBinaryPool();
    } else if (config.discipline === 'hex') {
      renderHexPool();
    } else if (config.discipline === 'cards') {
      renderCardsSidebarPool();
    }
    if (runtime.phase === 'GROUPS') {
      renderGroupsView();
    }
    if (runtime.phase === 'CAS_DRILL' && runtime.casDrill?.stage === 'REVEAL') {
      const d = runtime.casDrill;
      d.stage = 'STIMULUS';
      revealCasilleroDrill();
    }
    if (runtime.phase === 'RECALL') {
      applyMobileRecallInputMode();
    }
  });
  els.btnCancelSlow.addEventListener('click', abortTrainingToIdle);
  els.btnSubmitSlow.addEventListener('click', submitSlowAnswer);
  if (els.btnReviewResult) {
    els.btnReviewResult.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleResultReviewMode();
    });
  }
  if (els.views.RESULT) {
    els.views.RESULT.addEventListener('click', (e) => {
      if (runtime.phase !== 'RESULT' || !isMobileViewport()) return;
      if (e.target && e.target.closest('button, a, input, select')) return;
      toggleResultReviewMode();
    });
  }
  els.btnNextRound.addEventListener('click', startRound);
  els.answerInput.addEventListener('input', sanitizeAnswerInput);

  // Teclado numérico integrado en móvil (Modo Lento)
  els.mobileNumpadDigitBtns.forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || btn.disabled) return;
      e.preventDefault();
      appendRecallDigit(btn.dataset.digit);
    });
    btn.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !btn.disabled) {
        e.preventDefault();
        appendRecallDigit(btn.dataset.digit);
      }
    });
  });

  if (els.btnMobileBackspace) {
    bindHoldStepperButton(els.btnMobileBackspace, backspaceRecallDigit);
  }
  if (els.btnMobileBackspaceRow) {
    bindHoldStepperButton(els.btnMobileBackspaceRow, backspaceRecallDigit);
  }

  const openMobileSystemKeyboard = () => {
    if (runtime.phase !== 'RECALL') return;
    runtime.mobileUseSystemKeyboard = true;
    applyMobileRecallInputMode({ focusSystemKeyboard: true });
  };
  if (els.btnMobileOpenKeyboard) {
    els.btnMobileOpenKeyboard.addEventListener('click', openMobileSystemKeyboard);
  }
  if (els.btnMobileOpenKeyboardRow) {
    els.btnMobileOpenKeyboardRow.addEventListener('click', openMobileSystemKeyboard);
  }

  function hasOpenBackClosableState() {
    if (window.CloudSync?.isModalOpen?.()) return true;
    if (window.StatsManager?.isOpen?.()) return true;
    if (window.CasilleroManager?.isOpen?.()) return true;
    if (els.desktopMenuPopover && !els.desktopMenuPopover.classList.contains('hidden')) return true;
    if (!els.editorContextMenu.classList.contains('hidden')) return true;
    if (!els.hotkeysConfigBody.classList.contains('hidden')) return true;
    if (!els.decGroupsPopover.classList.contains('hidden')) return true;
    if (els.binGroupsPopover && !els.binGroupsPopover.classList.contains('hidden')) return true;
    if (els.hexGroupsPopover && !els.hexGroupsPopover.classList.contains('hidden')) return true;
    if (!els.presetsPopover.classList.contains('hidden')) return true;
    if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden')) return true;
    if (hasOpenMobileDrawer()) return true;
    if (runtime.phase !== 'IDLE') return true;
    if (runtime.zenPinned) return true;
    return false;
  }

  function handleMobileBackAction() {
    if (window.CloudSync?.isModalOpen?.()) {
      window.CloudSync.closeModal();
      return;
    }
    if (window.StatsManager?.isOpen?.()) {
      if (typeof window.StatsManager.handleEscape === 'function') {
        window.StatsManager.handleEscape();
      } else {
        window.StatsManager.close();
      }
      return;
    }
    if (window.CasilleroManager?.isOpen?.()) {
      if (typeof window.CasilleroManager.handleEscape === 'function') {
        window.CasilleroManager.handleEscape();
      } else {
        window.CasilleroManager.close();
      }
      return;
    }
    if (els.desktopMenuPopover && !els.desktopMenuPopover.classList.contains('hidden')) {
      closeDesktopMenu();
      return;
    }
    if (!els.editorContextMenu.classList.contains('hidden')) {
      hideEditorContextMenu();
      return;
    }
    if (!els.hotkeysConfigBody.classList.contains('hidden')) {
      closeHotkeysPopover();
      return;
    }
    if (!els.decGroupsPopover.classList.contains('hidden')) {
      closeDecGroupsPopover();
      return;
    }
    if (els.binGroupsPopover && !els.binGroupsPopover.classList.contains('hidden')) {
      closeBinGroupsPopover();
      return;
    }
    if (els.hexGroupsPopover && !els.hexGroupsPopover.classList.contains('hidden')) {
      closeHexGroupsPopover();
      return;
    }
    if (!els.presetsPopover.classList.contains('hidden')) {
      if (runtime.presetOverwriteMode) exitPresetOverwriteMode();
      else closePresetsPopover();
      return;
    }
    if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden')) {
      if (runtime.panelOverwriteMode) exitPanelOverwriteMode();
      else closePanelsPopover();
      return;
    }
    if (hasOpenMobileDrawer()) {
      closeMobileDrawers();
      return;
    }
    if (runtime.phase === 'GROUPS') {
      if (runtime.groupsViewSearch.length > 0) {
        runtime.groupsViewSearch = '';
        runtime.groupsViewRenderLimit = 256;
        if (els.inputGroupsSearch) els.inputGroupsSearch.value = '';
        renderGroupsView();
      } else {
        goToIdle();
      }
      return;
    }
    if (runtime.phase === 'EDITOR') {
      if (runtime.editorReorderState) {
        exitEditorReorderMode();
      } else if (runtime.selectedSlots.size > 0) {
        runtime.selectedSlots.clear();
        updateSelectionVisuals();
      } else {
        goToIdle();
      }
      return;
    }
    if (isTrainingPhase()) {
      abortTrainingToIdle();
      return;
    }
    if (runtime.phase !== 'IDLE') {
      goToIdle();
      return;
    }
    if (runtime.zenPinned) {
      runtime.zenPinned = false;
      updateZenState();
      renderIdlePreview();
    }
  }

  function syncMobileBackGuard() {
    if (isMobileViewport() && hasOpenBackClosableState()) {
      if (!runtime.backGuardActive) {
        try {
          history.pushState({ smBackGuard: true }, '');
          runtime.backGuardActive = true;
        } catch {}
      }
    } else if (runtime.backGuardActive && history.state?.smBackGuard) {
      runtime.suppressBackGuardPop = true;
      runtime.backGuardActive = false;
      try {
        history.back();
      } catch {
        runtime.suppressBackGuardPop = false;
      }
    }
  }

  window.addEventListener('popstate', () => {
    runtime.backGuardActive = false;
    if (runtime.suppressBackGuardPop) {
      runtime.suppressBackGuardPop = false;
      return;
    }
    if (hasOpenBackClosableState()) {
      handleMobileBackAction();
      if (hasOpenBackClosableState() && isMobileViewport()) {
        try {
          history.pushState({ smBackGuard: true }, '');
          runtime.backGuardActive = true;
        } catch {}
      }
    }
  });

  document.addEventListener('click', () => {
    if (isMobileViewport()) {
      setTimeout(syncMobileBackGuard, 0);
    }
  });
  window.addEventListener('speed-memory-casillero-updated', () => {
    if (isMobileViewport()) {
      setTimeout(syncMobileBackGuard, 0);
    }
  });

  if (els.btnMobileShowNumpad) {
    els.btnMobileShowNumpad.addEventListener('click', () => {
      if (runtime.phase !== 'RECALL') return;
      runtime.mobileUseSystemKeyboard = false;
      applyMobileRecallInputMode();
    });
  }

  els.binInputModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (runtime.phase !== 'RECALL') return;
      const nextMode = btn.dataset.binInputMode === 'casillero' ? 'casillero' : 'bits';
      if (runtime.binaryRecallInputMode === nextMode) return;
      runtime.binaryRecallInputMode = nextMode;
      runtime.recallPending = null;
      applyMobileRecallInputMode();
      if (!isMobileViewport() && runtime.recallUsingSlotMode && runtime.recallSlotInputs.length > 0) {
        focusRecallSlot(runtime.mobileActiveSlotIdx || 0, 'end');
      }
    });
  });

  // --- ATAJOS DE TECLADO GLOBALES (KEYDOWN + KEYUP) ---
  window.addEventListener('blur', () => {
    runtime.startKeyArmed = false;
  });

  window.addEventListener('keydown', (e) => {
    const normKey = normalizeEventKey(e);
    const hk = config.hotkeys;

    // 1. Modo captura de nuevo atajo
    if (runtime.capturingHotkey) {
      e.preventDefault();
      e.stopPropagation();
      abortTrainingToIdle();
      config.hotkeys[runtime.capturingHotkey] = normKey;
      runtime.capturingHotkey = null;
      runtime.startKeyArmed = false;
      persistConfig();
      renderHotkeySettings();
      syncHotkeyLabels();
      return;
    }

    // 2. Modal de Cuenta abierto
    if (window.CloudSync && typeof window.CloudSync.isModalOpen === 'function' && window.CloudSync.isModalOpen()) {
      if (normKey === hk.cancel || e.key === 'Escape') {
        e.preventDefault();
        window.CloudSync.closeModal();
      }
      return;
    }

    // 2b. Modal de Estadísticas abierto
    if (window.StatsManager && typeof window.StatsManager.isOpen === 'function' && window.StatsManager.isOpen()) {
      if (normKey === hk.cancel || e.key === 'Escape') {
        e.preventDefault();
        if (typeof window.StatsManager.handleEscape === 'function') {
          window.StatsManager.handleEscape();
        } else {
          window.StatsManager.close();
        }
      } else if (!e.repeat && normKey === (hk.stats || 'e')) {
        const ae = document.activeElement;
        const tag = ae?.tagName;
        const typing =
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          ae?.isContentEditable ||
          (tag === 'INPUT' &&
            !['range', 'checkbox', 'radio', 'button', 'submit', 'file'].includes(ae.type));
        if (!typing) {
          e.preventDefault();
          window.StatsManager.close();
        }
      }
      return;
    }

    // 2b. Modal de Casillero abierto
    if (window.CasilleroManager.isOpen()) {
      if (normKey === hk.cancel || e.key === 'Escape') {
        e.preventDefault();
        if (typeof window.CasilleroManager.handleEscape === 'function') {
          window.CasilleroManager.handleEscape();
        } else {
          window.CasilleroManager.close();
        }
      } else if (!e.repeat && normKey === hk.casillero) {
        const ae = document.activeElement;
        const tag = ae?.tagName;
        const typing =
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          ae?.isContentEditable ||
          (tag === 'INPUT' &&
            !['range', 'checkbox', 'radio', 'button', 'submit', 'file'].includes(ae.type));
        if (!typing) {
          e.preventDefault();
          window.CasilleroManager.close();
        }
      }
      return;
    }

    const activeEl = document.activeElement;
    const activeTag = activeEl?.tagName;
    const isTypingInOtherInput =
      activeTag === 'TEXTAREA' ||
      (activeTag === 'INPUT' &&
        !['range', 'checkbox', 'radio', 'button', 'submit', 'file'].includes(activeEl.type) &&
        activeEl.id !== 'answer-input' &&
        !activeEl.classList.contains('recall-slot-input'));

    if (runtime.startKeyArmed && normKey !== hk.start) {
      runtime.startKeyArmed = false;
    }

    // 3. Cancelar / Volver
    if (normKey === hk.cancel) {
      if (e.repeat) return;
      if (els.desktopMenuPopover && !els.desktopMenuPopover.classList.contains('hidden')) {
        e.preventDefault();
        closeDesktopMenu();
        return;
      }
      if (!els.editorContextMenu.classList.contains('hidden')) {
        e.preventDefault();
        hideEditorContextMenu();
        return;
      }
      if (!els.hotkeysConfigBody.classList.contains('hidden')) {
        e.preventDefault();
        closeHotkeysPopover();
        return;
      }
      if (!els.decGroupsPopover.classList.contains('hidden')) {
        e.preventDefault();
        closeDecGroupsPopover();
        return;
      }
      if (els.binGroupsPopover && !els.binGroupsPopover.classList.contains('hidden')) {
        e.preventDefault();
        closeBinGroupsPopover();
        return;
      }
      if (els.hexGroupsPopover && !els.hexGroupsPopover.classList.contains('hidden')) {
        e.preventDefault();
        closeHexGroupsPopover();
        return;
      }
      if (!els.presetsPopover.classList.contains('hidden')) {
        e.preventDefault();
        if (runtime.presetOverwriteMode) {
          exitPresetOverwriteMode();
        } else {
          closePresetsPopover();
        }
        return;
      }
      if (els.panelsPopover && !els.panelsPopover.classList.contains('hidden')) {
        e.preventDefault();
        if (runtime.panelOverwriteMode) {
          exitPanelOverwriteMode();
        } else {
          closePanelsPopover();
        }
        return;
      }
      if (hasOpenMobileDrawer()) {
        e.preventDefault();
        closeMobileDrawers();
        return;
      }
      if (runtime.phase === 'EDITOR' && runtime.editorReorderState) {
        e.preventDefault();
        exitEditorReorderMode();
        return;
      }
      if (runtime.phase === 'EDITOR' && runtime.selectedSlots.size > 0) {
        e.preventDefault();
        runtime.selectedSlots.clear();
        updateSelectionVisuals();
        return;
      }
      if (runtime.phase === 'GROUPS') {
        e.preventDefault();
        if (runtime.groupsViewSearch.length > 0) {
          runtime.groupsViewSearch = '';
          runtime.groupsViewRenderLimit = 256;
          if (els.inputGroupsSearch) els.inputGroupsSearch.value = '';
          renderGroupsView();
        } else {
          goToIdle();
        }
        return;
      }
      if (config.discipline === 'cards' && runtime.phase === 'RECALL') {
        if (els.cardsCasInput && els.cardsCasInput.value.length > 0) {
          e.preventDefault();
          els.cardsCasInput.value = '';
          renderCardsCasMatches();
          return;
        }
        if (runtime.cardRecallPendingRank) {
          e.preventDefault();
          runtime.cardRecallPendingRank = null;
          renderCardsRecallUI();
          return;
        }
      }
      if (isTrainingPhase()) {
        e.preventDefault();
        abortTrainingToIdle();
        return;
      }
      if (runtime.phase !== 'IDLE') {
        e.preventDefault();
        goToIdle();
        return;
      }
      if (runtime.zenPinned) {
        e.preventDefault();
        runtime.zenPinned = false;
        updateZenState();
        renderIdlePreview();
      }
      return;
    }

    // 4. Dentro del editor de panel libre
    if (runtime.phase === 'EDITOR') {
      if (isTypingInOtherInput) return;

      const keyLower = e.key.toLowerCase();

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && normKey === (hk.panel || 'p')) {
        e.preventDefault();
        goToIdle();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (keyLower === 'c' || e.code === 'KeyC') {
          if (runtime.selectedSlots.size > 0) {
            e.preventDefault();
            copySelectedSlots();
          }
          return;
        }
        if (keyLower === 'v' || e.code === 'KeyV') {
          if (runtime.editorClipboard && runtime.editorClipboard.length > 0) {
            e.preventDefault();
            pasteClipboardSlots(null);
          }
          return;
        }
        if (keyLower === 'z' || e.code === 'KeyZ') {
          e.preventDefault();
          if (e.shiftKey) redoEditor();
          else undoEditor();
          return;
        }
        if (keyLower === 'y' || e.code === 'KeyY') {
          e.preventDefault();
          redoEditor();
          return;
        }
        if (keyLower === 'a' || e.code === 'KeyA') {
          e.preventDefault();
          const count = getSlotCountForCurrentConfig();
          runtime.selectedSlots = new Set(Array.from({ length: count }, (_, i) => i));
          updateSelectionVisuals();
          return;
        }
        if (e.key === '0') {
          e.preventDefault();
          applyEditorZoom(1);
          return;
        }
        return;
      }

      if (e.key === 'Delete') {
        if (runtime.selectedSlots.size > 0) {
          e.preventDefault();
          deleteSelectedSlots();
        }
        return;
      }

      if (!e.repeat && normKey === hk.casillero) {
        e.preventDefault();
        openCasilleroFromAnyPhase();
        return;
      }
      if (!e.repeat && normKey === hk.history) {
        e.preventDefault();
        toggleHistoryView();
        return;
      }

      const fine = e.shiftKey;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeSelectedSlots(-1, 0, fine);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeSelectedSlots(1, 0, fine);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeSelectedSlots(0, -1, fine);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeSelectedSlots(0, 1, fine);
      }
      return;
    }

    if (e.repeat) return;

    // 4b. Dentro del panel de agrupaciones permitidas
    if (runtime.phase === 'GROUPS') {
      if (isTypingInOtherInput) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (normKey === (hk.groups || 'a')) {
        e.preventDefault();
        closeGroupsView();
      } else if (normKey === hk.casillero) {
        e.preventDefault();
        openCasilleroFromAnyPhase();
      } else if (normKey === (hk.stats || 'e')) {
        e.preventDefault();
        openStatsFromAnyPhase();
      }
      return;
    }

    // 5. Durante un intento en curso (PREWAIT, MEMORIZE, RECALL)
    if (isTrainingPhase()) {
      if (e.defaultPrevented) return;
      if (
        (runtime.phase === 'PREWAIT' || runtime.phase === 'MEMORIZE') &&
        (normKey === hk.start || e.code === 'Space')
      ) {
        e.preventDefault();
        runtime.startKeyArmed = false;
        abortTrainingToIdle();
        return;
      }
      if (runtime.phase === 'RECALL' && (normKey === hk.submit || e.code === 'Space')) {
        e.preventDefault();
        submitSlowAnswer();
        return;
      }
      if (runtime.phase === 'RECALL' && config.discipline === 'cards') {
        if (document.activeElement?.tagName === 'INPUT') return;
        if (runtime.cardRecallActiveInput === 'casillero') return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const kUp = e.key.toUpperCase();
        if (e.key === 'Backspace') {
          e.preventDefault();
          handleCardRecallUndo();
          return;
        }
        const suitKeys = getCardSuitKeyMap();
        if (runtime.cardRecallPendingRank) {
          const matchedSuit = CARD_SUIT_IDS.find((sid) => suitKeys[sid] === kUp);
          if (matchedSuit) {
            e.preventDefault();
            handleCardRecallSuit(matchedSuit);
            return;
          }
        }
        if (kUp === '1') {
          e.preventDefault();
          handleCardRecallRank('A');
          return;
        }
        if (/^[2-9]$/.test(kUp)) {
          e.preventDefault();
          handleCardRecallRank(kUp);
          return;
        }
        if (kUp === '0') {
          e.preventDefault();
          handleCardRecallRank('10');
          return;
        }
        if (kUp === 'J' || kUp === 'Q' || kUp === 'K') {
          e.preventDefault();
          handleCardRecallRank(kUp);
          return;
        }
        const fallbackSuit = CARD_SUIT_IDS.find((sid) => suitKeys[sid] === kUp);
        if (fallbackSuit) {
          e.preventDefault();
          handleCardRecallSuit(fallbackSuit);
          return;
        }
      }
      if (normKey === hk.zen) {
        e.preventDefault();
        toggleZenPinned();
        return;
      }
      if (normKey === hk.casillero) {
        e.preventDefault();
        openCasilleroFromAnyPhase();
        return;
      }
      return;
    }

    // 5b. Durante el modo flash de reconocimiento del casillero
    if (runtime.phase === 'CAS_DRILL') {
      if (isTypingInOtherInput) return;
      if (normKey === hk.start || e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (runtime.casDrill?.stage === 'STIMULUS') {
          revealCasilleroDrill();
        } else {
          advanceCasilleroDrill(false);
        }
        return;
      }
      if (normKey === (hk.casFail || 'x') && runtime.casDrill?.stage === 'REVEAL') {
        e.preventDefault();
        advanceCasilleroDrill(true);
        return;
      }
      if (normKey === hk.casillero) {
        e.preventDefault();
        openCasilleroFromAnyPhase();
      } else if (normKey === (hk.stats || 'e')) {
        e.preventDefault();
        openStatsFromAnyPhase();
      } else if (normKey === (hk.groups || 'a')) {
        e.preventDefault();
        openGroupsView();
      } else if (normKey === hk.history) {
        e.preventDefault();
        toggleHistoryView();
      }
      return;
    }

    // 6. Pantallas de espera / resultado / historial
    if (runtime.phase === 'IDLE' || runtime.phase === 'RESULT' || runtime.phase === 'HISTORY') {
      if (isTypingInOtherInput) return;

      if (normKey === hk.start) {
        if (normKey === 'space') e.preventDefault();
        if (config.startTrigger === 'keydown') {
          e.preventDefault();
          startRound();
        } else {
          runtime.startKeyArmed = true;
        }
        return;
      }

      if (runtime.phase === 'RESULT' && e.key === 'Enter') {
        e.preventDefault();
        startRound();
        return;
      }

      if (runtime.phase === 'RESULT' && normKey === (hk.review || 'r')) {
        e.preventDefault();
        toggleResultReviewMode();
        return;
      }

      if (normKey === hk.zen) {
        e.preventDefault();
        toggleZenPinned();
      } else if (normKey === (hk.panel || 'p')) {
        if (config.mode !== 'casillero') {
          e.preventDefault();
          const btn =
            config.discipline === 'decimals'
              ? els.btnOpenDecEditor
              : config.discipline === 'hex'
                ? els.btnOpenHexEditor
                : config.discipline === 'cards'
                  ? els.btnOpenCardsEditor
                  : els.btnOpenBinEditor;
          if (btn) btn.click();
        }
      } else if (normKey === (hk.groups || 'a')) {
        e.preventDefault();
        toggleGroupsView();
      } else if (normKey === hk.casillero) {
        e.preventDefault();
        openCasilleroFromAnyPhase();
      } else if (normKey === (hk.stats || 'e')) {
        e.preventDefault();
        openStatsFromAnyPhase();
      } else if (normKey === hk.history) {
        if (config.mode === 'fast' || config.mode === 'casillero') {
          e.preventDefault();
          toggleHistoryView();
        }
      } else if (normKey === hk.time1) {
        e.preventDefault();
        switchTimeSlot('1');
      } else if (normKey === hk.time4) {
        e.preventDefault();
        switchTimeSlot('4');
      } else if (e.key === '+' || e.key === 'ArrowUp') {
        e.preventDefault();
        changeActiveDisciplineCount(1);
      } else if (e.key === '-' || e.key === 'ArrowDown') {
        e.preventDefault();
        changeActiveDisciplineCount(-1);
      }
    }
  });

  if (els.casDrillCard) {
    els.casDrillCard.addEventListener('click', () => {
      if (runtime.phase !== 'CAS_DRILL') return;
      if (runtime.casDrill?.stage === 'STIMULUS') {
        revealCasilleroDrill();
      } else {
        advanceCasilleroDrill(false);
      }
    });
  }
  if (els.btnCasDrillFail) {
    els.btnCasDrillFail.addEventListener('click', (e) => {
      e.stopPropagation();
      advanceCasilleroDrill(true);
    });
  }
  if (els.btnCasDrillNext) {
    els.btnCasDrillNext.addEventListener('click', (e) => {
      e.stopPropagation();
      advanceCasilleroDrill(false);
    });
  }
  if (els.btnCasDrillExit) {
    els.btnCasDrillExit.addEventListener('click', () => {
      goToIdle();
    });
  }

  window.addEventListener('keyup', (e) => {
    if (config.startTrigger !== 'keyup' || !runtime.startKeyArmed) return;
    if (
      runtime.capturingHotkey ||
      window.CasilleroManager.isOpen() ||
      (window.StatsManager && typeof window.StatsManager.isOpen === 'function' && window.StatsManager.isOpen()) ||
      (window.CloudSync && typeof window.CloudSync.isModalOpen === 'function' && window.CloudSync.isModalOpen())
    ) {
      runtime.startKeyArmed = false;
      return;
    }

    const normKey = normalizeEventKey(e);
    if (normKey !== config.hotkeys.start) return;

    runtime.startKeyArmed = false;

    if (runtime.phase === 'IDLE' || runtime.phase === 'RESULT' || runtime.phase === 'HISTORY') {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'SELECT') return;
      e.preventDefault();
      startRound();
    }
  });

  // --- INICIALIZACIÓN ---
  initCanvasMarquee();
  initEditorZoom();
  initZenFocalMark();

  const hydratedFromCache = hydrateFromBootCacheSync();

  function hasMeaningfulLocalData() {
    if (panels.length > 0) return true;
    if (
      (internalPresets.decimals?.length || 0) > 0 ||
      (internalPresets.binaries?.length || 0) > 0 ||
      (internalPresets.hex?.length || 0) > 0
    ) {
      return true;
    }
    if ((window.StatsManager?.getData?.()?.length || 0) > 0) {
      return true;
    }
    const cas = typeof window.CasilleroManager?.getData === 'function'
      ? window.CasilleroManager.getData()
      : null;
    if (cas && cas.customDigits && Object.keys(cas.customDigits).length > 0) {
      return true;
    }
    if (Object.keys(loadCasDrillSrs()).length > 0) {
      return true;
    }
    return false;
  }

  function startCasilleroDrillForCodes({ discipline, format, codes }) {
    if (!['decimals', 'binaries', 'hex', 'cards'].includes(discipline) || !Array.isArray(codes) || codes.length === 0) {
      return;
    }
    abortTrainingToIdle();
    config.discipline = discipline;
    config.mode = 'casillero';

    if (discipline === 'cards') {
      const fmt = String(format || 'cards52');
      if (fmt === 'ranks13') {
        config.cardStudyTarget = 'ranks';
        config.cardRankUnitSize = 1;
        config.allowedCardRanks = sanitizeCardsSubset(codes, CARD_RANKS);
      } else if (fmt === 'ranks169') {
        config.cardStudyTarget = 'ranks';
        config.cardRankUnitSize = 2;
        config.allowedCardRankPairs = sanitizeCardsSubset(codes, ALL_CARD_RANK_PAIRS);
      } else if (fmt === 'suits4') {
        config.cardStudyTarget = 'suits';
        config.cardSuitUnitSize = 1;
        config.allowedCardSuits = sanitizeCardsSubset(codes, CARD_SUIT_IDS);
      } else if (fmt === 'suits16') {
        config.cardStudyTarget = 'suits';
        config.cardSuitUnitSize = 2;
        config.allowedCardSuitPairs = sanitizeCardsSubset(codes, ALL_CARD_SUIT_PAIRS);
      } else if (fmt === 'suits64') {
        config.cardStudyTarget = 'suits';
        config.cardSuitUnitSize = 3;
        config.allowedCardSuitTriples = sanitizeCardsSubset(codes, ALL_CARD_SUIT_TRIPLES);
      } else if (fmt === 'suits256') {
        config.cardStudyTarget = 'suits';
        config.cardSuitUnitSize = 4;
        config.allowedCardSuitQuads = sanitizeCardsSubset(codes, ALL_CARD_SUIT_QUADS);
      } else {
        config.cardStudyTarget = 'cards';
        config.allowedCards = sanitizeCardsSubset(codes, ALL_CARDS_52);
      }
      persistConfig();
      syncUI();
      goToIdle();
      return;
    }

    if (discipline === 'binaries') {
      const m = /^([1-4])x([1-3])$/.exec(String(format || ''));
      const cols = m ? Number(m[1]) : getCurrentBinaryGroupSize();
      const rows = m ? Number(m[2]) : getCurrentBinaryRows();
      config.binaryCols = cols;
      config.binaryRows = rows;
      config.binaryGrouping = 'grid';
      if (rows > 1) {
        const key = getBinaryGroupPoolKey(cols, rows);
        const valid = sanitizeBinaryListForBits(codes, cols * rows);
        if (valid.length > 0) {
          if (!config.allowedBinaryGroupsByBits) config.allowedBinaryGroupsByBits = {};
          config.allowedBinaryGroupsByBits[key] = valid;
          syncAllowedBinaryChainsFromGroups(cols, rows);
        }
      } else {
        const valid = sanitizeBinaryListForBits(codes, cols);
        if (valid.length > 0) {
          config.allowedBinariesByBits[cols] = valid;
        }
      }
    } else if (discipline === 'hex') {
      const m = /^([1-3])x([1-3])$/.exec(String(format || ''));
      const legacyCols = [1, 2, 3].includes(Number(format)) ? Number(format) : null;
      const cols = m ? Number(m[1]) : legacyCols || getCurrentHexGroupSize();
      const rows = m ? Number(m[2]) : 1;
      config.hexCols = cols;
      config.hexRows = rows;
      config.hexGrouping = 'grid';
      if (cols * rows <= 3) {
        const totalLen = cols * rows;
        if (totalLen === 1) {
          const valid = sanitizeAllowedHex(codes);
          if (valid.length > 0) {
            config.allowedHex = valid;
            if (config.allowedHexGroupsByKey) delete config.allowedHexGroupsByKey['1x1'];
          }
        } else {
          const valid = sanitizeHexGroupsForSize(codes, totalLen);
          if (valid && valid.length > 0) {
            if (!config.allowedHexGroupsByKey) config.allowedHexGroupsByKey = {};
            config.allowedHexGroupsByKey[getHexGroupPoolKey(cols, rows)] = valid;
            syncAllowedHexFromGroups(cols, rows);
          }
        }
      }
    } else {
      const m = /^([1-3])x([1-3])$/.exec(String(format || ''));
      const legacySize = [1, 2, 3].includes(Number(format)) ? Number(format) : null;
      const cols = m ? Number(m[1]) : legacySize || getCurrentDecimalGroupSize();
      const rows = m ? Number(m[2]) : 1;
      config.decimalCols = cols;
      config.decimalRows = rows;
      config.decimalGrouping = String(cols);
      if (cols * rows <= 3) {
        const totalLen = cols * rows;
        if (totalLen === 1) {
          const valid = sanitizeAllowedDecimals(codes.map(Number));
          if (valid.length > 0) config.allowedDecimals = valid;
        } else {
          const valid = sanitizeDecimalGroupsForSize(codes, totalLen);
          if (valid && valid.length > 0) {
            setCustomDecimalGroupPool(cols, rows, valid);
            syncAllowedDigitsFromCurrentGroups();
          }
        }
      }
    }

    persistConfig();
    syncUI();
    goToIdle();
  }

  // Puente público consumido por js/cloud.js y js/stats.js
  window.SpeedMemoryApp = {
    buildFullSyncPayload: buildFullBackupPayload,
    validateAndApplyPayload,
    hasMeaningfulLocalData,
    applyTargetedDrill,
    startCasilleroDrillForCodes,
    matchesCasilleroStatsSearch,
    isCasilleroStatsCodeActive,
    closeMobileDrawers,
    syncMobileBackGuard,
    getCardColorMode: () => (Number(config.cardColorMode) === 2 ? 2 : 4)
  };

  async function init() {
    try {
      await window.SpeedMemoryDB.init();
      await window.CasilleroManager.init();
      if (window.StatsManager && typeof window.StatsManager.init === 'function') {
        await window.StatsManager.init();
      }
      const savedConfig = await window.SpeedMemoryDB.get('config', null);
      const savedPanels = await window.SpeedMemoryDB.get('panels', null);
      const savedPresets = await window.SpeedMemoryDB.get('configPresets', null);

      const beforeSig = hydratedFromCache
        ? JSON.stringify({ config, panels, internalPresets })
        : null;

      config = mergeConfig(savedConfig);
      panels = mergePanels(savedPanels);
      internalPresets = mergeInternalPresets(savedPresets);
      reconcileSlotPresets();
      saveCurrentIntoActiveTimeSlot(config.discipline);
      updateCardsRecallMethodUI();

      const afterSig = JSON.stringify({ config, panels, internalPresets });
      writeBootCache();

      await window.SpeedMemoryDB.set('config', config, { silent: true });
      await window.SpeedMemoryDB.set('panels', panels, { silent: true });

      if (!hydratedFromCache || beforeSig !== afterSig) {
        syncUI();
      } else if (config.discipline === 'cards') {
        renderCardsSidebarPool();
      }
    } finally {
      document.documentElement.classList.remove('app-first-load');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.documentElement.classList.remove('app-hydrating');
        });
      });
      if (window.CloudSync && typeof window.CloudSync.init === 'function') {
        window.CloudSync.init();
      }
    }
  }

  // En dispositivos táctiles, liberar el foco de botones al soltar fuera o cancelar el toque
  document.addEventListener(
    'touchend',
    (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button, [role="button"]') : null;
      if (btn && document.activeElement === btn) {
        requestAnimationFrame(() => {
          if (document.activeElement === btn) btn.blur();
        });
      }
    },
    { passive: true }
  );
  document.addEventListener(
    'touchcancel',
    () => {
      const active = document.activeElement;
      if (active && active.matches && active.matches('button, [role="button"]')) {
        active.blur();
      }
    },
    { passive: true }
  );

  init();

  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
