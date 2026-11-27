(() => {
  const DEFAULT_FONT_SIZE = 64;
  const MAX_UNDO_HISTORY = 60;

  const DEFAULT_HOTKEYS = {
    start: 'space',
    zen: 'z',
    casillero: 'c',
    history: 'h',
    time1: '1',
    time4: '4',
    cancel: 'escape'
  };

  const HOTKEY_META = [
    { id: 'start', label: 'Iniciar intento' },
    { id: 'zen', label: 'Modo Zen' },
    { id: 'casillero', label: 'Casillero' },
    { id: 'history', label: 'Historial' },
    { id: 'time1', label: 'Tiempo 1 s' },
    { id: 'time4', label: 'Tiempo 4 s' },
    { id: 'cancel', label: 'Cancelar / Volver' }
  ];

  function normalizeEventKey(e) {
    if (e.code === 'Space' || e.key === ' ') return 'space';
    return e.key.toLowerCase();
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

  function roundCoord(n) {
    return Math.round(n * 10) / 10;
  }

  function cloneSlots(slots) {
    return (slots || []).map((s) => ({ x: s.x, y: s.y }));
  }

  const DEFAULT_CONFIG = {
    discipline: 'decimals',
    mode: 'slow',
    duration: 1,
    countdown: 1, // Espera previa silenciosa en segundos (0 a 3)
    fontSize: DEFAULT_FONT_SIZE,
    startTrigger: 'keydown', // 'keydown' (al pulsar) | 'keyup' (al soltar)
    hotkeys: { ...DEFAULT_HOTKEYS },

    // Decimales
    decimalLength: 10,
    decimalGrouping: '2', // '2' | '3' | '4' | 'free'
    decimalFreeBlockSize: 2,
    allowedDecimals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    activeDecimalPanelId: null,

    // Binarios
    binaryBitLength: 3,
    binaryChainCount: 6,
    binaryLayout: 'stack2', // 'stack2' | 'stack3' | 'inline' | 'free'
    allowedBinariesByBits: {
      2: generateAllBinaryStrings(2),
      3: generateAllBinaryStrings(3),
      4: generateAllBinaryStrings(4),
      5: generateAllBinaryStrings(5)
    },
    activeBinaryPanelId: null,

    snapToGrid: true,
    gridSnapStep: 1,
    zenAnchor: { x: 50, y: 50 }
  };

  let config = structuredClone(DEFAULT_CONFIG);
  let panels = [];

  const runtime = {
    phase: 'IDLE', // IDLE | EDITOR | HISTORY | PREWAIT | MEMORIZE | RECALL | RESULT
    zenPinned: false,
    currentItems: [],
    fullSequence: '',
    lastAttempt: null, // Solo se guarda y consulta en Modo Rápido
    draftSlots: null,
    selectedSlots: new Set(),
    editorZoom: 1,
    editorUndoStack: [],
    editorRedoStack: [],
    capturingHotkey: null,
    startKeyArmed: false,
    exitHintTimer: null,
    rafId: null
  };

  // --- REFERENCIAS AL DOM ---
  const els = {
    stage: document.getElementById('stage'),
    tabs: document.querySelectorAll('.tab-btn:not(.disabled)'),
    btnToggleZen: document.getElementById('btn-toggle-zen'),
    zenFocalMark: document.getElementById('zen-focal-mark'),
    btnOpenCasillero: document.getElementById('btn-open-casillero'),
    btnLastAttempt: document.getElementById('btn-last-attempt'),
    lastAttemptDot: document.getElementById('last-attempt-dot'),
    btnExportDb: document.getElementById('btn-export-db'),
    btnImportDb: document.getElementById('btn-import-db'),
    inputImportDb: document.getElementById('input-import-db'),

    // Etiquetas dinámicas de atajos (<kbd>)
    kbdZen: document.getElementById('kbd-zen'),
    kbdCasillero: document.getElementById('kbd-casillero'),
    kbdHistory: document.getElementById('kbd-history'),
    kbdStart: document.getElementById('kbd-start'),
    kbdEditorClose: document.getElementById('kbd-editor-close'),
    kbdHistoryClose: document.getElementById('kbd-history-close'),
    kbdHistoryNext: document.getElementById('kbd-history-next'),
    kbdCancelSlow: document.getElementById('kbd-cancel-slow'),
    kbdNextRound: document.getElementById('kbd-next-round'),
    shortcutsHelp: document.getElementById('shortcuts-help'),

    modeBtns: document.querySelectorAll('.seg-btn[data-mode]'),
    btnToggleHotkeys: document.getElementById('btn-toggle-hotkeys'),
    hotkeysConfigBody: document.getElementById('hotkeys-config-body'),
    triggerBtns: document.querySelectorAll('.trigger-btn[data-trigger]'),
    hotkeysList: document.getElementById('hotkeys-list'),
    btnResetHotkeys: document.getElementById('btn-reset-hotkeys'),

    presetTimeBtns: document.querySelectorAll('.preset-btn[data-time]'),
    inputTime: document.getElementById('input-time'),
    delayPresetBtns: document.querySelectorAll('.delay-preset-btn[data-delay]'),
    inputDelay: document.getElementById('input-delay'),
    inputFontSize: document.getElementById('input-fontsize'),
    fontSizeVal: document.getElementById('fontsize-val'),
    btnFontSizeDefault: document.getElementById('btn-fontsize-default'),

    // Decimales
    sectionDecimals: document.getElementById('section-decimals'),
    btnDecLenDec: document.getElementById('btn-dec-len-dec'),
    btnDecLenInc: document.getElementById('btn-dec-len-inc'),
    inputDecLength: document.getElementById('input-dec-length'),
    decGroupBtns: document.querySelectorAll('.dec-group-btn'),
    decFreeOptions: document.getElementById('dec-free-options'),
    decBlockBtns: document.querySelectorAll('.dec-block-btn'),
    btnOpenDecEditor: document.getElementById('btn-open-dec-editor'),
    btnDecPoolAll: document.getElementById('btn-dec-pool-all'),
    btnDecPoolNone: document.getElementById('btn-dec-pool-none'),
    decPoolContainer: document.getElementById('dec-pool-container'),

    // Binarios
    sectionBinaries: document.getElementById('section-binaries'),
    binBitsBtns: document.querySelectorAll('.bin-bits-btn'),
    btnBinLenDec: document.getElementById('btn-bin-len-dec'),
    btnBinLenInc: document.getElementById('btn-bin-len-inc'),
    inputBinChains: document.getElementById('input-bin-chains'),
    binTotalBitsLabel: document.getElementById('bin-total-bits-label'),
    binLayoutBtns: document.querySelectorAll('.bin-layout-btn'),
    binFreeOptions: document.getElementById('bin-free-options'),
    btnOpenBinEditor: document.getElementById('btn-open-bin-editor'),
    btnBinPoolAll: document.getElementById('btn-bin-pool-all'),
    btnBinPoolNone: document.getElementById('btn-bin-pool-none'),
    binPoolContainer: document.getElementById('bin-pool-container'),
    binPoolCount: document.getElementById('bin-pool-count'),

    // Vistas
    views: {
      IDLE: document.getElementById('view-idle'),
      EDITOR: document.getElementById('view-editor'),
      HISTORY: document.getElementById('view-history'),
      PREWAIT: document.getElementById('view-prewait'),
      MEMORIZE: document.getElementById('view-memorize'),
      RECALL: document.getElementById('view-recall-slow'),
      RESULT: document.getElementById('view-result')
    },

    idlePreviewBox: document.getElementById('idle-preview-box'),
    idleWarning: document.getElementById('idle-warning'),
    btnStart: document.getElementById('btn-start'),

    // Editor
    editorPanelSelect: document.getElementById('editor-panel-select'),
    btnDeletePanel: document.getElementById('btn-delete-panel'),
    inputNewPanelName: document.getElementById('input-new-panel-name'),
    btnSavePanelAs: document.getElementById('btn-save-panel-as'),
    chkSnapGrid: document.getElementById('chk-snap-grid'),
    selectGridStep: document.getElementById('select-grid-step'),
    editorAutoActions: document.getElementById('editor-auto-actions'),
    layoutViewport: document.getElementById('layout-viewport'),
    layoutCanvas: document.getElementById('layout-canvas'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    zoomLevelLabel: document.getElementById('zoom-level-label'),
    btnZoomReset: document.getElementById('btn-zoom-reset'),
    btnCloseEditor: document.getElementById('btn-close-editor'),

    // Historial
    historyMeta: document.getElementById('history-meta'),
    historyDisplay: document.getElementById('history-display'),
    btnCloseHistory: document.getElementById('btn-close-history'),
    btnHistoryNext: document.getElementById('btn-history-next'),

    // Ejecución
    sequenceDisplay: document.getElementById('sequence-display'),
    hotkeyHintBar: document.getElementById('hotkey-hint-bar'),
    answerInput: document.getElementById('answer-input'),
    answerCounter: document.getElementById('answer-counter'),
    btnCancelSlow: document.getElementById('btn-cancel-slow'),
    btnSubmitSlow: document.getElementById('btn-submit-slow'),

    // Resultado
    resultBadge: document.getElementById('result-badge'),
    resultStats: document.getElementById('result-stats'),
    resultDiff: document.getElementById('result-diff'),
    btnNextRound: document.getElementById('btn-next-round')
  };

  // --- PERSISTENCIA ---
  async function persistConfig() {
    await window.SpeedMemoryDB.set('config', config);
  }

  async function persistPanels() {
    await window.SpeedMemoryDB.set('panels', panels);
  }

  function mergeConfig(saved) {
    if (!saved) return structuredClone(DEFAULT_CONFIG);
    const merged = { ...structuredClone(DEFAULT_CONFIG), ...saved };
    merged.allowedBinariesByBits = {
      ...structuredClone(DEFAULT_CONFIG.allowedBinariesByBits),
      ...(saved.allowedBinariesByBits || {})
    };
    merged.hotkeys = {
      ...DEFAULT_HOTKEYS,
      ...(saved.hotkeys || {})
    };
    if (merged.startTrigger !== 'keydown' && merged.startTrigger !== 'keyup') {
      merged.startTrigger = 'keydown';
    }
    const delayVal = Number(merged.countdown);
    merged.countdown = Number.isFinite(delayVal)
      ? Math.round(Math.min(3, Math.max(0, delayVal)) * 10) / 10
      : 1;

    if (
      !merged.zenAnchor ||
      typeof merged.zenAnchor.x !== 'number' ||
      typeof merged.zenAnchor.y !== 'number'
    ) {
      merged.zenAnchor = { x: 50, y: 50 };
    }
    return merged;
  }

  function mergePanels(savedPanels) {
    if (!Array.isArray(savedPanels)) return [];
    return savedPanels.filter((p) => p && !p.isDefault);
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
    const zenLbl = formatHotkeyLabel(hk.zen);
    const casLbl = formatHotkeyLabel(hk.casillero);
    const histLbl = formatHotkeyLabel(hk.history);
    const t1Lbl = formatHotkeyLabel(hk.time1);
    const t4Lbl = formatHotkeyLabel(hk.time4);
    const cancelLbl = formatHotkeyLabel(hk.cancel);

    els.kbdZen.textContent = zenLbl;
    els.kbdCasillero.textContent = casLbl;
    els.kbdHistory.textContent = histLbl;
    els.kbdStart.textContent = startLbl;
    els.kbdEditorClose.textContent = cancelLbl;
    els.kbdHistoryClose.textContent = histLbl;
    els.kbdHistoryNext.textContent = startLbl;
    els.kbdCancelSlow.textContent = cancelLbl;
    els.kbdNextRound.textContent = startLbl;

    els.shortcutsHelp.innerHTML = `
      <span><kbd>${startLbl}</kbd> Iniciar</span>
      <span><kbd>${zenLbl}</kbd> Modo Zen</span>
      <span><kbd>${casLbl}</kbd> Casillero</span>
      <span><kbd>${histLbl}</kbd> Historial</span>
      <span><kbd>${t1Lbl}</kbd> / <kbd>${t4Lbl}</kbd> Tiempo</span>
      <span><kbd>+</kbd> / <kbd>−</kbd> Cantidad</span>
      <span><kbd>${cancelLbl}</kbd> Cancelar / Volver</span>
    `;
  }

  // --- UTILIDADES DE PANELES ---
  function isFreeModeActive() {
    return config.discipline === 'decimals'
      ? config.decimalGrouping === 'free'
      : config.binaryLayout === 'free';
  }

  function getActivePanelIdKey() {
    return config.discipline === 'decimals' ? 'activeDecimalPanelId' : 'activeBinaryPanelId';
  }

  function getPanelsForDiscipline(disc = config.discipline) {
    return panels.filter((p) => p.discipline === disc);
  }

  function getActivePanel(disc = config.discipline) {
    const list = getPanelsForDiscipline(disc);
    if (list.length === 0) return null;
    const activeId = disc === 'decimals' ? config.activeDecimalPanelId : config.activeBinaryPanelId;
    return list.find((p) => p.id === activeId) || list[0];
  }

  function getSlotCountForCurrentConfig() {
    if (config.discipline === 'decimals') {
      return Math.ceil(config.decimalLength / config.decimalFreeBlockSize);
    }
    return config.binaryChainCount;
  }

  function buildCompactRowSlots(count) {
    if (count <= 0) return [];
    if (count === 1) return [{ x: 50, y: 50 }];

    const charsPerSlot =
      config.discipline === 'decimals'
        ? config.decimalFreeBlockSize
        : config.binaryBitLength;

    const charWidthPct = ((config.fontSize * 0.62) / 1920) * 100;
    const desiredStep = Math.max(4.5, charsPerSlot * charWidthPct + 2.2);
    const step = Math.min(desiredStep, 88 / (count - 1));
    const totalSpan = step * (count - 1);
    const startX = 50 - totalSpan / 2;

    const slots = [];
    for (let i = 0; i < count; i++) {
      slots.push({ x: roundCoord(startX + i * step), y: 50 });
    }
    return slots;
  }

  function ensureSlotsLength(slots, neededCount) {
    if (!Array.isArray(slots) || slots.length === 0) {
      return buildCompactRowSlots(neededCount);
    }
    if (slots.length < neededCount) {
      const generated = buildCompactRowSlots(neededCount);
      for (let i = slots.length; i < neededCount; i++) {
        slots.push(generated[i]);
      }
    }
    return slots;
  }

  function ensurePanelSlots(panel, neededCount) {
    panel.slots = ensureSlotsLength(panel.slots, neededCount);
    return panel.slots.slice(0, neededCount);
  }

  function getEditorTargetSlots() {
    const count = getSlotCountForCurrentConfig();
    const activePanel = getActivePanel();
    if (activePanel) {
      activePanel.slots = ensureSlotsLength(activePanel.slots, count);
      return activePanel.slots;
    }
    runtime.draftSlots = ensureSlotsLength(runtime.draftSlots, count);
    return runtime.draftSlots;
  }

  function setEditorTargetSlots(newSlots) {
    const activePanel = getActivePanel();
    if (activePanel) {
      activePanel.slots = newSlots;
      persistPanels();
    } else {
      runtime.draftSlots = newSlots;
    }
  }

  // --- GENERADORES ALEATORIOS Y VISTA PREVIA ---
  function getActiveBinaryPool() {
    return config.allowedBinariesByBits[config.binaryBitLength] || [];
  }

  function cryptoRandomInt(max) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  }

  function generateRoundData() {
    if (config.discipline === 'decimals') {
      const pool = config.allowedDecimals;
      let seq = '';
      for (let i = 0; i < config.decimalLength; i++) {
        seq += pool[cryptoRandomInt(pool.length)];
      }
      const chunkSize =
        config.decimalGrouping === 'free'
          ? config.decimalFreeBlockSize
          : Number(config.decimalGrouping);

      const items = [];
      for (let i = 0; i < seq.length; i += chunkSize) {
        items.push(seq.slice(i, i + chunkSize));
      }
      return { items, fullSequence: seq };
    }

    const pool = getActiveBinaryPool();
    const items = [];
    for (let i = 0; i < config.binaryChainCount; i++) {
      items.push(pool[cryptoRandomInt(pool.length)]);
    }
    return { items, fullSequence: items.join('') };
  }

  function generatePreviewItems() {
    if (config.discipline === 'decimals') {
      const pool = config.allowedDecimals;
      if (pool.length === 0) return [];

      let seq = '';
      for (let i = 0; i < config.decimalLength; i++) {
        seq += pool[i % pool.length];
      }
      const chunkSize =
        config.decimalGrouping === 'free'
          ? config.decimalFreeBlockSize
          : Number(config.decimalGrouping);

      const items = [];
      for (let i = 0; i < seq.length; i += chunkSize) {
        items.push(seq.slice(i, i + chunkSize));
      }
      return items;
    }

    const pool = getActiveBinaryPool();
    if (pool.length === 0) return [];

    const items = [];
    for (let i = 0; i < config.binaryChainCount; i++) {
      items.push(pool[i % pool.length]);
    }
    return items;
  }

  function renderIdlePreview() {
    const box = els.idlePreviewBox;
    if (!box) return;

    if (isFreeModeActive() && !getActivePanel()) {
      box.innerHTML =
        '<span class="idle-preview-empty">Sin configuración personalizada de panel libre</span>';
      return;
    }

    const items = generatePreviewItems();
    if (items.length === 0) {
      box.innerHTML = '<span class="idle-preview-empty">Sin elementos seleccionados</span>';
      return;
    }

    const boxWidth = box.clientWidth || 440;
    const stageWidth = els.stage.clientWidth || window.innerWidth || 1400;
    const scaledSize = Math.max(7, Math.round(config.fontSize * (boxWidth / stageWidth) * 10) / 10);

    if (isFreeModeActive()) {
      const panel = getActivePanel();
      const slots = ensurePanelSlots(panel, items.length);
      const htmlItems = items
        .map((text, idx) => {
          const pos = slots[idx];
          return `<div class="free-item" style="left:${pos.x}%; top:${pos.y}%;">${text}</div>`;
        })
        .join('');
      box.innerHTML = `<div class="idle-preview-free" style="font-size:${scaledSize}px;">${htmlItems}</div>`;
      return;
    }

    let innerHTML = '';
    if (config.discipline === 'decimals') {
      innerHTML = items.map((chunk) => `<span class="chunk">${chunk}</span>`).join('');
    } else if (config.binaryLayout === 'stack2') {
      innerHTML = renderStackedHTML(items, 2);
    } else if (config.binaryLayout === 'stack3') {
      innerHTML = renderStackedHTML(items, 3);
    } else {
      innerHTML = items.map((chain) => `<span class="chunk">${chain}</span>`).join('');
    }

    box.innerHTML = `<div class="idle-preview-content" style="font-size:${scaledSize}px;">${innerHTML}</div>`;
  }

  // --- CONTROL DE VISTAS Y MODO ZEN ---
  function setView(viewKey) {
    Object.values(els.views).forEach((v) => v.classList.remove('active'));
    els.views[viewKey].classList.add('active');
    els.btnLastAttempt.classList.toggle('active', viewKey === 'HISTORY');
  }

  function applyZenAnchorPosition() {
    els.zenFocalMark.style.left = `${config.zenAnchor.x}%`;
    els.zenFocalMark.style.top = `${config.zenAnchor.y}%`;
  }

  function initZenFocalMark() {
    const mark = els.zenFocalMark;
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    mark.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || runtime.phase !== 'IDLE') return;
      dragging = true;
      mark.classList.add('dragging');
      mark.setPointerCapture(e.pointerId);

      const rect = els.stage.getBoundingClientRect();
      const cursorX = ((e.clientX - rect.left) / rect.width) * 100;
      const cursorY = ((e.clientY - rect.top) / rect.height) * 100;
      offsetX = config.zenAnchor.x - cursorX;
      offsetY = config.zenAnchor.y - cursorY;
    });

    mark.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = els.stage.getBoundingClientRect();
      let x = ((e.clientX - rect.left) / rect.width) * 100 + offsetX;
      let y = ((e.clientY - rect.top) / rect.height) * 100 + offsetY;

      x = Math.max(3, Math.min(97, x));
      y = Math.max(4, Math.min(96, y));

      if (Math.abs(x - 50) <= 0.8) x = 50;
      if (Math.abs(y - 50) <= 0.8) y = 50;

      config.zenAnchor = { x: roundCoord(x), y: roundCoord(y) };
      applyZenAnchorPosition();
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      mark.classList.remove('dragging');
      persistConfig();
    };

    mark.addEventListener('pointerup', endDrag);
    mark.addEventListener('pointercancel', endDrag);

    mark.addEventListener('dblclick', () => {
      if (runtime.phase !== 'IDLE') return;
      config.zenAnchor = { x: 50, y: 50 };
      applyZenAnchorPosition();
      persistConfig();
    });
  }

  function updateEditorToggleButtons() {
    const decOpen = runtime.phase === 'EDITOR' && config.discipline === 'decimals';
    const binOpen = runtime.phase === 'EDITOR' && config.discipline === 'binaries';

    els.btnOpenDecEditor.textContent = decOpen
      ? 'Cerrar editor de panel libre'
      : 'Abrir editor de panel libre';
    els.btnOpenDecEditor.classList.toggle('active', decOpen);

    els.btnOpenBinEditor.textContent = binOpen
      ? 'Cerrar editor de panel binario'
      : 'Abrir editor de panel binario';
    els.btnOpenBinEditor.classList.toggle('active', binOpen);
  }

  function updateZenState() {
    // Modo Zen solo depende de la selección del usuario (nunca cambia automáticamente al entrenar)
    const zenActive = runtime.zenPinned && runtime.phase !== 'EDITOR';
    document.body.classList.toggle('zen-active', zenActive);
    els.btnToggleZen.classList.toggle('active', runtime.zenPinned);

    // En Modo Zen la marca focal permanece visible en IDLE y PREWAIT para evitar desapariciones previas
    const showFocalMark =
      runtime.zenPinned && (runtime.phase === 'IDLE' || runtime.phase === 'PREWAIT');
    els.zenFocalMark.classList.toggle('hidden', !showFocalMark);
    if (showFocalMark) {
      applyZenAnchorPosition();
    }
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
    if (runtime.phase === 'EDITOR') {
      flashEditorExitHint();
      return;
    }
    runtime.zenPinned = !runtime.zenPinned;
    updateZenState();
    if (runtime.phase === 'IDLE' && !runtime.zenPinned) {
      renderIdlePreview();
    } else if (runtime.phase === 'HISTORY') {
      renderLastAttemptView();
    }
  }

  function clearTimers() {
    if (runtime.rafId) {
      cancelAnimationFrame(runtime.rafId);
      runtime.rafId = null;
    }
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

  // --- SINCRONIZACIÓN DE INTERFAZ ---
  function syncUI() {
    const isDec = config.discipline === 'decimals';

    els.tabs.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.discipline === config.discipline)
    );
    els.modeBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.mode === config.mode)
    );
    els.presetTimeBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.time) === config.duration)
    );
    els.inputTime.value = config.duration;

    els.delayPresetBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.delay) === config.countdown)
    );
    els.inputDelay.value = config.countdown;

    els.inputFontSize.value = config.fontSize;
    els.fontSizeVal.textContent = `${config.fontSize} px`;

    els.sectionDecimals.classList.toggle('hidden', !isDec);
    els.sectionBinaries.classList.toggle('hidden', isDec);

    // Decimales
    els.inputDecLength.value = config.decimalLength;
    els.decGroupBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.group === config.decimalGrouping)
    );
    els.decBlockBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.block) === config.decimalFreeBlockSize)
    );
    els.decFreeOptions.classList.toggle('hidden', config.decimalGrouping !== 'free');
    renderDecimalPool();

    // Binarios
    els.binBitsBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.bits) === config.binaryBitLength)
    );
    els.inputBinChains.value = config.binaryChainCount;
    els.binTotalBitsLabel.textContent = `${config.binaryChainCount * config.binaryBitLength} bits`;
    els.binLayoutBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.layout === config.binaryLayout)
    );
    els.binFreeOptions.classList.toggle('hidden', config.binaryLayout !== 'free');
    renderBinaryPool();

    // Historial siempre visible en su posición fija; solo activo en Modo Rápido con intento previo
    const isFastMode = config.mode === 'fast';
    const hasHistory = isFastMode && runtime.lastAttempt !== null;
    els.btnLastAttempt.disabled = !hasHistory;
    els.lastAttemptDot.classList.toggle('ready', hasHistory);

    renderHotkeySettings();
    syncHotkeyLabels();
    updateEditorToggleButtons();
    updateZenState();
    renderIdlePreview();

    if (runtime.phase === 'EDITOR') {
      renderEditor();
    }
  }

  function renderDecimalPool() {
    const activeSet = new Set(config.allowedDecimals);
    els.decPoolContainer.innerHTML = '';

    for (let d = 0; d <= 9; d++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `digit-toggle ${activeSet.has(d) ? 'active' : ''}`;
      btn.textContent = d;
      btn.addEventListener('click', () => {
        const set = new Set(config.allowedDecimals);
        if (set.has(d)) set.delete(d);
        else set.add(d);
        config.allowedDecimals = Array.from(set).sort((a, b) => a - b);
        showWarning('');
        persistConfig();
        syncUI();
      });
      els.decPoolContainer.appendChild(btn);
    }
  }

  function renderBinaryPool() {
    const bits = config.binaryBitLength;
    const allChains = generateAllBinaryStrings(bits);
    const activeSet = new Set(getActiveBinaryPool());

    els.binPoolCount.textContent = `(${activeSet.size}/${allChains.length})`;
    els.binPoolContainer.innerHTML = '';

    allChains.forEach((chain, decValue) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `binary-chip ${activeSet.has(chain) ? 'active' : ''}`;
      btn.innerHTML = `<span class="bin-str">${chain}</span><span class="bin-dec">${decValue}</span>`;
      btn.addEventListener('click', () => {
        const set = new Set(getActiveBinaryPool());
        if (set.has(chain)) set.delete(chain);
        else set.add(chain);
        config.allowedBinariesByBits[bits] = allChains.filter((c) => set.has(c));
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
        html += `<div class="bin-row">${items[i + r]}</div>`;
      }
      html += '</div>';
    }
    return html;
  }

  function renderMemorizeSequence(items) {
    const el = els.sequenceDisplay;
    el.style.fontSize = `${config.fontSize}px`;
    el.classList.remove('free-mode');

    if (isFreeModeActive()) {
      const panel = getActivePanel();
      if (!panel) return;
      const slots = ensurePanelSlots(panel, items.length);
      el.classList.add('free-mode');
      el.innerHTML = items
        .map((text, idx) => {
          const pos = slots[idx];
          return `<div class="free-item" style="left:${pos.x}%; top:${pos.y}%;">${text}</div>`;
        })
        .join('');
      return;
    }

    if (config.discipline === 'decimals') {
      el.innerHTML = items.map((chunk) => `<span class="chunk">${chunk}</span>`).join('');
      return;
    }

    if (config.binaryLayout === 'stack2') {
      el.innerHTML = renderStackedHTML(items, 2);
    } else if (config.binaryLayout === 'stack3') {
      el.innerHTML = renderStackedHTML(items, 3);
    } else {
      el.innerHTML = items.map((chain) => `<span class="chunk">${chain}</span>`).join('');
    }
  }

  // --- MOTOR DE ENTRENAMIENTO ---
  function validateBeforeStart() {
    if (isFreeModeActive() && !getActivePanel()) {
      showWarning(
        'No hay ninguna configuración personalizada de panel libre. Crea y guarda una en el editor antes de empezar.'
      );
      return false;
    }
    if (config.discipline === 'decimals' && config.allowedDecimals.length === 0) {
      showWarning('Selecciona al menos un dígito permitido antes de empezar.');
      return false;
    }
    if (config.discipline === 'binaries' && getActiveBinaryPool().length === 0) {
      showWarning('Selecciona al menos una cadena binaria permitida antes de empezar.');
      return false;
    }
    showWarning('');
    return true;
  }

  function startRound() {
    if (!validateBeforeStart()) return;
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
        els.sequenceDisplay.classList.remove('free-mode');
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
    const slotsSnapshot = panel
      ? ensurePanelSlots(panel, runtime.currentItems.length).map((s) => ({ ...s }))
      : null;

    runtime.lastAttempt = {
      discipline: config.discipline,
      mode: config.mode,
      duration: config.duration,
      fontSize: config.fontSize,
      items: [...runtime.currentItems],
      fullSequence: runtime.fullSequence,
      decimalGrouping: config.decimalGrouping,
      binaryLayout: config.binaryLayout,
      binaryBitLength: config.binaryBitLength,
      isFree: freeActive,
      panelName: panel ? panel.name : null,
      slots: slotsSnapshot
    };
  }

  function finishMemorizePhase() {
    if (config.mode === 'fast') {
      saveLastAttemptSnapshot();
      goToIdle();
      syncUI();
      return;
    }

    runtime.phase = 'RECALL';
    setView('RECALL');
    updateZenState();
    els.answerInput.value = '';
    els.answerInput.placeholder = '';
    els.answerInput.maxLength = runtime.fullSequence.length;
    els.hotkeyHintBar.textContent = window.CasilleroManager.getHotkeySummaryText(
      config.discipline,
      config.binaryBitLength
    );
    updateAnswerCounter();
    els.answerInput.focus();
  }

  function sanitizeAnswerInput() {
    const allowedRegex = config.discipline === 'binaries' ? /[^01]/g : /[^0-9]/g;
    const maxLen = runtime.fullSequence.length;
    const cleaned = els.answerInput.value.replace(allowedRegex, '').slice(0, maxLen);
    if (els.answerInput.value !== cleaned) {
      els.answerInput.value = cleaned;
    }
    updateAnswerCounter();
  }

  function updateAnswerCounter() {
    const clean = els.answerInput.value;
    const unit = config.discipline === 'binaries' ? 'bits' : 'dígitos';
    els.answerCounter.textContent = `${clean.length} / ${runtime.fullSequence.length} ${unit}`;
  }

  function submitSlowAnswer() {
    if (runtime.phase !== 'RECALL') return;

    sanitizeAnswerInput();
    const typed = els.answerInput.value;
    const expected = runtime.fullSequence;
    let hits = 0;

    for (let i = 0; i < expected.length; i++) {
      if (typed[i] === expected[i]) hits++;
    }

    const isPerfect = hits === expected.length && typed.length === expected.length;
    const pct = Math.round((hits / expected.length) * 100);

    runtime.phase = 'RESULT';
    runtime.startKeyArmed = false;
    setView('RESULT');
    syncUI();

    els.resultBadge.className = `result-badge ${isPerfect ? 'win' : 'fail'}`;
    els.resultBadge.textContent = isPerfect ? '¡Perfecto!' : `${hits} / ${expected.length} aciertos`;
    els.resultStats.textContent = `Precisión: ${pct}% · Tiempo: ${config.duration} s`;
    els.resultDiff.innerHTML = buildSlowDiffHTML(expected, typed);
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
          groupHtml += `<div class="diff-cell ok"><span class="expected">${expChar}</span><span class="typed">✓</span></div>`;
        } else {
          groupHtml += `<div class="diff-cell err"><span class="expected">${expChar}</span><span class="typed">${typChar ?? '—'}</span></div>`;
        }
      }
      groupHtml += '</div>';
      return groupHtml;
    }

    let html = '';

    if (
      config.discipline === 'binaries' &&
      (config.binaryLayout === 'stack2' || config.binaryLayout === 'stack3')
    ) {
      const rowsPerWord = config.binaryLayout === 'stack2' ? 2 : 3;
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

  // --- HISTORIAL (SOLO MODO RÁPIDO) ---
  function toggleHistoryView() {
    if (config.mode !== 'fast') return;
    if (runtime.phase === 'EDITOR') {
      flashEditorExitHint();
      return;
    }
    if (!runtime.lastAttempt) return;
    if (runtime.phase === 'HISTORY') {
      goToIdle();
      return;
    }
    if (runtime.phase !== 'IDLE') return;

    runtime.phase = 'HISTORY';
    setView('HISTORY');
    updateZenState();
    renderLastAttemptView();
  }

  function renderLastAttemptView() {
    const att = runtime.lastAttempt;
    if (!att) return;

    const discName = att.discipline === 'decimals' ? 'Decimales' : 'Binarios';
    const countLabel =
      att.discipline === 'decimals'
        ? `${att.fullSequence.length} dígitos`
        : `${att.items.length} cadenas (${att.fullSequence.length} bits)`;

    els.historyMeta.textContent = `${discName} · ${countLabel} · ${att.duration} s`;

    let html = '';

    if (att.isFree && att.slots) {
      const availableW = Math.min(820, Math.max(320, els.historyDisplay.clientWidth || 780));
      const refW = els.stage.clientWidth || window.innerWidth || 1400;
      const previewSize = Math.max(10, Math.round(att.fontSize * (availableW / refW) * 10) / 10);
      html = `<div class="history-spatial-preview" style="font-size:${previewSize}px;">`;
      att.items.forEach((text, idx) => {
        const pos = att.slots[idx];
        html += `<div class="history-spatial-item" style="left:${pos.x}%; top:${pos.y}%;">${text}</div>`;
      });
      html += '</div>';
    } else if (
      att.discipline === 'binaries' &&
      (att.binaryLayout === 'stack2' || att.binaryLayout === 'stack3')
    ) {
      const rows = att.binaryLayout === 'stack2' ? 2 : 3;
      html = `<div class="history-linear-box">${renderStackedHTML(att.items, rows)}</div>`;
    } else {
      html = `<div class="history-linear-box">${att.items.map((t) => `<span class="chunk">${t}</span>`).join('')}</div>`;
    }

    els.historyDisplay.innerHTML = html;
  }

  // --- HISTORIAL UNDO / REDO DEL EDITOR ---
  function clearEditorHistory() {
    runtime.editorUndoStack = [];
    runtime.editorRedoStack = [];
  }

  function pushEditorUndoSnapshot(slotsBeforeChange) {
    runtime.editorUndoStack.push(cloneSlots(slotsBeforeChange));
    if (runtime.editorUndoStack.length > MAX_UNDO_HISTORY) {
      runtime.editorUndoStack.shift();
    }
    runtime.editorRedoStack = [];
  }

  function undoEditor() {
    if (runtime.phase !== 'EDITOR' || runtime.editorUndoStack.length === 0) return;
    const currentSlots = getEditorTargetSlots();
    runtime.editorRedoStack.push(cloneSlots(currentSlots));
    setEditorTargetSlots(runtime.editorUndoStack.pop());
    renderEditorCanvas();
  }

  function redoEditor() {
    if (runtime.phase !== 'EDITOR' || runtime.editorRedoStack.length === 0) return;
    const currentSlots = getEditorTargetSlots();
    runtime.editorUndoStack.push(cloneSlots(currentSlots));
    setEditorTargetSlots(runtime.editorRedoStack.pop());
    renderEditorCanvas();
  }

  // --- EDITOR DE PANEL LIBRE ---
  function openEditor() {
    clearTimers();
    runtime.phase = 'EDITOR';
    runtime.zenPinned = false;
    runtime.selectedSlots.clear();
    clearEditorHistory();
    setView('EDITOR');
    updateEditorToggleButtons();
    updateZenState();
    renderEditor();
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

    const btnClearSel = document.getElementById('btn-clear-selection');
    if (btnClearSel) {
      btnClearSel.disabled = runtime.selectedSlots.size === 0;
      btnClearSel.textContent =
        runtime.selectedSlots.size > 0
          ? `Deseleccionar (${runtime.selectedSlots.size})`
          : 'Deseleccionar';
    }
  }

  function renderEditor() {
    const list = getPanelsForDiscipline();
    const activePanel = getActivePanel();

    els.editorPanelSelect.innerHTML = '';

    if (list.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '— Sin panel guardado (borrador) —';
      opt.selected = true;
      els.editorPanelSelect.appendChild(opt);
      els.editorPanelSelect.disabled = true;
      els.btnDeletePanel.disabled = true;
      els.btnSavePanelAs.textContent = 'Guardar panel';
    } else {
      els.editorPanelSelect.disabled = false;
      list.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        if (activePanel && p.id === activePanel.id) opt.selected = true;
        els.editorPanelSelect.appendChild(opt);
      });
      els.btnDeletePanel.disabled = false;
      els.btnSavePanelAs.textContent = 'Guardar como nuevo';
    }

    els.chkSnapGrid.checked = config.snapToGrid;
    els.selectGridStep.value = String(config.gridSnapStep);
    els.selectGridStep.disabled = !config.snapToGrid;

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
    btnResetRow.title = 'Coloca todos los bloques juntos en fila centrada';
    btnResetRow.addEventListener('click', () => {
      const count = getSlotCountForCurrentConfig();
      const currentSlots = getEditorTargetSlots();
      pushEditorUndoSnapshot(currentSlots);
      setEditorTargetSlots(buildCompactRowSlots(count));
      runtime.selectedSlots.clear();
      renderEditorCanvas();
    });

    els.editorAutoActions.append(btnSelectAll, btnClearSel, btnResetRow);

    renderEditorCanvas();
  }

  function getSampleTextForSlot(idx) {
    if (config.discipline === 'decimals') {
      const len = config.decimalFreeBlockSize;
      let sample = '';
      for (let i = 0; i < len; i++) {
        sample += (idx * len + i) % 10;
      }
      return sample;
    }
    const bits = config.binaryBitLength;
    return (idx % (1 << bits)).toString(2).padStart(bits, '0');
  }

  function getCanvasFontScale() {
    const canvasWidth = els.layoutCanvas.clientWidth || 720;
    const viewportWidth = window.innerWidth || 1920;
    return canvasWidth / viewportWidth;
  }

  function updateEditorSlotFontSizes() {
    const previewFontSize = Math.max(6, Math.round(config.fontSize * getCanvasFontScale() * 10) / 10);
    els.layoutCanvas.querySelectorAll('.draggable-slot').forEach((node) => {
      node.style.fontSize = `${previewFontSize}px`;
    });
  }

  function applyEditorZoom(newZoom, focusEvent = null) {
    const clamped = Math.round(Math.max(0.5, Math.min(3, newZoom)) * 10) / 10;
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
  }

  function renderEditorCanvas() {
    const count = getSlotCountForCurrentConfig();
    const targetSlots = getEditorTargetSlots();
    const visibleSlots = targetSlots.slice(0, count);
    const previewFontSize = Math.max(6, Math.round(config.fontSize * getCanvasFontScale() * 10) / 10);

    Array.from(runtime.selectedSlots).forEach((idx) => {
      if (idx >= count) runtime.selectedSlots.delete(idx);
    });

    els.layoutCanvas.innerHTML = '';

    visibleSlots.forEach((slot, idx) => {
      const item = document.createElement('div');
      item.className = 'draggable-slot';
      item.dataset.slotIdx = String(idx);
      item.style.left = `${slot.x}%`;
      item.style.top = `${slot.y}%`;
      item.style.fontSize = `${previewFontSize}px`;
      item.innerHTML = `<span class="slot-index">#${idx + 1}</span><span>${getSampleTextForSlot(idx)}</span>`;

      attachDragHandlers(item, idx);
      els.layoutCanvas.appendChild(item);
    });

    updateSelectionVisuals();
  }

  function attachDragHandlers(el, slotIdx) {
    let dragging = false;
    let moved = false;
    let wasAlreadySelected = false;
    let startCursorX = 0;
    let startCursorY = 0;
    let activeIndices = [];
    let startPositions = new Map();
    let slotsBeforeDrag = null;
    let groupBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    let nodeMap = new Map();

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();

      const isToggleKey = e.ctrlKey || e.shiftKey || e.metaKey;
      wasAlreadySelected = runtime.selectedSlots.has(slotIdx);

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
      slotsBeforeDrag = cloneSlots(targetSlots);
      el.setPointerCapture(e.pointerId);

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
      });

      groupBounds = { minX, maxX, minY, maxY };
    });

    el.addEventListener('pointermove', (e) => {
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

      dx = Math.max(3 - groupBounds.minX, Math.min(97 - groupBounds.maxX, dx));
      dy = Math.max(5 - groupBounds.minY, Math.min(95 - groupBounds.maxY, dy));

      const anchor = startPositions.get(slotIdx);
      if (config.snapToGrid) {
        const step = Number(config.gridSnapStep) || 1;
        const snappedX = Math.round((anchor.x + dx) / step) * step;
        const snappedY = Math.round((anchor.y + dy) / step) * step;
        dx = Math.max(3 - groupBounds.minX, Math.min(97 - groupBounds.maxX, snappedX - anchor.x));
        dy = Math.max(5 - groupBounds.minY, Math.min(95 - groupBounds.maxY, snappedY - anchor.y));
      }

      const centerX = (groupBounds.minX + groupBounds.maxX) / 2 + dx;
      const centerY = (groupBounds.minY + groupBounds.maxY) / 2 + dy;
      if (Math.abs(centerX - 50) <= 0.6) dx += 50 - centerX;
      if (Math.abs(centerY - 50) <= 0.6) dy += 50 - centerY;

      const finalCenterX = (groupBounds.minX + groupBounds.maxX) / 2 + dx;
      const finalCenterY = (groupBounds.minY + groupBounds.maxY) / 2 + dy;
      els.layoutCanvas.classList.toggle('aligned-x', Math.abs(finalCenterX - 50) < 0.05);
      els.layoutCanvas.classList.toggle('aligned-y', Math.abs(finalCenterY - 50) < 0.05);

      const targetSlots = getEditorTargetSlots();
      activeIndices.forEach((idx) => {
        const orig = startPositions.get(idx);
        const nx = roundCoord(orig.x + dx);
        const ny = roundCoord(orig.y + dy);
        targetSlots[idx] = { x: nx, y: ny };

        const node = nodeMap.get(idx);
        if (node) {
          node.style.left = `${nx}%`;
          node.style.top = `${ny}%`;
        }
      });
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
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
        pushEditorUndoSnapshot(slotsBeforeDrag);
        if (getActivePanel()) {
          persistPanels();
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

    els.layoutCanvas.addEventListener('pointerdown', (e) => {
      if (runtime.phase !== 'EDITOR' || e.button !== 0) return;
      if (e.target !== els.layoutCanvas) return;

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

  function nudgeSelectedSlots(dx, dy) {
    if (runtime.selectedSlots.size === 0) return;
    const targetSlots = getEditorTargetSlots();
    const indices = Array.from(runtime.selectedSlots);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    indices.forEach((idx) => {
      const p = targetSlots[idx];
      if (!p) return;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const clampedDx = Math.max(3 - minX, Math.min(97 - maxX, dx));
    const clampedDy = Math.max(5 - minY, Math.min(95 - maxY, dy));
    if (clampedDx === 0 && clampedDy === 0) return;

    pushEditorUndoSnapshot(targetSlots);

    indices.forEach((idx) => {
      const p = targetSlots[idx];
      if (!p) return;
      p.x = roundCoord(p.x + clampedDx);
      p.y = roundCoord(p.y + clampedDy);
    });

    if (getActivePanel()) {
      persistPanels();
    }
    renderEditorCanvas();
  }

  function saveCurrentAsNewPanel() {
    const rawName = els.inputNewPanelName.value.trim();
    if (!rawName) {
      els.inputNewPanelName.focus();
      return;
    }
    const count = getSlotCountForCurrentConfig();
    const currentSlots = getEditorTargetSlots().slice(0, count);
    const newPanel = {
      id: `panel_${Date.now()}`,
      name: rawName,
      discipline: config.discipline,
      slots: cloneSlots(currentSlots)
    };

    panels.push(newPanel);
    config[getActivePanelIdKey()] = newPanel.id;
    runtime.draftSlots = null;
    els.inputNewPanelName.value = '';
    showWarning('');
    clearEditorHistory();
    persistPanels();
    persistConfig();
    renderEditor();
  }

  window.addEventListener('resize', () => {
    if (runtime.phase === 'EDITOR') {
      updateEditorSlotFontSizes();
    } else if (runtime.phase === 'IDLE' && !runtime.zenPinned) {
      renderIdlePreview();
    } else if (runtime.phase === 'HISTORY') {
      renderLastAttemptView();
    }
  });

  function goToIdle() {
    clearTimers();
    els.sequenceDisplay.innerHTML = '';
    els.sequenceDisplay.classList.remove('free-mode');
    runtime.phase = 'IDLE';
    runtime.startKeyArmed = false;
    runtime.selectedSlots.clear();
    clearEditorHistory();
    setView('IDLE');
    updateEditorToggleButtons();
    updateZenState();
    if (!runtime.zenPinned) {
      renderIdlePreview();
    }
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

  document.addEventListener('click', () => {
    if (!els.hotkeysConfigBody.classList.contains('hidden')) {
      closeHotkeysPopover();
    }
  });

  els.btnToggleHotkeys.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = els.hotkeysConfigBody.classList.contains('hidden');
    if (willOpen) {
      els.hotkeysConfigBody.classList.remove('hidden');
      els.btnToggleHotkeys.classList.add('open');
    } else {
      closeHotkeysPopover();
    }
  });

  els.triggerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.startTrigger = btn.dataset.trigger;
      runtime.startKeyArmed = false;
      persistConfig();
      renderHotkeySettings();
    });
  });

  els.btnResetHotkeys.addEventListener('click', () => {
    config.hotkeys = { ...DEFAULT_HOTKEYS };
    config.startTrigger = 'keydown';
    runtime.capturingHotkey = null;
    runtime.startKeyArmed = false;
    persistConfig();
    syncUI();
  });

  els.tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.discipline = btn.dataset.discipline;
      runtime.draftSlots = null;
      showWarning('');
      persistConfig();

      if (runtime.phase === 'EDITOR') {
        if (!isFreeModeActive()) {
          goToIdle();
        } else {
          runtime.selectedSlots.clear();
          clearEditorHistory();
        }
      } else if (runtime.phase !== 'IDLE') {
        goToIdle();
      }
      syncUI();
    });
  });

  els.btnToggleZen.addEventListener('click', toggleZenPinned);

  els.btnOpenCasillero.addEventListener('click', () => {
    if (runtime.phase === 'EDITOR') {
      flashEditorExitHint();
      return;
    }
    if (runtime.phase === 'PREWAIT' || runtime.phase === 'MEMORIZE') {
      goToIdle();
    }
    window.CasilleroManager.open(config.discipline, config.binaryBitLength);
  });

  els.btnLastAttempt.addEventListener('click', toggleHistoryView);
  els.btnCloseHistory.addEventListener('click', goToIdle);
  els.btnHistoryNext.addEventListener('click', startRound);

  els.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.mode = btn.dataset.mode;
      if (config.mode !== 'fast' && runtime.phase === 'HISTORY') {
        goToIdle();
      }
      persistConfig();
      syncUI();
    });
  });

  els.presetTimeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.duration = Number(btn.dataset.time);
      persistConfig();
      syncUI();
    });
  });

  els.inputTime.addEventListener('change', () => {
    const val = parseFloat(els.inputTime.value);
    config.duration = Number.isFinite(val) ? Math.min(60, Math.max(0.1, val)) : 1;
    persistConfig();
    syncUI();
  });

  // Espera previa (0 a 3 s)
  els.delayPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.countdown = Number(btn.dataset.delay);
      persistConfig();
      syncUI();
    });
  });

  els.inputDelay.addEventListener('change', () => {
    const val = parseFloat(els.inputDelay.value);
    config.countdown = Number.isFinite(val)
      ? Math.round(Math.min(3, Math.max(0, val)) * 10) / 10
      : 1;
    persistConfig();
    syncUI();
  });

  // Decimales
  function changeDecimalLength(delta) {
    config.decimalLength = Math.min(200, Math.max(1, config.decimalLength + delta));
    persistConfig();
    syncUI();
  }

  els.btnDecLenDec.addEventListener('click', () => changeDecimalLength(-1));
  els.btnDecLenInc.addEventListener('click', () => changeDecimalLength(1));
  els.inputDecLength.addEventListener('change', () => {
    const val = parseInt(els.inputDecLength.value, 10);
    config.decimalLength = Number.isFinite(val) ? Math.min(200, Math.max(1, val)) : 10;
    persistConfig();
    syncUI();
  });

  els.decGroupBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.decimalGrouping = btn.dataset.group;
      showWarning('');
      persistConfig();
      if (runtime.phase === 'EDITOR' && config.decimalGrouping !== 'free') {
        goToIdle();
      }
      syncUI();
    });
  });

  els.decBlockBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.decimalFreeBlockSize = Number(btn.dataset.block);
      persistConfig();
      syncUI();
    });
  });

  els.btnDecPoolAll.addEventListener('click', () => {
    config.allowedDecimals = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    showWarning('');
    persistConfig();
    syncUI();
  });

  els.btnDecPoolNone.addEventListener('click', () => {
    config.allowedDecimals = [];
    persistConfig();
    syncUI();
  });

  // Binarios
  els.binBitsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.binaryBitLength = Number(btn.dataset.bits);
      showWarning('');
      persistConfig();
      syncUI();
    });
  });

  function changeBinaryChains(delta) {
    config.binaryChainCount = Math.min(80, Math.max(1, config.binaryChainCount + delta));
    persistConfig();
    syncUI();
  }

  els.btnBinLenDec.addEventListener('click', () => changeBinaryChains(-1));
  els.btnBinLenInc.addEventListener('click', () => changeBinaryChains(1));
  els.inputBinChains.addEventListener('change', () => {
    const val = parseInt(els.inputBinChains.value, 10);
    config.binaryChainCount = Number.isFinite(val) ? Math.min(80, Math.max(1, val)) : 6;
    persistConfig();
    syncUI();
  });

  els.binLayoutBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      config.binaryLayout = btn.dataset.layout;
      showWarning('');
      persistConfig();
      if (runtime.phase === 'EDITOR' && config.binaryLayout !== 'free') {
        goToIdle();
      }
      syncUI();
    });
  });

  els.btnBinPoolAll.addEventListener('click', () => {
    const bits = config.binaryBitLength;
    config.allowedBinariesByBits[bits] = generateAllBinaryStrings(bits);
    showWarning('');
    persistConfig();
    syncUI();
  });

  els.btnBinPoolNone.addEventListener('click', () => {
    config.allowedBinariesByBits[config.binaryBitLength] = [];
    persistConfig();
    syncUI();
  });

  // Tamaño de dígitos
  els.inputFontSize.addEventListener('input', () => {
    config.fontSize = Number(els.inputFontSize.value);
    els.fontSizeVal.textContent = `${config.fontSize} px`;
    persistConfig();
    if (runtime.phase === 'EDITOR') updateEditorSlotFontSizes();
    else if (runtime.phase === 'IDLE' && !runtime.zenPinned) renderIdlePreview();
  });

  els.btnFontSizeDefault.addEventListener('click', () => {
    config.fontSize = DEFAULT_FONT_SIZE;
    persistConfig();
    syncUI();
  });

  // Entrada estricta en Modo Lento
  els.answerInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      submitSlowAnswer();
      return;
    }

    if (normalizeEventKey(e) === config.hotkeys.cancel) {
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
    if (allowedControlKeys.has(e.key)) return;
    if (e.key.length !== 1) return;

    const lookup = window.CasilleroManager.getHotkeyLookup(
      config.discipline,
      config.binaryBitLength
    );
    const mapped = lookup[e.key.toLowerCase()];
    const isDirectDigit =
      config.discipline === 'binaries' ? /^[01]$/.test(e.key) : /^[0-9]$/.test(e.key);

    const toInsert = mapped ?? (isDirectDigit ? e.key : null);
    if (!toInsert) {
      e.preventDefault();
      return;
    }

    e.preventDefault();

    const input = els.answerInput;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const remainingRoom = runtime.fullSequence.length - (input.value.length - (end - start));

    if (toInsert.length > remainingRoom) return;

    input.value = input.value.slice(0, start) + toInsert + input.value.slice(end);
    const nextPos = start + toInsert.length;
    input.setSelectionRange(nextPos, nextPos);
    updateAnswerCounter();
  });

  // Editor
  els.btnOpenDecEditor.addEventListener('click', toggleEditor);
  els.btnOpenBinEditor.addEventListener('click', toggleEditor);
  els.btnCloseEditor.addEventListener('click', goToIdle);

  els.editorPanelSelect.addEventListener('change', () => {
    config[getActivePanelIdKey()] = els.editorPanelSelect.value || null;
    runtime.selectedSlots.clear();
    clearEditorHistory();
    persistConfig();
    renderEditor();
  });

  els.btnSavePanelAs.addEventListener('click', saveCurrentAsNewPanel);
  els.inputNewPanelName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveCurrentAsNewPanel();
    }
  });

  els.btnDeletePanel.addEventListener('click', () => {
    const active = getActivePanel();
    if (!active) return;
    panels = panels.filter((p) => p.id !== active.id);
    const fallback = getPanelsForDiscipline()[0] || null;
    config[getActivePanelIdKey()] = fallback ? fallback.id : null;
    if (!fallback) runtime.draftSlots = null;
    runtime.selectedSlots.clear();
    clearEditorHistory();
    persistPanels();
    persistConfig();
    renderEditor();
  });

  els.chkSnapGrid.addEventListener('change', () => {
    config.snapToGrid = els.chkSnapGrid.checked;
    els.selectGridStep.disabled = !config.snapToGrid;
    persistConfig();
  });

  els.selectGridStep.addEventListener('change', () => {
    const val = parseFloat(els.selectGridStep.value);
    config.gridSnapStep = Number.isFinite(val) ? val : 1;
    persistConfig();
  });

  // Exportar / Importar DB
  els.btnExportDb.addEventListener('click', async () => {
    const json = await window.SpeedMemoryDB.exportAll();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `speed-memory-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  els.btnImportDb.addEventListener('click', () => els.inputImportDb.click());
  els.inputImportDb.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = await window.SpeedMemoryDB.importAll(text);
      config = mergeConfig(imported.config);
      panels = mergePanels(imported.panels);
      runtime.draftSlots = null;
      await window.CasilleroManager.reload();
      syncUI();
      showWarning('');
    } catch {
      showWarning('No se pudo importar el archivo. Verifica que sea una copia válida.');
    } finally {
      els.inputImportDb.value = '';
    }
  });

  // Ejecución
  els.btnStart.addEventListener('click', startRound);
  els.btnCancelSlow.addEventListener('click', goToIdle);
  els.btnSubmitSlow.addEventListener('click', submitSlowAnswer);
  els.btnNextRound.addEventListener('click', startRound);
  els.answerInput.addEventListener('input', sanitizeAnswerInput);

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
      config.hotkeys[runtime.capturingHotkey] = normKey;
      runtime.capturingHotkey = null;
      runtime.startKeyArmed = false;
      persistConfig();
      renderHotkeySettings();
      syncHotkeyLabels();
      return;
    }

    // 2. Modal de Casillero abierto
    if (window.CasilleroManager.isOpen()) {
      if (normKey === hk.cancel || e.key === 'Escape') {
        e.preventDefault();
        window.CasilleroManager.close();
      }
      return;
    }

    const activeTag = document.activeElement?.tagName;
    const isTypingInOtherInput =
      (activeTag === 'INPUT' || activeTag === 'SELECT') &&
      document.activeElement.id !== 'answer-input';

    // Si estaba armada la tecla de inicio (modo "al soltar") y se pulsa otra tecla, desarmar
    if (runtime.startKeyArmed && normKey !== hk.start) {
      runtime.startKeyArmed = false;
    }

    // 3. Cancelar / Volver
    if (normKey === hk.cancel) {
      if (e.repeat) return;
      if (!els.hotkeysConfigBody.classList.contains('hidden')) {
        e.preventDefault();
        closeHotkeysPopover();
        return;
      }
      if (runtime.phase === 'EDITOR' && runtime.selectedSlots.size > 0) {
        e.preventDefault();
        runtime.selectedSlots.clear();
        updateSelectionVisuals();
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

      if (e.ctrlKey || e.metaKey) {
        if (keyLower === 'z') {
          e.preventDefault();
          if (e.shiftKey) redoEditor();
          else undoEditor();
          return;
        }
        if (keyLower === 'y') {
          e.preventDefault();
          redoEditor();
          return;
        }
        if (keyLower === 'a') {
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

      if (
        !e.repeat &&
        (normKey === hk.casillero || normKey === hk.zen || normKey === hk.history)
      ) {
        e.preventDefault();
        flashEditorExitHint();
        return;
      }

      const step = e.shiftKey ? 0.1 : Number(config.gridSnapStep) || 1;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeSelectedSlots(-step, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeSelectedSlots(step, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeSelectedSlots(0, -step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeSelectedSlots(0, step);
      }
      return;
    }

    if (e.repeat) return;

    // 5. Pantallas de espera / resultado / historial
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

      if (normKey === hk.zen) {
        e.preventDefault();
        toggleZenPinned();
      } else if (normKey === hk.casillero) {
        e.preventDefault();
        window.CasilleroManager.open(config.discipline, config.binaryBitLength);
      } else if (normKey === hk.history) {
        if (config.mode === 'fast') {
          e.preventDefault();
          toggleHistoryView();
        }
      } else if (normKey === hk.time1) {
        e.preventDefault();
        config.duration = 1;
        persistConfig();
        syncUI();
      } else if (normKey === hk.time4) {
        e.preventDefault();
        config.duration = 4;
        persistConfig();
        syncUI();
      } else if (e.key === '+' || e.key === 'ArrowUp') {
        e.preventDefault();
        config.discipline === 'decimals' ? changeDecimalLength(1) : changeBinaryChains(1);
      } else if (e.key === '-' || e.key === 'ArrowDown') {
        e.preventDefault();
        config.discipline === 'decimals' ? changeDecimalLength(-1) : changeBinaryChains(-1);
      }
      return;
    }

    // 6. Respuesta Modo Lento
    if (runtime.phase === 'RECALL' && (e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      submitSlowAnswer();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (config.startTrigger !== 'keyup' || !runtime.startKeyArmed) return;
    if (runtime.capturingHotkey || window.CasilleroManager.isOpen()) {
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
  async function init() {
    await window.SpeedMemoryDB.init();
    await window.CasilleroManager.init();
    const savedConfig = await window.SpeedMemoryDB.get('config', null);
    const savedPanels = await window.SpeedMemoryDB.get('panels', null);

    config = mergeConfig(savedConfig);
    panels = mergePanels(savedPanels);
    persistPanels();
    initCanvasMarquee();
    initEditorZoom();
    initZenFocalMark();
    syncUI();
  }

  init();
})();