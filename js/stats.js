(() => {
  const MAX_SESSIONS = 10000;
  const MAX_IMPORT_SESSIONS = 10500;
  const CAS_DRILL_SRS_KEY = 'sm_casillero_srs_v1';
  const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
  const VALID_DISCIPLINES = new Set(['decimals', 'binaries', 'hex', 'figures', 'matrices', 'cards']);

  let sessions = [];
  let clearConfirmTimer = null;
  let clearCasConfirmTimer = null;

  const ui = {
    open: false,
    discipline: 'decimals',
    tab: 'casillero', // 'casillero' | 'overview' | 'elements' | 'log'
    range: 'all', // '7' | '30' | 'all'
    durationFilter: 'all',
    lengthFilter: 'all',
    metric: 'accuracy', // 'accuracy' | 'hits'
    granularity: '2', // '1' | '2' | '3'
    granularityAutoPicked: false,
    minSeen: 1,
    search: '',
    confirmClear: false,
    lastWorstCodes: [],
    casFormat: '',
    casSearch: '',
    casActiveOnly: false,
    confirmCasClear: false,
    lastCasSlowestCodes: [],
    lastCasFormat: '',
    selectedCasCode: '',
    casChartView: 'all', // 'all' | 'last100' | 'last20'
    casDrillCount: (() => {
      try {
        const n = parseInt(localStorage.getItem('sm_stats_cas_drill_count') || '12', 10);
        return Number.isFinite(n) && n >= 3 ? Math.min(504, n) : 12;
      } catch {
        return 12;
      }
    })()
  };

  const els = {
    modal: document.getElementById('stats-modal'),
    btnClose: document.getElementById('btn-close-stats'),
    discBtns: document.querySelectorAll('.stats-disc-btn'),
    numSysBar: document.getElementById('stats-num-sys-bar'),
    numSysBtns: document.querySelectorAll('.stats-num-sys-btn'),
    tabBtns: document.querySelectorAll('.stats-tab-btn'),
    filtersBar: document.querySelector('#stats-modal .stats-filters-bar'),
    rangeBtns: document.querySelectorAll('.stats-range-btn'),
    filterDuration: document.getElementById('stats-filter-duration'),
    filterLength: document.getElementById('stats-filter-length'),

    emptyState: document.getElementById('stats-empty-state'),
    viewOverview: document.getElementById('stats-view-overview'),
    viewElements: document.getElementById('stats-view-elements'),
    viewCasillero: document.getElementById('stats-view-casillero'),
    viewLog: document.getElementById('stats-view-log'),

    casFormatSelect: document.getElementById('stats-cas-format'),
    casDrillGroup: document.getElementById('stats-cas-drill-group'),
    casDrillCountInput: document.getElementById('stats-cas-drill-count'),
    btnCasDrill: document.getElementById('btn-stats-cas-drill'),
    btnCasDrillTail: document.getElementById('btn-stats-cas-drill-tail'),
    btnCasClear: document.getElementById('btn-stats-cas-clear'),
    casEmpty: document.getElementById('stats-cas-empty'),
    casContent: document.getElementById('stats-cas-content'),
    casSearch: document.getElementById('stats-cas-search'),
    btnCasActiveOnly: document.getElementById('btn-stats-cas-active-only'),
    casAll: document.getElementById('stats-cas-all'),

    kpiGrid: document.getElementById('stats-kpi-grid'),
    metricBtns: document.querySelectorAll('.stats-metric-btn'),
    chartSubtitle: document.getElementById('stats-chart-subtitle'),
    chartWrap: document.getElementById('stats-chart-wrap'),
    chartCaption: document.getElementById('stats-chart-caption'),
    combosBody: document.getElementById('stats-combos-body'),

    granBtns: document.querySelectorAll('.stats-gran-btn'),
    minSeenSelect: document.getElementById('stats-min-seen'),
    elementsSearch: document.getElementById('stats-elements-search'),
    btnDrillWorst: document.getElementById('btn-stats-drill-worst'),
    worstList: document.getElementById('stats-worst-list'),
    bestList: document.getElementById('stats-best-list'),
    allCount: document.getElementById('stats-all-count'),
    allElements: document.getElementById('stats-all-elements'),

    logCount: document.getElementById('stats-log-count'),
    btnClear: document.getElementById('btn-stats-clear'),
    logList: document.getElementById('stats-log-list')
  };

  // --- VALIDACIÓN DEFENSIVA ---
  function isPlainObj(v) {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
    if (Object.prototype.toString.call(v) !== '[object Object]') return false;
    const proto = Object.getPrototypeOf(v);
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
    if (!isPlainObj(obj)) return true;
    const keys = Object.getOwnPropertyNames(obj);
    for (let i = 0; i < keys.length; i++) {
      if (DANGEROUS_KEYS.has(keys[i])) return true;
      if (hasDangerousKeys(obj[keys[i]], depth + 1)) return true;
    }
    return false;
  }

  function sanitizeItemEntries(arr, maxLen = 250) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    const limit = Math.min(arr.length, maxLen);
    for (let i = 0; i < limit; i++) {
      const it = arr[i];
      if (!isPlainObj(it) || typeof it.code !== 'string') continue;
      const code = it.code.trim().slice(0, 16);
      if (!code || !/^[0-9a-zA-Z_|-]+$/.test(code)) continue;
      const entry = { code, ok: Boolean(it.ok) };
      if (typeof it.typed === 'string') {
        entry.typed = it.typed.replace(/[<>"'&]/g, '').slice(0, 16);
      }
      out.push(entry);
    }
    return out;
  }

  function validateStatsPayload(raw) {
    if (!Array.isArray(raw)) return null;
    if (raw.length > MAX_IMPORT_SESSIONS || hasDangerousKeys(raw)) return null;

    const clean = [];
    for (let i = 0; i < raw.length; i++) {
      const s = raw[i];
      if (!isPlainObj(s)) return null;
      if (!VALID_DISCIPLINES.has(s.discipline)) return null;
      if (s.mode !== 'slow') continue;

      const ts = Number(s.ts);
      const length = parseInt(s.length, 10);
      const duration = Math.round(Number(s.duration) * 10) / 10;
      const hits = parseInt(s.hits, 10);
      const total = parseInt(s.total, 10);
      if (
        !Number.isFinite(ts) ||
        ts <= 0 ||
        !Number.isFinite(length) ||
        length <= 0 ||
        length > 504 ||
        !Number.isFinite(duration) ||
        duration <= 0 ||
        duration > 600 ||
        !Number.isFinite(hits) ||
        hits < 0 ||
        !Number.isFinite(total) ||
        total <= 0 ||
        hits > total
      ) {
        return null;
      }

      const chunkSize = Number.isFinite(Number(s.chunkSize))
        ? Math.max(1, Math.min(8, parseInt(s.chunkSize, 10)))
        : 2;
      const accuracy = Math.round((hits / total) * 1000) / 10;
      const id =
        typeof s.id === 'string' && /^[a-zA-Z0-9_.-]{1,48}$/.test(s.id.trim())
          ? s.id.trim()
          : `s_${ts}_${i}`;

      clean.push({
        id,
        ts,
        discipline: s.discipline,
        mode: 'slow',
        length,
        duration,
        grouping: typeof s.grouping === 'string' ? s.grouping.slice(0, 16) : String(chunkSize),
        chunkSize,
        hits,
        total,
        accuracy,
        perfect: Boolean(s.perfect) && hits === total,
        items: sanitizeItemEntries(s.items, 250),
        units: sanitizeItemEntries(s.units, 250)
      });
    }

    clean.sort((a, b) => a.ts - b.ts);
    return clean.slice(-MAX_SESSIONS);
  }

  // --- UTILIDADES ---
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeSearch(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function formatPct(val) {
    if (!Number.isFinite(val)) return '0%';
    return (Math.round(val * 10) / 10).toString().replace('.0', '') + '%';
  }

  function formatDateShort(ts) {
    const d = new Date(ts);
    try {
      return d.toLocaleString('es-ES', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return d.toISOString().slice(5, 16).replace('T', ' ');
    }
  }

  function formatDateAxis(ts) {
    const d = new Date(ts);
    try {
      return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    } catch {
      return d.toISOString().slice(5, 10);
    }
  }

  function getStatsCardColorMode() {
    try {
      const raw = localStorage.getItem('speed_memory_boot_cache_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Number(parsed?.config?.cardColorMode) === 2) return 2;
      }
    } catch {}
    return 4;
  }

  function formatSuitTokenHtmlForStats(suitId, colorMode = getStatsCardColorMode()) {
    const cls =
      colorMode === 4
        ? suitId === 'H'
          ? 'card-suit-red'
          : suitId === 'D'
            ? 'card-suit-blue'
            : suitId === 'C'
              ? 'card-suit-green'
              : 'card-suit-dark'
        : suitId === 'H' || suitId === 'D'
          ? 'card-suit-red'
          : 'card-suit-dark';
    const icon =
      window.SpeedMemoryCardSuits?.renderIconHTML?.(suitId, colorMode) || escapeHtml(suitId);
    return `<span class="card-suit ${cls}">${icon}</span>`;
  }

  function formatCardTokenHtmlForStats(cardId, colorMode = getStatsCardColorMode()) {
    const str = String(cardId || '');
    const suitId = str.slice(-1);
    const rank = str.slice(0, -1);
    return `<span class="card-token"><span class="card-rank">${escapeHtml(rank)}</span>${formatSuitTokenHtmlForStats(suitId, colorMode)}</span>`;
  }

  function formatCardSuitSeqHtmlForStats(seqStr, colorMode = getStatsCardColorMode()) {
    return `<span class="card-suit-seq">${String(seqStr || '')
      .split('')
      .map((suitId) => formatSuitTokenHtmlForStats(suitId, colorMode))
      .join('')}</span>`;
  }

  function getCasilleroWord(discipline, code, format = '') {
    try {
      const cas = window.CasilleroManager?.getData?.();
      if (!cas) return '';
      if (discipline === 'cards') {
        const subKey = format || 'cards52';
        let w = (window.CasilleroManager?.getWordForDrill?.('cards', code, subKey) || '').trim();
        if (!w && subKey === 'cards52') {
          const pao = window.CasilleroManager?.getCardPao?.(code);
          if (pao && (pao.p || pao.a || pao.o)) {
            w = [pao.p, pao.a, pao.o].filter(Boolean).join(' · ');
          }
        }
        return w;
      }
      if (discipline === 'decimals') {
        return (cas.decimals?.words?.[code] || '').trim();
      }
      if (discipline === 'hex') {
        const norm = String(code || '').trim().toUpperCase();
        return (cas.hex?.words?.[norm] || '').trim();
      }
      if (discipline === 'binaries' && typeof code === 'string' && /^[01]{2,5}$/.test(code)) {
        return window.CasilleroManager?.getBinaryDisplayWord?.(code, code.length) || '';
      }
      return '';
    } catch {
      return '';
    }
  }

  function resetClearConfirm() {
    if (clearConfirmTimer) {
      clearTimeout(clearConfirmTimer);
      clearConfirmTimer = null;
    }
    ui.confirmClear = false;
    if (clearCasConfirmTimer) {
      clearTimeout(clearCasConfirmTimer);
      clearCasConfirmTimer = null;
    }
    ui.confirmCasClear = false;
  }

  // --- PERSISTENCIA ---
  async function loadFromDB() {
    const saved = await window.SpeedMemoryDB.get('stats', []);
    const validated = validateStatsPayload(saved);
    sessions = validated || [];
  }

  async function saveToDB(options = {}) {
    if (sessions.length > MAX_SESSIONS) {
      sessions = sessions.slice(-MAX_SESSIONS);
    }
    await window.SpeedMemoryDB.set('stats', sessions, options);
  }

  function recordAttempt({
    discipline,
    mode,
    length,
    duration,
    grouping,
    chunkSize,
    items,
    expected,
    typed,
    cardExpected,
    cardTyped
  }) {
    // Solo registrar intentos que impliquen rellenar (Modo Lento)
    if (mode !== 'slow') return;
    if (!VALID_DISCIPLINES.has(discipline)) return;
    if (discipline !== 'cards' && (typeof expected !== 'string' || expected.length === 0)) return;

    const itemResults = [];
    const unitResults = [];
    let hits = 0;
    let total = 0;
    let isPerfect = false;

    if (discipline === 'cards') {
      const expCards = Array.isArray(cardExpected) && cardExpected.length > 0 ? cardExpected : Array.isArray(items) ? items : [];
      const typCards = Array.isArray(cardTyped) ? cardTyped : [];
      if (expCards.length === 0) return;
      total = expCards.length;
      for (let i = 0; i < total; i++) {
        const expId = String(expCards[i] || '');
        const typId = typCards[i] ? String(typCards[i]) : '—';
        const ok = typId === expId;
        if (ok) hits++;
        itemResults.push({ code: expId, ok, typed: typId });
        unitResults.push({ code: expId, ok });
      }
      isPerfect = hits === total && typCards.length === total;
    } else {
      const safeTyped = typeof typed === 'string' ? typed : '';
      const safeItems = Array.isArray(items) && items.length > 0 ? items : [expected];
      let cursor = 0;

      safeItems.forEach((chunkStr) => {
        const len = chunkStr.length;
        let chunkOk = true;
        let typedChunk = '';

        for (let i = 0; i < len; i++) {
          const expCh = chunkStr[i];
          const typCh = safeTyped[cursor++];
          const charOk = typCh === expCh;
          if (charOk) hits++;
          else chunkOk = false;
          typedChunk += typCh ?? '—';
          unitResults.push({ code: expCh, ok: charOk });
        }

        itemResults.push({
          code: chunkStr,
          ok: chunkOk,
          typed: typedChunk
        });
      });

      total = expected.length;
      isPerfect = hits === total && safeTyped.length === total;
    }

    const accuracy = Math.round((hits / total) * 1000) / 10;
    const ts = Date.now();
    const record = {
      id: `s_${ts}_${Math.random().toString(36).slice(2, 7)}`,
      ts,
      discipline,
      mode: 'slow',
      length: Number(length) || total,
      duration: Math.round(Number(duration) * 10) / 10 || 1,
      grouping: String(grouping || chunkSize || 2),
      chunkSize: Number(chunkSize) || 1,
      hits,
      total,
      accuracy,
      perfect: isPerfect,
      items: itemResults,
      units: unitResults
    };

    const wasBelowLimit = sessions.length < MAX_SESSIONS;
    sessions.push(record);
    if (sessions.length > MAX_SESSIONS) {
      sessions = sessions.slice(-MAX_SESSIONS);
    }
    saveToDB();

    if (ui.open) {
      renderAll();
    }

    return {
      count: sessions.length,
      reachedLimit: wasBelowLimit && sessions.length >= MAX_SESSIONS,
      atLimit: sessions.length >= MAX_SESSIONS
    };
  }

  // --- FILTRADO ---
  function getDisciplineSessions() {
    return sessions.filter((s) => s.discipline === ui.discipline);
  }

  function getRangeFilteredSessions() {
    const discList = getDisciplineSessions();
    if (ui.range === 'all') return discList;
    const days = Number(ui.range);
    if (!Number.isFinite(days) || days <= 0) return discList;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return discList.filter((s) => s.ts >= cutoff);
  }

  function getFilteredSessions() {
    let list = getRangeFilteredSessions();
    if (ui.durationFilter !== 'all') {
      const targetDur = Number(ui.durationFilter);
      list = list.filter((s) => s.duration === targetDur);
    }
    if (ui.lengthFilter !== 'all') {
      const targetLen = Number(ui.lengthFilter);
      list = list.filter((s) => s.length === targetLen);
    }
    return list;
  }

  function syncFilterSelects() {
    const base = getRangeFilteredSessions();
    const durations = Array.from(new Set(base.map((s) => s.duration))).sort((a, b) => a - b);
    const lengths = Array.from(new Set(base.map((s) => s.length))).sort((a, b) => a - b);

    if (ui.durationFilter !== 'all' && !durations.includes(Number(ui.durationFilter))) {
      ui.durationFilter = 'all';
    }
    if (ui.lengthFilter !== 'all' && !lengths.includes(Number(ui.lengthFilter))) {
      ui.lengthFilter = 'all';
    }

    if (els.filterDuration) {
      els.filterDuration.innerHTML = '<option value="all">Todos</option>';
      durations.forEach((dur) => {
        const opt = document.createElement('option');
        opt.value = String(dur);
        opt.textContent = `${dur} s`;
        if (ui.durationFilter === String(dur)) opt.selected = true;
        els.filterDuration.appendChild(opt);
      });
    }

    if (els.filterLength) {
      const unitWord = ui.discipline === 'cards' ? 'cartas' : ui.discipline === 'binaries' ? 'bits' : 'dígitos';
      els.filterLength.innerHTML = '<option value="all">Todas</option>';
      lengths.forEach((len) => {
        const opt = document.createElement('option');
        opt.value = String(len);
        opt.textContent = `${len} ${unitWord}`;
        if (ui.lengthFilter === String(len)) opt.selected = true;
        els.filterLength.appendChild(opt);
      });
    }
  }

  // --- RENDERIZADO: EVOLUCIÓN ---
  function renderOverview(filtered) {
    const totalAttempts = filtered.length;
    const perfectCount = filtered.filter((s) => s.perfect).length;
    const perfectRate = totalAttempts > 0 ? (perfectCount / totalAttempts) * 100 : 0;
    const avgAccuracy =
      totalAttempts > 0
        ? filtered.reduce((acc, s) => acc + s.accuracy, 0) / totalAttempts
        : 0;
    const avgHits =
      totalAttempts > 0
        ? filtered.reduce((acc, s) => acc + s.hits, 0) / totalAttempts
        : 0;

    // Racha actual y mejor racha perfecta
    let bestStreak = 0;
    let curStreak = 0;
    filtered.forEach((s) => {
      if (s.perfect) {
        curStreak++;
        if (curStreak > bestStreak) bestStreak = curStreak;
      } else {
        curStreak = 0;
      }
    });

    // Récord perfecto (mayor longitud al 100%, desempatando por menor tiempo)
    let bestPerfect = null;
    filtered.forEach((s) => {
      if (!s.perfect) return;
      if (
        !bestPerfect ||
        s.length > bestPerfect.length ||
        (s.length === bestPerfect.length && s.duration < bestPerfect.duration)
      ) {
        bestPerfect = s;
      }
    });

    const unitShort = ui.discipline === 'cards' ? 'cartas' : ui.discipline === 'binaries' ? 'bits' : 'díg.';
    const recordMain = bestPerfect ? `${bestPerfect.length} ${unitShort}` : '—';
    const recordSub = bestPerfect ? `en ${bestPerfect.duration} s (100%)` : 'Sin intento perfecto aún';

    els.kpiGrid.innerHTML = `
      <div class="stats-kpi-card">
        <span class="stats-kpi-label">Intentos</span>
        <strong class="stats-kpi-value">${totalAttempts}</strong>
        <span class="stats-kpi-sub">${perfectCount} perfectos (${formatPct(perfectRate)})</span>
      </div>
      <div class="stats-kpi-card">
        <span class="stats-kpi-label">Consistencia media</span>
        <strong class="stats-kpi-value accent">${formatPct(avgAccuracy)}</strong>
        <span class="stats-kpi-sub">Mejor racha 100%: ${bestStreak}</span>
      </div>
      <div class="stats-kpi-card">
        <span class="stats-kpi-label">Récord perfecto</span>
        <strong class="stats-kpi-value stats-val-success">${recordMain}</strong>
        <span class="stats-kpi-sub">${recordSub}</span>
      </div>
      <div class="stats-kpi-card">
        <span class="stats-kpi-label">Aciertos por intento</span>
        <strong class="stats-kpi-value">${(Math.round(avgHits * 10) / 10)}</strong>
        <span class="stats-kpi-sub">Media de ${ui.discipline === 'cards' ? 'cartas acertadas' : ui.discipline === 'binaries' ? 'bits acertados' : 'dígitos acertados'}</span>
      </div>
    `;

    renderProgressChart(filtered);
    renderCombosTable(filtered);
  }

  function renderProgressChart(filtered) {
    els.metricBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.metric === ui.metric);
    });

    const isAcc = ui.metric === 'accuracy';
    const unitWord = ui.discipline === 'cards' ? 'cartas' : ui.discipline === 'binaries' ? 'bits' : 'dígitos';
    if (els.chartSubtitle) {
      els.chartSubtitle.textContent = isAcc
        ? 'Evolución del porcentaje de aciertos (línea discontinua = tendencia)'
        : `Evolución de ${ui.discipline === 'cards' ? 'cartas acertadas' : ui.discipline === 'binaries' ? 'bits acertados' : 'dígitos acertados'} por intento (puntos verdes = 100% perfecto)`;
    }

    if (filtered.length === 0) {
      els.chartWrap.innerHTML = '<div class="stats-chart-empty">Sin datos para este filtro.</div>';
      els.chartCaption.textContent = '';
      return;
    }

    // Mostrar hasta los últimos 60 puntos para mantener la gráfica legible
    const data = filtered.slice(-60);
    const W = 720;
    const H = 220;
    const padL = 42;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = isAcc
      ? 100
      : Math.max(4, ...data.map((s) => Math.max(s.length, s.hits)));

    const getVal = (s) => (isAcc ? s.accuracy : s.hits);
    const xAt = (idx) =>
      data.length === 1 ? padL + plotW / 2 : padL + (idx / (data.length - 1)) * plotW;
    const yAt = (val) => padT + plotH - (Math.max(0, Math.min(maxVal, val)) / maxVal) * plotH;

    // Líneas guía horizontales
    const ticks = isAcc
      ? [0, 25, 50, 75, 100]
      : [0, Math.round(maxVal * 0.25), Math.round(maxVal * 0.5), Math.round(maxVal * 0.75), maxVal];
    const uniqueTicks = Array.from(new Set(ticks));

    let gridSvg = '';
    uniqueTicks.forEach((t) => {
      const y = yAt(t).toFixed(1);
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="stats-grid-line" />`;
      gridSvg += `<text x="${padL - 8}" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end" class="stats-axis-text">${isAcc ? t + '%' : t}</text>`;
    });

    // Etiquetas eje X (primero, medio, último)
    let xAxisSvg = '';
    const xIndices =
      data.length === 1
        ? [0]
        : data.length === 2
          ? [0, 1]
          : [0, Math.floor((data.length - 1) / 2), data.length - 1];
    xIndices.forEach((idx) => {
      const x = xAt(idx).toFixed(1);
      const anchor = idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle';
      xAxisSvg += `<text x="${x}" y="${H - 8}" text-anchor="${anchor}" class="stats-axis-text">${formatDateAxis(data[idx].ts)}</text>`;
    });

    // Polilínea principal y área suave
    const coords = data.map((s, idx) => ({
      x: xAt(idx),
      y: yAt(getVal(s)),
      session: s
    }));

    const linePath = coords
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

    // Media móvil (ventana de 5 intentos) para ver la consistencia real
    let trendSvg = '';
    if (data.length >= 4) {
      const windowSize = Math.min(5, Math.max(3, Math.floor(data.length / 3)));
      const trendPts = data.map((_, idx) => {
        const start = Math.max(0, idx - windowSize + 1);
        let sum = 0;
        for (let k = start; k <= idx; k++) sum += getVal(data[k]);
        const avg = sum / (idx - start + 1);
        return { x: xAt(idx), y: yAt(avg) };
      });
      const trendPath = trendPts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      trendSvg = `<path d="${trendPath}" class="stats-trend-line" fill="none" />`;
    }

    // Puntos interactivos
    const pointsSvg = coords
      .map((p, idx) => {
        const cls = p.session.perfect
          ? 'stats-pt stats-pt-perfect'
          : p.session.accuracy >= 70
            ? 'stats-pt'
            : 'stats-pt stats-pt-low';
        return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${data.length > 35 ? 3.5 : 4.6}" class="${cls}" data-pt-idx="${idx}" />`;
      })
      .join('');

    els.chartWrap.innerHTML = `
      <svg class="stats-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Gráfico de evolución">
        <defs>
          <linearGradient id="statsAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28" />
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${xAxisSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#statsAreaGrad)" />` : ''}
        ${coords.length > 1 ? `<path d="${linePath}" class="stats-main-line" fill="none" />` : ''}
        ${trendSvg}
        ${pointsSvg}
      </svg>
    `;

    const showCaptionFor = (s) => {
      if (!s) return;
      const perf = s.perfect ? ' · ¡Perfecto!' : '';
      els.chartCaption.textContent = `${formatDateShort(s.ts)} · ${s.length} ${unitWord} en ${s.duration} s · ${s.hits}/${s.total} (${formatPct(s.accuracy)})${perf}`;
    };

    showCaptionFor(data[data.length - 1]);

    els.chartWrap.querySelectorAll('.stats-pt').forEach((ptEl) => {
      const idx = Number(ptEl.dataset.ptIdx);
      const handler = () => showCaptionFor(data[idx]);
      ptEl.addEventListener('mouseenter', handler);
      ptEl.addEventListener('click', handler);
    });
  }

  function renderCombosTable(filtered) {
    const groups = new Map();
    filtered.forEach((s) => {
      const key = `${s.length}|${s.duration}`;
      if (!groups.has(key)) {
        groups.set(key, { length: s.length, duration: s.duration, list: [] });
      }
      groups.get(key).list.push(s);
    });

    const rows = Array.from(groups.values()).sort((a, b) => {
      if (b.list.length !== a.list.length) return b.list.length - a.list.length;
      if (a.duration !== b.duration) return a.duration - b.duration;
      return b.length - a.length;
    });

    if (rows.length === 0) {
      els.combosBody.innerHTML =
        '<tr><td colspan="5" class="stats-table-empty">Sin combinaciones registradas.</td></tr>';
      return;
    }

    els.combosBody.innerHTML = '';
    const frag = document.createDocumentFragment();

    rows.forEach((grp) => {
      const count = grp.list.length;
      const avgAcc = grp.list.reduce((sum, s) => sum + s.accuracy, 0) / count;
      const perfCount = grp.list.filter((s) => s.perfect).length;
      const perfPct = (perfCount / count) * 100;

      let trendHtml = '<span class="subtle">—</span>';
      if (count >= 4) {
        const half = Math.floor(count / 2);
        const firstAvg =
          grp.list.slice(0, half).reduce((sum, s) => sum + s.accuracy, 0) / half;
        const recentSlice = grp.list.slice(-half);
        const recentAvg =
          recentSlice.reduce((sum, s) => sum + s.accuracy, 0) / recentSlice.length;
        const delta = Math.round((recentAvg - firstAvg) * 10) / 10;

        if (delta >= 2) {
          trendHtml = `<span class="stats-trend-up">↑ +${delta}%</span>`;
        } else if (delta <= -2) {
          trendHtml = `<span class="stats-trend-down">↓ ${delta}%</span>`;
        } else {
          trendHtml = '<span class="subtle">Estable</span>';
        }
      }

      const tr = document.createElement('tr');
      tr.className = 'stats-combo-row';
      tr.title = 'Pulsa para filtrar la gráfica a esta configuración';
      const comboUnit = ui.discipline === 'cards' ? 'cartas' : ui.discipline === 'binaries' ? 'bits' : 'dígitos';
      tr.innerHTML = `
        <td><strong>${grp.length} ${comboUnit}</strong> <span class="subtle">· ${grp.duration} s</span></td>
        <td class="stats-mono">${count}</td>
        <td class="stats-mono">${formatPct(avgAcc)}</td>
        <td class="stats-mono">${perfCount}/${count} <span class="subtle">(${formatPct(perfPct)})</span></td>
        <td class="stats-mono">${trendHtml}</td>
      `;
      tr.addEventListener('click', () => {
        ui.durationFilter = String(grp.duration);
        ui.lengthFilter = String(grp.length);
        renderAll();
      });
      frag.appendChild(tr);
    });

    els.combosBody.appendChild(frag);
  }

  // --- RENDERIZADO: ANÁLISIS DE NÚMEROS / ELEMENTOS ---
  function aggregateElements(filtered, gran) {
    const map = new Map();
    const targetLen = Number(gran);

    const recordCode = (code, ok) => {
      if (!map.has(code)) {
        map.set(code, { code, hits: 0, misses: 0, seen: 0 });
      }
      const stat = map.get(code);
      stat.seen++;
      if (ok) stat.hits++;
      else stat.misses++;
    };

    filtered.forEach((s) => {
      if (ui.discipline === 'cards') {
        (s.items || []).forEach((it) => recordCode(it.code, it.ok));
      } else if (targetLen === 1) {
        const src = Array.isArray(s.units) && s.units.length > 0 ? s.units : s.items;
        src.forEach((u) => {
          if (u.code.length === 1) recordCode(u.code, u.ok);
        });
      } else {
        (s.items || []).forEach((it) => {
          if (it.code.length === targetLen) recordCode(it.code, it.ok);
        });
      }
    });

    const out = Array.from(map.values()).map((st) => ({
      ...st,
      accuracy: st.seen > 0 ? (st.hits / st.seen) * 100 : 0,
      word: getCasilleroWord(ui.discipline, st.code, ui.discipline === 'cards' ? 'cards52' : '')
    }));

    return out;
  }

  function autoPickBestGranularity(filtered) {
    if (ui.discipline === 'cards') return '1';
    const counts = {
      '2': aggregateElements(filtered, '2').length,
      '3': aggregateElements(filtered, '3').length,
      '1': aggregateElements(filtered, '1').length
    };
    if (counts['2'] > 0) return '2';
    if (counts['3'] > 0) return '3';
    return '1';
  }

  function renderRankRow(item, variant) {
    const row = document.createElement('div');
    row.className = `stats-rank-row stats-rank-${variant}`;
    const wordHtml = item.word
      ? `<span class="stats-rank-word">${escapeHtml(item.word)}</span>`
      : '';
    const detail =
      variant === 'worst'
        ? `${item.misses} ${item.misses === 1 ? 'fallo' : 'fallos'} de ${item.seen}`
        : `${item.hits}/${item.seen} aciertos`;

    const codeHtml =
      ui.discipline === 'cards'
        ? formatCardTokenHtmlForStats(item.code)
        : escapeHtml(item.code);

    row.innerHTML = `
      <div class="stats-rank-main">
        <span class="stats-code-pill">${codeHtml}</span>
        ${wordHtml}
        <span class="stats-rank-detail">${detail}</span>
        <strong class="stats-rank-pct">${formatPct(item.accuracy)}</strong>
      </div>
      <div class="stats-bar-track">
        <div class="stats-bar-fill" style="width:${Math.max(4, Math.round(item.accuracy))}%"></div>
      </div>
    `;
    return row;
  }

  function renderElements(filtered) {
    if (!ui.granularityAutoPicked) {
      ui.granularity = autoPickBestGranularity(filtered);
      ui.granularityAutoPicked = true;
    }

    const granLabels =
      ui.discipline === 'cards'
        ? { '1': 'Cartas (52)', '2': '—', '3': '—' }
        : ui.discipline === 'hex'
          ? { '1': 'Dígitos (0–F)', '2': 'Parejas (00–FF)', '3': 'Tríos (000–FFF)' }
          : ui.discipline === 'binaries'
            ? { '1': 'Bits (0–1)', '2': 'Grupos de 2', '3': 'Grupos de 3' }
            : { '1': 'Dígitos (0–9)', '2': 'Grupos de 2', '3': 'Grupos de 3' };

    els.granBtns.forEach((btn) => {
      const g = btn.dataset.gran;
      if (granLabels[g]) btn.textContent = granLabels[g];
      const hideGran = ui.discipline === 'cards' && g !== '1';
      btn.classList.toggle('hidden', hideGran);
      btn.classList.toggle('active', g === ui.granularity);
    });
    if (els.minSeenSelect) els.minSeenSelect.value = String(ui.minSeen);
    if (els.elementsSearch) {
      els.elementsSearch.placeholder =
        ui.discipline === 'cards' ? 'Buscar carta o palabra...' : 'Buscar número o palabra...';
    }
    const worstSubEl = document.getElementById('stats-worst-sub');
    if (worstSubEl) {
      worstSubEl.textContent =
        ui.discipline === 'cards'
          ? 'Cartas con menor tasa de acierto'
          : 'Números con menor tasa de acierto';
    }
    const bestSubEl = document.getElementById('stats-best-sub');
    if (bestSubEl) {
      bestSubEl.textContent =
        ui.discipline === 'cards'
          ? 'Cartas con mayor tasa de acierto'
          : 'Números con mayor tasa de acierto';
    }

    const allAgg = aggregateElements(filtered, ui.granularity);
    const query = normalizeSearch(ui.search);
    const eligible = allAgg.filter((item) => {
      if (item.seen < ui.minSeen) return false;
      if (query) {
        const matchCode = normalizeSearch(item.code).includes(query);
        const matchWord = normalizeSearch(item.word).includes(query);
        if (!matchCode && !matchWord) return false;
      }
      return true;
    });

    // Peores (con al menos 1 fallo)
    const worst = eligible
      .filter((item) => item.misses > 0)
      .sort((a, b) => {
        if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
        if (b.misses !== a.misses) return b.misses - a.misses;
        return b.seen - a.seen;
      });

    // Mejores (con al menos 1 acierto)
    const best = eligible
      .filter((item) => item.hits > 0)
      .sort((a, b) => {
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        if (b.hits !== a.hits) return b.hits - a.hits;
        return b.seen - a.seen;
      });

    ui.lastWorstCodes = worst.slice(0, 20).map((it) => it.code);
    if (els.btnDrillWorst) {
      const canDrill =
        ['decimals', 'binaries', 'hex', 'cards'].includes(ui.discipline) &&
        ui.lastWorstCodes.length > 0;
      els.btnDrillWorst.disabled = !canDrill;
      els.btnDrillWorst.textContent =
        canDrill ? `Entrenar estos (${ui.lastWorstCodes.length})` : 'Entrenar estos';
    }

    els.worstList.innerHTML = '';
    if (worst.length === 0) {
      els.worstList.innerHTML =
        '<div class="stats-mini-empty">Sin fallos registrados en esta categoría y filtro.</div>';
    } else {
      const frag = document.createDocumentFragment();
      worst.slice(0, 10).forEach((item) => frag.appendChild(renderRankRow(item, 'worst')));
      els.worstList.appendChild(frag);
    }

    els.bestList.innerHTML = '';
    if (best.length === 0) {
      els.bestList.innerHTML =
        '<div class="stats-mini-empty">Sin elementos suficientes para este filtro.</div>';
    } else {
      const frag = document.createDocumentFragment();
      best.slice(0, 10).forEach((item) => frag.appendChild(renderRankRow(item, 'best')));
      els.bestList.appendChild(frag);
    }

    // Rejilla completa ordenada por tasa de acierto ascendente (para detectar puntos débiles)
    const sortedAll = [...eligible].sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      return a.code.localeCompare(b.code, 'es');
    });

    if (els.allCount) {
      els.allCount.textContent = `(${sortedAll.length} elementos con ≥ ${ui.minSeen} apariciones)`;
    }

    els.allElements.innerHTML = '';
    if (sortedAll.length === 0) {
      els.allElements.innerHTML =
        '<div class="stats-mini-empty">Todavía no hay elementos registrados en esta agrupación.</div>';
    } else {
      const frag = document.createDocumentFragment();
      sortedAll.forEach((item) => {
        const tone =
          item.accuracy >= 85 ? 'good' : item.accuracy >= 55 ? 'mid' : 'bad';
        const chip = document.createElement('div');
        chip.className = `stats-el-chip tone-${tone}`;
        chip.title = `${item.code}${item.word ? ' · ' + item.word : ''}: ${item.hits}/${item.seen} aciertos (${formatPct(item.accuracy)})`;
        chip.innerHTML = `
          <div class="stats-el-top">
            <strong class="stats-el-code">${ui.discipline === 'cards' ? formatCardTokenHtmlForStats(item.code) : escapeHtml(item.code)}</strong>
            <span class="stats-el-pct">${formatPct(item.accuracy)}</span>
          </div>
          ${item.word ? `<span class="stats-el-word">${escapeHtml(item.word)}</span>` : ''}
          <span class="stats-el-ratio">${item.hits}/${item.seen}</span>
        `;
        frag.appendChild(chip);
      });
      els.allElements.appendChild(frag);
    }
  }

  // --- RENDERIZADO: REGISTRO ---
  function renderLog(filtered) {
    const rev = [...filtered].reverse();
    if (els.logCount) {
      els.logCount.textContent = `${rev.length} ${rev.length === 1 ? 'intento' : 'intentos'} en el filtro actual (${getDisciplineSessions().length} totales)`;
    }

    if (els.btnClear) {
      const hasAny = getDisciplineSessions().length > 0;
      els.btnClear.disabled = !hasAny;
      els.btnClear.classList.toggle('confirming', ui.confirmClear);
      els.btnClear.textContent = ui.confirmClear ? '¿Confirmar borrado?' : 'Borrar estadísticas';
    }

    els.logList.innerHTML = '';
    if (rev.length === 0) {
      els.logList.innerHTML =
        '<div class="stats-mini-empty">Sin intentos para el filtro actual.</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    rev.slice(0, 120).forEach((s) => {
      const row = document.createElement('div');
      row.className = `stats-log-item${s.perfect ? ' is-perfect' : ''}`;

      const chunksHtml = (s.items || [])
        .map((it) => {
          const content =
            s.discipline === 'cards' ? formatCardTokenHtmlForStats(it.code) : escapeHtml(it.code);
          return `<span class="stats-log-chunk ${it.ok ? 'ok' : 'err'}" title="${it.ok ? 'Correcto' : 'Introducido: ' + escapeHtml(it.typed || '—')}">${content}</span>`;
        })
        .join('');

      const unitWord = s.discipline === 'cards' ? 'cartas' : s.discipline === 'binaries' ? 'bits' : 'dígitos';

      row.innerHTML = `
        <div class="stats-log-top">
          <div class="stats-log-meta">
            <strong>${s.length} ${unitWord} · ${s.duration} s</strong>
            <span class="subtle">${formatDateShort(s.ts)}</span>
          </div>
          <span class="stats-log-score ${s.perfect ? 'win' : s.accuracy >= 70 ? 'mid' : 'fail'}">
            ${s.hits}/${s.total} (${formatPct(s.accuracy)})
          </span>
        </div>
        <div class="stats-log-chunks">${chunksHtml}</div>
      `;
      frag.appendChild(row);
    });
    els.logList.appendChild(frag);
  }

  function loadCasDrillSrsRaw() {
    try {
      const raw = localStorage.getItem(CAS_DRILL_SRS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveCasDrillSrsRaw(map) {
    try {
      localStorage.setItem(CAS_DRILL_SRS_KEY, JSON.stringify(map));
    } catch {}
  }

  function formatCasCodeHTML(disc, format, code) {
    if (disc === 'cards') {
      if (format === 'cards52') {
        return `<span class="stats-cas-code is-card">${formatCardTokenHtmlForStats(code)}</span>`;
      }
      if (format === 'ranks13') {
        return `<span class="stats-cas-code is-card"><span class="card-rank">${escapeHtml(code)}</span></span>`;
      }
      if (format === 'ranks169') {
        const [r1, r2] = String(code || '').split('|');
        return `<span class="stats-cas-code is-card"><span class="card-rank-pair">${escapeHtml(r1)}<small>·</small>${escapeHtml(r2)}</span></span>`;
      }
      return `<span class="stats-cas-code is-card">${formatCardSuitSeqHtmlForStats(code)}</span>`;
    }
    const m = /^(\d+)x(\d+)$/.exec(format);
    if (m && Number(m[2]) > 1) {
      const cols = Number(m[1]);
      let html = '<span class="stats-cas-code is-stacked">';
      for (let i = 0; i < code.length; i += cols) {
        html += `<span class="cas-bin-line">${escapeHtml(code.slice(i, i + cols))}</span>`;
      }
      html += '</span>';
      return html;
    }
    return `<span class="stats-cas-code">${escapeHtml(code)}</span>`;
  }

  function getCasSpeedClass(ms) {
    if (ms < 800) return 'is-fast';
    if (ms > 1500) return 'is-slow';
    return 'is-mid';
  }

  function renderCasilleroStats() {
    const srsMap = loadCasDrillSrsRaw();
    const prefix = `${ui.discipline}:`;
    const byFormat = new Map();

    Object.entries(srsMap).forEach(([fullKey, val]) => {
      if (!fullKey.startsWith(prefix) || !val || typeof val !== 'object') return;
      const rest = fullKey.slice(prefix.length);
      const sepIdx = rest.indexOf(':');
      if (sepIdx <= 0) return;
      const format = rest.slice(0, sepIdx);
      const code = rest.slice(sepIdx + 1);
      const count = Number(val.count) || 0;
      const avgMs = Number(val.avgMs) || Number(val.lastMs) || 0;
      if (count <= 0 || avgMs <= 0) return;

      let cols = 0;
      let rows = 1;
      const m = /^(\d+)x(\d+)$/.exec(format);
      if (m) {
        cols = Number(m[1]);
        rows = Number(m[2]);
      }
      const word =
        ui.discipline === 'cards'
          ? getCasilleroWord('cards', code, format)
          : window.CasilleroManager?.getWordForDrill?.(ui.discipline, code, cols || code.length, rows) || '';
      if (!byFormat.has(format)) byFormat.set(format, []);
      byFormat.get(format).push({
        fullKey,
        format,
        code,
        codeHtml: formatCasCodeHTML(ui.discipline, format, code),
        word,
        avgMs,
        lastMs: Number(val.lastMs) || avgMs,
        count,
        errors: Number(val.errors) || 0,
        weight: Number(val.weight) || 1,
        history: Array.isArray(val.history)
          ? val.history.filter((h) => h && Number.isFinite(Number(h.ms)) && Number(h.ms) > 0)
          : []
      });
    });

    const formats = Array.from(byFormat.keys()).sort();

    if (els.casFormatSelect) {
      els.casFormatSelect.innerHTML = '';
      if (formats.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Sin datos';
        els.casFormatSelect.appendChild(opt);
        els.casFormatSelect.disabled = true;
      } else {
        els.casFormatSelect.disabled = false;
        if (!formats.includes(ui.casFormat)) {
          ui.casFormat = formats[0];
        }
        formats.forEach((fmt) => {
          const opt = document.createElement('option');
          opt.value = fmt;
          const cnt = byFormat.get(fmt).length;
          if (ui.discipline === 'cards') {
            const cardFmtLabels = {
              cards52: 'Cartas',
              ranks13: 'Números',
              ranks169: 'Pares núm.',
              suits4: '1 palo',
              suits16: 'Pares palos',
              suits64: 'Tríos palos',
              suits256: 'Cuartetos palos'
            };
            opt.textContent = `${cardFmtLabels[fmt] || fmt} (${cnt})`;
          } else {
            const niceFmt = fmt.replace('x', '×');
            const unit =
              ui.discipline === 'binaries' ? 'bits' : ui.discipline === 'hex' ? 'hex' : 'díg.';
            opt.textContent = `${niceFmt} ${unit} (${cnt})`;
          }
          if (fmt === ui.casFormat) opt.selected = true;
          els.casFormatSelect.appendChild(opt);
        });
      }
    }

    const items = formats.length > 0 ? byFormat.get(ui.casFormat) || [] : [];
    const hasData = items.length > 0;
    if (els.casEmpty) els.casEmpty.classList.toggle('hidden', hasData);
    if (els.casContent) els.casContent.classList.toggle('hidden', !hasData);
    if (els.casDrillGroup) els.casDrillGroup.classList.toggle('hidden', !hasData);
    if (els.casSearch && els.casSearch.value !== ui.casSearch) {
      els.casSearch.value = ui.casSearch;
    }
    if (els.btnCasActiveOnly) {
      els.btnCasActiveOnly.classList.toggle('active', ui.casActiveOnly);
      els.btnCasActiveOnly.setAttribute('aria-pressed', ui.casActiveOnly ? 'true' : 'false');
    }
    if (els.casDrillCountInput) {
      els.casDrillCountInput.value = String(ui.casDrillCount);
    }
    if (els.btnCasClear) {
      els.btnCasClear.classList.toggle('hidden', !hasData);
      els.btnCasClear.textContent = ui.confirmCasClear ? '¿Confirmar reinicio?' : 'Reiniciar tiempos';
      els.btnCasClear.classList.toggle('confirming', ui.confirmCasClear);
    }

    if (!hasData) {
      ui.lastCasSlowestCodes = [];
      ui.lastCasFormat = '';
      ui.selectedCasCode = '';
      return;
    }

    const searchMatcher = window.SpeedMemoryApp?.matchesCasilleroStatsSearch;
    const activeMatcher = window.SpeedMemoryApp?.isCasilleroStatsCodeActive;
    const filteredItems = items.filter((item) => {
      if (
        ui.casSearch.trim() &&
        !(searchMatcher
          ? searchMatcher(ui.discipline, ui.casFormat, item.code, ui.casSearch)
          : normalizeSearch(`${item.code} ${item.word}`).includes(normalizeSearch(ui.casSearch)))
      ) {
        return false;
      }
      if (
        ui.casActiveOnly &&
        activeMatcher &&
        !activeMatcher(ui.discipline, ui.casFormat, item.code)
      ) {
        return false;
      }
      return true;
    });
    const sortedSlow = [...filteredItems].sort((a, b) => b.avgMs - a.avgMs || b.weight - a.weight);
    ui.lastCasSlowestCodes = sortedSlow.map((it) => it.code);
    ui.lastCasFormat = ui.casFormat;
    if (!sortedSlow.some((item) => item.code === ui.selectedCasCode)) {
      ui.selectedCasCode = '';
    }
    if (els.btnCasDrill) els.btnCasDrill.disabled = sortedSlow.length === 0;
    if (els.btnCasDrillTail) els.btnCasDrillTail.disabled = sortedSlow.length === 0;

    const buildInlineDetailCard = (sel) => {
      const card = document.createElement('div');
      card.className = 'stats-cas-detail-inline';

      const fullHist = sel.history || [];
      const availableViews = ['all'];
      if (fullHist.length > 100) availableViews.push('last100');
      if (fullHist.length > 20) availableViews.push('last20');
      const hasMultipleViews = availableViews.length > 1;
      let viewIdx = availableViews.indexOf(ui.casChartView);
      if (viewIdx === -1) viewIdx = 0;
      const viewMode = availableViews[viewIdx];
      const prevView = viewIdx > 0 ? availableViews[viewIdx - 1] : null;
      const nextView = viewIdx < availableViews.length - 1 ? availableViews[viewIdx + 1] : null;
      const hist =
        viewMode === 'last20'
          ? fullHist.slice(-20)
          : viewMode === 'last100'
            ? fullHist.slice(-100)
            : fullHist;
      const viewLabel = (v) => (v === 'last20' ? 'Últimos 20' : v === 'last100' ? 'Últimos 100' : 'Histórico');

      let chartHtml = '';
      if (hist.length < 2) {
        chartHtml = `<p class="subtle stats-cas-detail-empty">Haz al menos 2 flashes nuevos de esta agrupación para ver su gráfica de evolución.</p>`;
      } else {
        const W = 460;
        const H = 195;
        const padL = 44;
        const padR = 16;
        const padT = 16;
        const padB = 26;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const MAX_RAW_POINTS = 30;
        const TARGET_BUCKETS = 20;
        const totalOffset = Math.max(0, (sel.count || fullHist.length) - hist.length);
        const bucketSize = hist.length > MAX_RAW_POINTS ? Math.ceil(hist.length / TARGET_BUCKETS) : 1;
        const series = [];
        if (bucketSize === 1) {
          hist.forEach((h, i) => {
            series.push({
              ms: Number(h.ms),
              errCount: h.err ? 1 : 0,
              size: 1,
              from: totalOffset + i + 1,
              to: totalOffset + i + 1,
              ts: h.ts || 0
            });
          });
        } else {
          for (let i = 0; i < hist.length; i += bucketSize) {
            const chunk = hist.slice(i, i + bucketSize);
            const sumMs = chunk.reduce((acc, h) => acc + Number(h.ms), 0);
            const errCount = chunk.reduce((acc, h) => acc + (h.err ? 1 : 0), 0);
            const lastItem = chunk[chunk.length - 1];
            series.push({
              ms: sumMs / chunk.length,
              errCount,
              size: chunk.length,
              from: totalOffset + i + 1,
              to: totalOffset + i + chunk.length,
              ts: lastItem?.ts || 0
            });
          }
        }

        const vals = series.map((p) => p.ms / 1000);
        const maxVal = Math.max(1.5, Math.ceil(Math.max(...vals) * 1.15 * 2) / 2);

        const xFor = (idx) =>
          series.length === 1 ? padL + plotW / 2 : padL + (idx / (series.length - 1)) * plotW;
        const yFor = (sec) => padT + plotH - (Math.min(maxVal, Math.max(0, sec)) / maxVal) * plotH;

        const maPts = vals.map((_, i) => {
          const slice = vals.slice(Math.max(0, i - 4), i + 1);
          const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
          return `${xFor(i).toFixed(1)},${yFor(avg).toFixed(1)}`;
        });
        const rawPts = vals.map((v, i) => `${xFor(i).toFixed(1)},${yFor(v).toFixed(1)}`);

        const yTicks = [0, maxVal / 2, maxVal];
        const gridSvg = yTicks
          .map((t) => {
            const y = yFor(t).toFixed(1);
            return `
              <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="stats-cas-grid-line" />
              <text x="${padL - 7}" y="${Number(y) + 4}" text-anchor="end" class="stats-cas-axis-label">${t.toFixed(1)}s</text>
            `;
          })
          .join('');

        const dotsSvg = series
          .map((p, i) => {
            const sec = p.ms / 1000;
            const cx = xFor(i).toFixed(1);
            const cy = yFor(sec).toFixed(1);
            const isErrDot = p.size === 1 ? p.errCount > 0 : p.errCount * 2 >= p.size;
            const dotCls = isErrDot
              ? 'is-err'
              : p.ms < 800
                ? 'is-fast'
                : p.ms > 1500
                  ? 'is-slow'
                  : 'is-mid';
            const dateTxt = p.ts ? ` · ${formatDateShort(p.ts)}` : '';
            const titleTxt =
              p.size === 1
                ? `#${p.from}: ${sec.toFixed(2)} s${p.errCount ? ' (Fallo)' : ''}${dateTxt}`
                : `#${p.from}–${p.to} (media de ${p.size}): ${sec.toFixed(2)} s${p.errCount ? ` · ${p.errCount} ${p.errCount === 1 ? 'fallo' : 'fallos'}` : ''}${dateTxt}`;
            return `<circle cx="${cx}" cy="${cy}" r="4.2" class="stats-cas-dot ${dotCls}"><title>${titleTxt}</title></circle>`;
          })
          .join('');

        const firstLabel = `#${series[0].from}`;
        const lastLabel = `#${series[series.length - 1].to}`;
        const midLabel =
          bucketSize > 1
            ? `<text x="${(padL + plotW / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="stats-cas-axis-label">1 punto = media de ${bucketSize}</text>`
            : '';

        const prevArrowHtml = prevView
          ? `<button type="button" class="stats-cas-nav-btn is-prev" data-cas-chart-dir="${prevView}" aria-label="${viewLabel(prevView)}" title="${viewLabel(prevView)}">‹</button>`
          : '';
        const nextArrowHtml = nextView
          ? `<button type="button" class="stats-cas-nav-btn is-next" data-cas-chart-dir="${nextView}" aria-label="${viewLabel(nextView)}" title="${viewLabel(nextView)}">›</button>`
          : '';

        chartHtml = `
          <div class="stats-cas-chart-wrap">
            <div class="stats-cas-chart-stage">
              ${prevArrowHtml}
              <svg viewBox="0 0 ${W} ${H}" class="stats-cas-chart" role="img" aria-label="Evolución del tiempo de reacción">
                ${gridSvg}
                <polyline points="${rawPts.join(' ')}" class="stats-cas-line-raw" />
                <polyline points="${maPts.join(' ')}" class="stats-cas-line-ma" />
                ${dotsSvg}
                <text x="${padL}" y="${H - 6}" text-anchor="start" class="stats-cas-axis-label">${firstLabel}</text>
                ${midLabel}
                <text x="${W - padR}" y="${H - 6}" text-anchor="end" class="stats-cas-axis-label">${lastLabel}</text>
              </svg>
              ${nextArrowHtml}
            </div>
            <div class="stats-cas-legend">
              <span><i class="legend-dot is-ma"></i>Media</span>
              <span><i class="legend-dot is-fast"></i>&lt; 0.8 s</span>
              <span><i class="legend-dot is-slow"></i>&gt; 1.5 s</span>
              <span><i class="legend-dot is-err"></i>Fallo</span>
            </div>
          </div>
        `;
      }

      const rangeBadgeHtml = hasMultipleViews
        ? `<span class="stats-cas-range-badge">${viewLabel(viewMode)}</span>`
        : '';

      card.innerHTML = `
        <div class="stats-cas-detail-head">
          <div class="stats-cas-detail-title">
            ${sel.codeHtml}
            <strong>${sel.word ? escapeHtml(sel.word) : 'Sin palabra'}</strong>
            ${rangeBadgeHtml}
          </div>
          <button type="button" class="stats-cas-detail-close" aria-label="Cerrar detalle (Esc)" title="Cerrar detalle (Esc)">✕</button>
        </div>
        ${chartHtml}
      `;

      const closeBtn = card.querySelector('.stats-cas-detail-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          ui.selectedCasCode = '';
          ui.casChartView = 'all';
          renderCasilleroStats();
        });
      }

      if (hasMultipleViews) {
        const switchChartViewInPlace = (nextDir) => {
          if (!nextDir || nextDir === ui.casChartView) return;
          ui.casChartView = nextDir;
          const replacement = buildInlineDetailCard(sel);
          if (card.parentNode) {
            card.replaceWith(replacement);
          }
        };

        card.querySelectorAll('.stats-cas-nav-btn').forEach((navBtn) => {
          navBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            const dir = navBtn.dataset.casChartDir;
            switchChartViewInPlace(dir);
          });
        });

        let touchStartX = 0;
        let touchStartY = 0;
        let touchTracking = false;
        card.addEventListener(
          'touchstart',
          (e) => {
            if (!e.touches || e.touches.length !== 1) return;
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchTracking = true;
          },
          { passive: true }
        );
        card.addEventListener(
          'touchend',
          (e) => {
            if (!touchTracking || !e.changedTouches || e.changedTouches.length !== 1) return;
            touchTracking = false;
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.25) {
              if (dx < 0 && nextView) {
                switchChartViewInPlace(nextView);
              } else if (dx > 0 && prevView) {
                switchChartViewInPlace(prevView);
              }
            }
          },
          { passive: true }
        );
      }
      return card;
    };

    if (els.casAll) {
      els.casAll.innerHTML = '';
      if (sortedSlow.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'stats-mini-empty stats-cas-filter-empty';
        empty.textContent = ui.casActiveOnly
          ? 'No hay códigos activos que coincidan con estos filtros.'
          : 'No hay códigos que coincidan con esta búsqueda.';
        els.casAll.appendChild(empty);
        return;
      }
      const frag = document.createDocumentFragment();
      const selIdx = sortedSlow.findIndex((it) => it.code === ui.selectedCasCode);
      sortedSlow.forEach((it) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        const speedCls = getCasSpeedClass(it.avgMs);
        const isSel = it.code === ui.selectedCasCode;
        chip.className = `stats-cas-tile ${speedCls}${isSel ? ' selected' : ''}`;
        chip.innerHTML = `
          ${it.codeHtml}
          <span class="stats-cas-word">${it.word ? escapeHtml(it.word) : '—'}</span>
          <div class="stats-cas-meta">
            <span class="stats-cas-time-pill ${speedCls}">${(it.avgMs / 1000).toFixed(2)} s</span>
            <span class="stats-cas-count">${it.count}×</span>
          </div>
        `;
        chip.addEventListener('click', () => {
          ui.selectedCasCode = ui.selectedCasCode === it.code ? '' : it.code;
          ui.casChartView = 'all';
          renderCasilleroStats();
          const activeCard = els.casAll?.querySelector('.stats-cas-detail-inline');
          if (activeCard) {
            requestAnimationFrame(() => {
              activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          }
        });
        frag.appendChild(chip);
      });
      els.casAll.appendChild(frag);

      if (selIdx !== -1) {
        const colsRaw = getComputedStyle(els.casAll).gridTemplateColumns || '';
        const colCount = Math.max(1, colsRaw.split(' ').filter(Boolean).length);
        const rowEndIdx = Math.min(
          sortedSlow.length - 1,
          Math.floor(selIdx / colCount) * colCount + colCount - 1
        );
        const detailCard = buildInlineDetailCard(sortedSlow[selIdx]);
        const anchorTile = els.casAll.children[rowEndIdx];
        if (anchorTile && anchorTile.nextSibling) {
          els.casAll.insertBefore(detailCard, anchorTile.nextSibling);
        } else {
          els.casAll.appendChild(detailCard);
        }
      }
    }
  }

  function renderAll() {
    if (!els.modal) return;
    const isNumbersGroup = ['decimals', 'binaries', 'hex'].includes(ui.discipline);

    els.discBtns.forEach((btn) => {
      const isActive =
        btn.dataset.statsDiscGroup === 'numbers'
          ? isNumbersGroup
          : btn.dataset.statsDisc === ui.discipline;
      btn.classList.toggle('active', isActive);
    });
    if (els.numSysBar) {
      els.numSysBar.classList.toggle('hidden', !isNumbersGroup);
    }
    els.numSysBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.statsDisc === ui.discipline);
    });
    els.tabBtns.forEach((btn) => {
      if (btn.dataset.statsTab === 'elements') {
        btn.textContent = ui.discipline === 'cards' ? 'Cartas' : 'Números';
      }
      btn.classList.toggle('active', btn.dataset.statsTab === ui.tab);
    });
    els.rangeBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.range === ui.range);
    });

    const isCasTab = ui.tab === 'casillero';
    if (els.filtersBar) els.filtersBar.classList.toggle('hidden', isCasTab);

    syncFilterSelects();
    const limitBanner = document.getElementById('stats-limit-banner');
    if (limitBanner) {
      limitBanner.classList.toggle('hidden', isCasTab || sessions.length < MAX_SESSIONS);
    }

    if (isCasTab) {
      if (els.emptyState) els.emptyState.classList.add('hidden');
      if (els.viewOverview) els.viewOverview.classList.add('hidden');
      if (els.viewElements) els.viewElements.classList.add('hidden');
      if (els.viewLog) els.viewLog.classList.add('hidden');
      if (els.viewCasillero) els.viewCasillero.classList.remove('hidden');
      renderCasilleroStats();
      return;
    }

    if (els.viewCasillero) els.viewCasillero.classList.add('hidden');

    const discTotal = getDisciplineSessions().length;
    const filtered = getFilteredSessions();

    const showEmpty = discTotal === 0;
    if (els.emptyState) els.emptyState.classList.toggle('hidden', !showEmpty);
    if (els.viewOverview) els.viewOverview.classList.toggle('hidden', showEmpty || ui.tab !== 'overview');
    if (els.viewElements) els.viewElements.classList.toggle('hidden', showEmpty || ui.tab !== 'elements');
    if (els.viewLog) els.viewLog.classList.toggle('hidden', showEmpty || ui.tab !== 'log');

    if (showEmpty) return;

    if (ui.tab === 'overview') {
      renderOverview(filtered);
    } else if (ui.tab === 'elements') {
      renderElements(filtered);
    } else {
      renderLog(filtered);
    }
  }

  // --- EVENTOS ---
  function bindEvents() {
    if (els.btnClose) {
      els.btnClose.addEventListener('click', close);
    }
    if (els.modal) {
      els.modal.addEventListener('pointerdown', (e) => {
        if (e.target === els.modal && (e.pointerType !== 'mouse' || e.button === 0)) {
          close();
        }
      });
    }
    const switchStatsDiscipline = (next) => {
      if (!next || next === ui.discipline) return;
      ui.discipline = next;
      ui.durationFilter = 'all';
      ui.lengthFilter = 'all';
      ui.granularityAutoPicked = false;
      ui.casFormat = '';
      ui.selectedCasCode = '';
      resetClearConfirm();
      renderAll();
    };

    els.discBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        if (btn.dataset.statsDiscGroup === 'numbers') {
          if (!['decimals', 'binaries', 'hex'].includes(ui.discipline)) {
            switchStatsDiscipline('decimals');
          }
          return;
        }
        switchStatsDiscipline(btn.dataset.statsDisc);
      });
    });

    els.numSysBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        switchStatsDiscipline(btn.dataset.statsDisc);
      });
    });
    els.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.statsTab;
        if (!next || next === ui.tab) return;
        ui.tab = next;
        resetClearConfirm();
        renderAll();
      });
    });
    els.rangeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.range;
        if (!next || next === ui.range) return;
        ui.range = next;
        renderAll();
      });
    });
    if (els.filterDuration) {
      els.filterDuration.addEventListener('change', () => {
        ui.durationFilter = els.filterDuration.value || 'all';
        renderAll();
      });
    }
    if (els.filterLength) {
      els.filterLength.addEventListener('change', () => {
        ui.lengthFilter = els.filterLength.value || 'all';
        renderAll();
      });
    }
    els.metricBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.metric;
        if (!next || next === ui.metric) return;
        ui.metric = next;
        renderAll();
      });
    });
    els.granBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.gran;
        if (!next || next === ui.granularity) return;
        ui.granularity = next;
        ui.granularityAutoPicked = true;
        renderAll();
      });
    });
    if (els.minSeenSelect) {
      els.minSeenSelect.addEventListener('change', () => {
        ui.minSeen = Math.max(1, parseInt(els.minSeenSelect.value, 10) || 1);
        renderAll();
      });
    }
    if (els.elementsSearch) {
      els.elementsSearch.addEventListener('input', () => {
        ui.search = els.elementsSearch.value;
        renderAll();
      });
    }
    if (els.btnDrillWorst) {
      els.btnDrillWorst.addEventListener('click', () => {
        if (ui.lastWorstCodes.length === 0) return;
        if (
          window.SpeedMemoryApp &&
          typeof window.SpeedMemoryApp.applyTargetedDrill === 'function'
        ) {
          window.SpeedMemoryApp.applyTargetedDrill({
            discipline: ui.discipline,
            granularity: Number(ui.granularity),
            codes: [...ui.lastWorstCodes]
          });
          close();
        }
      });
    }
    if (els.btnClear) {
      els.btnClear.addEventListener('click', async () => {
        if (getDisciplineSessions().length === 0) return;
        if (!ui.confirmClear) {
          ui.confirmClear = true;
          if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
          clearConfirmTimer = setTimeout(() => {
            ui.confirmClear = false;
            clearConfirmTimer = null;
            if (ui.open) renderAll();
          }, 3500);
          renderAll();
          return;
        }
        resetClearConfirm();
        sessions = sessions.filter((s) => s.discipline !== ui.discipline);
        await saveToDB();
        renderAll();
      });
    }
    if (els.casFormatSelect) {
      els.casFormatSelect.addEventListener('change', () => {
        ui.casFormat = els.casFormatSelect.value || '';
        ui.selectedCasCode = '';
        resetClearConfirm();
        renderAll();
      });
    }
    if (els.casSearch) {
      els.casSearch.addEventListener('input', () => {
        ui.casSearch = els.casSearch.value;
        ui.selectedCasCode = '';
        renderCasilleroStats();
      });
    }
    if (els.btnCasActiveOnly) {
      els.btnCasActiveOnly.addEventListener('click', () => {
        ui.casActiveOnly = !ui.casActiveOnly;
        ui.selectedCasCode = '';
        renderCasilleroStats();
      });
    }
    const launchCasDrill = () => {
      if (ui.lastCasSlowestCodes.length === 0) return;
      const rawN = parseInt(els.casDrillCountInput?.value || String(ui.casDrillCount), 10);
      const count = Number.isFinite(rawN) ? Math.max(3, Math.min(504, rawN)) : ui.casDrillCount;
      ui.casDrillCount = count;
      if (els.casDrillCountInput) els.casDrillCountInput.value = String(count);
      try {
        localStorage.setItem('sm_stats_cas_drill_count', String(count));
      } catch {}
      const chosen = ui.lastCasSlowestCodes.slice(0, count);
      if (
        window.SpeedMemoryApp &&
        typeof window.SpeedMemoryApp.startCasilleroDrillForCodes === 'function'
      ) {
        window.SpeedMemoryApp.startCasilleroDrillForCodes({
          discipline: ui.discipline,
          format: ui.lastCasFormat,
          codes: chosen
        });
        close();
      }
    };

    if (els.casDrillCountInput) {
      const stepDrillCount = (delta) => {
        const next = Math.max(3, Math.min(504, (Number(ui.casDrillCount) || 12) + delta));
        ui.casDrillCount = next;
        els.casDrillCountInput.value = String(next);
        try {
          localStorage.setItem('sm_stats_cas_drill_count', String(next));
        } catch {}
      };
      const syncDrillCount = () => {
        const parsed = parseInt(els.casDrillCountInput.value, 10);
        if (!Number.isFinite(parsed)) return;
        const clamped = Math.max(3, Math.min(504, parsed));
        ui.casDrillCount = clamped;
        try {
          localStorage.setItem('sm_stats_cas_drill_count', String(clamped));
        } catch {}
      };
      els.casDrillCountInput.addEventListener('keydown', (e) => {
        if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
          e.preventDefault();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          syncDrillCount();
          els.casDrillCountInput.value = String(ui.casDrillCount);
          launchCasDrill();
        }
      });
      els.casDrillCountInput.addEventListener('paste', (e) => {
        const pasted = (e.clipboardData || window.clipboardData).getData('text');
        if (!/^\d+$/.test(pasted.trim())) {
          e.preventDefault();
        }
      });
      let wheelAccum = 0;
      let suppressDrillClickUntil = 0;
      const wheelTarget = els.casDrillGroup || els.casDrillCountInput;
      wheelTarget.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          if (e.deltaY === 0) return;
          wheelAccum += e.deltaY;
          if (Math.abs(wheelAccum) < 50) return;
          const dir = wheelAccum < 0 ? 1 : -1;
          wheelAccum = 0;
          const mult = e.shiftKey ? 5 : 1;
          stepDrillCount(dir * mult);
        },
        { passive: false }
      );

      // Arrastre vertical táctil (móvil) para subir/bajar la cantidad X
      let touchDragActive = false;
      let touchDragMoved = false;
      let touchStartY = 0;
      let touchStartVal = 12;
      wheelTarget.addEventListener(
        'touchstart',
        (e) => {
          if (!e.touches || e.touches.length !== 1) return;
          touchDragActive = true;
          touchDragMoved = false;
          touchStartY = e.touches[0].clientY;
          const cur = parseInt(els.casDrillCountInput.value, 10);
          touchStartVal = Number.isFinite(cur) ? cur : Number(ui.casDrillCount) || 12;
        },
        { passive: true }
      );
      wheelTarget.addEventListener(
        'touchmove',
        (e) => {
          if (!touchDragActive || !e.touches || e.touches.length !== 1) return;
          const dy = e.touches[0].clientY - touchStartY;
          if (!touchDragMoved && Math.abs(dy) < 10) return;
          touchDragMoved = true;
          e.preventDefault();
          const steps = Math.round(dy / 14);
          const next = Math.max(3, Math.min(504, touchStartVal + steps));
          if (next !== ui.casDrillCount) {
            ui.casDrillCount = next;
            els.casDrillCountInput.value = String(next);
            try {
              localStorage.setItem('sm_stats_cas_drill_count', String(next));
            } catch {}
          }
        },
        { passive: false }
      );
      const finishTouchDrag = () => {
        if (!touchDragActive) return;
        touchDragActive = false;
        if (touchDragMoved) {
          suppressDrillClickUntil = Date.now() + 350;
          if (document.activeElement === els.casDrillCountInput) {
            els.casDrillCountInput.blur();
          }
        }
        touchDragMoved = false;
      };
      wheelTarget.addEventListener('touchend', finishTouchDrag, { passive: true });
      wheelTarget.addEventListener('touchcancel', finishTouchDrag, { passive: true });

      els.casDrillCountInput.addEventListener('input', syncDrillCount);
      els.casDrillCountInput.addEventListener('change', () => {
        syncDrillCount();
        els.casDrillCountInput.value = String(ui.casDrillCount);
      });

      const handleDrillClick = () => {
        if (Date.now() < suppressDrillClickUntil) return;
        launchCasDrill();
      };
      if (els.casDrillGroup) {
        els.casDrillGroup.addEventListener('click', (e) => {
          if (e.target === els.casDrillCountInput) return;
          if (e.target.closest('button')) return;
          handleDrillClick();
        });
      }
      if (els.btnCasDrill) {
        els.btnCasDrill.addEventListener('click', handleDrillClick);
      }
      if (els.btnCasDrillTail) {
        els.btnCasDrillTail.addEventListener('click', handleDrillClick);
      }
    } else {
      if (els.btnCasDrill) {
        els.btnCasDrill.addEventListener('click', launchCasDrill);
      }
      if (els.btnCasDrillTail) {
        els.btnCasDrillTail.addEventListener('click', launchCasDrill);
      }
    }
    if (els.btnCasClear) {
      els.btnCasClear.addEventListener('click', () => {
        if (!ui.casFormat) return;
        if (!ui.confirmCasClear) {
          ui.confirmCasClear = true;
          if (clearCasConfirmTimer) clearTimeout(clearCasConfirmTimer);
          clearCasConfirmTimer = setTimeout(() => {
            ui.confirmCasClear = false;
            clearCasConfirmTimer = null;
            if (ui.open) renderAll();
          }, 3500);
          renderAll();
          return;
        }
        const targetPrefix = `${ui.discipline}:${ui.casFormat}:`;
        const srsMap = loadCasDrillSrsRaw();
        Object.keys(srsMap).forEach((k) => {
          if (k.startsWith(targetPrefix)) delete srsMap[k];
        });
        saveCasDrillSrsRaw(srsMap);
        resetClearConfirm();
        renderAll();
      });
    }

    if (els.modal) {
      els.modal.addEventListener('click', (e) => {
        if (!ui.open) return;
        if (!ui.confirmClear && !ui.confirmCasClear) return;
        if (
          (els.btnClear && els.btnClear.contains(e.target)) ||
          (els.btnCasClear && els.btnCasClear.contains(e.target))
        ) {
          return;
        }
        resetClearConfirm();
        renderAll();
      });
    }
  }

  // --- API PÚBLICA ---
  async function init() {
    bindEvents();
    await loadFromDB();
  }

  async function reload() {
    await loadFromDB();
    ui.granularityAutoPicked = false;
    resetClearConfirm();
    if (ui.open) renderAll();
  }

  function getData() {
    return structuredClone(sessions);
  }

  function open(discipline = 'decimals', opts = {}) {
    if (!els.modal) return;
    if (window.SpeedMemoryApp && typeof window.SpeedMemoryApp.closeMobileDrawers === 'function') {
      window.SpeedMemoryApp.closeMobileDrawers();
    }
    ui.discipline = VALID_DISCIPLINES.has(discipline) ? discipline : 'decimals';
    if (opts && typeof opts === 'object') {
      if (['overview', 'elements', 'log', 'casillero'].includes(opts.tab)) {
        ui.tab = opts.tab;
      }
      if (typeof opts.casFormat === 'string' && opts.casFormat) {
        ui.casFormat = opts.casFormat;
      }
    }
    ui.granularityAutoPicked = false;
    ui.search = '';
    ui.casSearch = '';
    ui.casActiveOnly = false;
    ui.selectedCasCode = '';
    if (els.elementsSearch) els.elementsSearch.value = '';
    if (els.casSearch) els.casSearch.value = '';
    resetClearConfirm();
    ui.open = true;
    els.modal.classList.remove('hidden');
    renderAll();
  }

  function close() {
    if (!ui.open || !els.modal) return;
    ui.open = false;
    ui.selectedCasCode = '';
    resetClearConfirm();
    els.modal.classList.add('hidden');
  }

  function handleEscape() {
    if (!ui.open) return;
    if (ui.tab === 'casillero' && ui.selectedCasCode) {
      ui.selectedCasCode = '';
      renderAll();
      return;
    }
    close();
  }

  function isOpen() {
    return ui.open;
  }

  window.StatsManager = {
    init,
    reload,
    getData,
    validateStatsPayload,
    recordAttempt,
    open,
    close,
    handleEscape,
    isOpen
  };
})();
