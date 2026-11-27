(() => {
  const CAMPAYO_DECIMALS = {
    '0': { key: 'r', consonants: 'r, rr' },
    '1': { key: 't', consonants: 't, d' },
    '2': { key: 'n', consonants: 'n, ñ' },
    '3': { key: 'm', consonants: 'm' },
    '4': { key: 'c', consonants: 'c, k, q' },
    '5': { key: 'l', consonants: 'l' },
    '6': { key: 's', consonants: 's, z' },
    '7': { key: 'f', consonants: 'f' },
    '8': { key: 'j', consonants: 'ch, j, g' },
    '9': { key: 'b', consonants: 'v, b, p' }
  };

  function generateBinaryList(bits) {
    const total = 1 << bits;
    const list = [];
    for (let i = 0; i < total; i++) {
      list.push(i.toString(2).padStart(bits, '0'));
    }
    return list;
  }

  function buildDefaultBinaryKeyMap(bits, decimalMap) {
    const map = {};
    const list = generateBinaryList(bits);
    list.forEach((chain, idx) => {
      if (idx <= 9 && decimalMap[String(idx)]) {
        map[chain] = decimalMap[String(idx)].key;
      } else {
        map[chain] = '';
      }
    });
    return map;
  }

  function createDefaultCasilleroData() {
    const decMap = structuredClone(CAMPAYO_DECIMALS);
    return {
      decimals: {
        consonantMap: decMap,
        entries: {} // '10': { word: 'Toro', customHotkey: '' }
      },
      binaries: {
        2: { keyMap: buildDefaultBinaryKeyMap(2, decMap), entries: {} },
        3: { keyMap: buildDefaultBinaryKeyMap(3, decMap), entries: {} },
        4: { keyMap: buildDefaultBinaryKeyMap(4, decMap), entries: {} },
        5: { keyMap: buildDefaultBinaryKeyMap(5, decMap), entries: {} }
      }
    };
  }

  function mergeCasilleroData(saved) {
    const base = createDefaultCasilleroData();
    if (!saved) return base;

    if (saved.decimals) {
      if (saved.decimals.consonantMap) {
        for (let d = 0; d <= 9; d++) {
          const k = String(d);
          if (saved.decimals.consonantMap[k]) {
            base.decimals.consonantMap[k] = {
              ...base.decimals.consonantMap[k],
              ...saved.decimals.consonantMap[k]
            };
          }
        }
      }
      if (saved.decimals.entries) {
        base.decimals.entries = { ...saved.decimals.entries };
      }
    }

    if (saved.binaries) {
      [2, 3, 4, 5].forEach((bits) => {
        if (saved.binaries[bits]) {
          base.binaries[bits] = {
            keyMap: {
              ...base.binaries[bits].keyMap,
              ...(saved.binaries[bits].keyMap || {})
            },
            entries: { ...(saved.binaries[bits].entries || {}) }
          };
        }
      });
    }

    return base;
  }

  function escapeAttr(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  let data = createDefaultCasilleroData();

  const ui = {
    open: false,
    discipline: 'decimals', // 'decimals' | 'binaries'
    binaryBits: 3,
    subview: '2digits',     // decimals: '2digits' | '1digit' ; binaries: 'single' | 'pairs'
    filter: 'all',          // 'all' | 'filled' | 'empty'
    viewMode: 'list',       // 'list' | 'grid'
    search: ''
  };

  const els = {
    modal: document.getElementById('casillero-modal'),
    btnClose: document.getElementById('btn-close-casillero'),
    discBtns: document.querySelectorAll('.cas-disc-btn:not(.disabled)'),
    binBitsBar: document.getElementById('cas-bin-bits-bar'),
    bitsBtns: document.querySelectorAll('.cas-bits-btn'),
    mapSubtitle: document.getElementById('cas-map-subtitle'),
    mapActions: document.getElementById('cas-map-actions'),
    dupWarning: document.getElementById('cas-dup-warning'),
    mapContainer: document.getElementById('cas-map-container'),
    subviewTabs: document.getElementById('cas-subview-tabs'),
    searchInput: document.getElementById('cas-search-input'),
    filterBtns: document.querySelectorAll('.cas-filter-btn'),
    viewBtns: document.querySelectorAll('.cas-view-btn'),
    extraActions: document.getElementById('cas-extra-actions'),
    listHeader: document.getElementById('cas-list-header'),
    listContainer: document.getElementById('cas-list-container')
  };

  async function persist() {
    await window.SpeedMemoryDB.set('casillero', data);
  }

  // --- CÁLCULO AUTOMÁTICO DE ATAJOS ---
  function computeAutoHotkey(code) {
    if (ui.discipline === 'decimals') {
      return code
        .split('')
        .map((ch) => data.decimals.consonantMap[ch]?.key || '')
        .join('');
    }

    const bMap = data.binaries[ui.binaryBits].keyMap;
    if (code.includes('-')) {
      const [a, b] = code.split('-');
      return (bMap[a] || '') + (bMap[b] || '');
    }
    return bMap[code] || '';
  }

  function getEntry(code) {
    if (ui.discipline === 'decimals') {
      return data.decimals.entries[code] || { word: '', customHotkey: '' };
    }
    return data.binaries[ui.binaryBits].entries[code] || { word: '', customHotkey: '' };
  }

  function setEntryField(code, field, value) {
    const store =
      ui.discipline === 'decimals'
        ? data.decimals.entries
        : data.binaries[ui.binaryBits].entries;

    if (!store[code]) store[code] = { word: '', customHotkey: '' };
    store[code][field] = value;

    if (!store[code].word && !store[code].customHotkey) {
      delete store[code];
    }
    persist();
  }

  // --- DETECCIÓN DE ATAJOS DUPLICADOS ---
  function getDuplicateKeys() {
    const counts = new Map();
    if (ui.discipline === 'decimals') {
      for (let d = 0; d <= 9; d++) {
        const k = (data.decimals.consonantMap[String(d)]?.key || '').trim().toLowerCase();
        if (!k) continue;
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    } else {
      const keyMap = data.binaries[ui.binaryBits].keyMap;
      Object.values(keyMap).forEach((raw) => {
        const k = (raw || '').trim().toLowerCase();
        if (!k) return;
        counts.set(k, (counts.get(k) || 0) + 1);
      });
    }

    const dups = new Set();
    counts.forEach((cnt, key) => {
      if (cnt > 1) dups.add(key);
    });
    return dups;
  }

  function refreshDuplicateWarning() {
    const dups = getDuplicateKeys();
    if (dups.size === 0) {
      els.dupWarning.classList.add('hidden');
      els.dupWarning.textContent = '';
    } else {
      els.dupWarning.textContent =
        `Atajos repetidos: [${Array.from(dups).join(', ')}]. Si usas entrada por atajos en Modo Lento, conviene asignar una tecla distinta a cada elemento.`;
      els.dupWarning.classList.remove('hidden');
    }

    els.mapContainer.querySelectorAll('.cas-map-card').forEach((card) => {
      const k = (card.dataset.key || '').trim().toLowerCase();
      card.classList.toggle('duplicate', Boolean(k && dups.has(k)));
    });
  }

  // --- RENDERIZADO COMPLETO ---
  function renderAll() {
    const isDec = ui.discipline === 'decimals';

    els.discBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.disc === ui.discipline)
    );
    els.binBitsBar.classList.toggle('hidden', isDec);
    els.bitsBtns.forEach((btn) =>
      btn.classList.toggle('active', Number(btn.dataset.bits) === ui.binaryBits)
    );
    els.filterBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.filter === ui.filter)
    );
    els.viewBtns.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.view === ui.viewMode)
    );
    els.searchInput.value = ui.search;

    renderMapSection();
    renderSubviewTabs();
    renderExtraActions();
    renderList();
  }

  function renderMapSection() {
    els.mapActions.innerHTML = '';
    els.mapContainer.innerHTML = '';

    if (ui.discipline === 'decimals') {
      els.mapSubtitle.textContent =
        'Asigna consonantes y 1 tecla de atajo por dígito (ej. 1 → t, 0 → r ⇒ 10 = tr).';

      const btnCampayo = document.createElement('button');
      btnCampayo.type = 'button';
      btnCampayo.className = 'auto-btn';
      btnCampayo.textContent = 'Cargar sistema Campayo';
      btnCampayo.addEventListener('click', () => {
        data.decimals.consonantMap = structuredClone(CAMPAYO_DECIMALS);
        persist();
        renderMapSection();
        renderList();
      });

      const btnClear = document.createElement('button');
      btnClear.type = 'button';
      btnClear.className = 'auto-btn';
      btnClear.textContent = 'Limpiar atajos';
      btnClear.addEventListener('click', () => {
        for (let d = 0; d <= 9; d++) {
          data.decimals.consonantMap[String(d)].key = '';
        }
        persist();
        renderMapSection();
        renderList();
      });

      els.mapActions.append(btnCampayo, btnClear);

      for (let d = 0; d <= 9; d++) {
        const k = String(d);
        const item = data.decimals.consonantMap[k];
        const card = document.createElement('div');
        card.className = 'cas-map-card';
        card.dataset.key = item.key || '';
        card.innerHTML = `
          <div class="cas-map-top">
            <span class="cas-map-code">${k}</span>
            <span class="cas-map-dec">Tecla / Cons.</span>
          </div>
          <div class="cas-map-inputs">
            <input type="text" class="cas-key-input" maxlength="2" value="${escapeAttr(item.key)}" placeholder="—" title="Tecla de atajo para ${k}" />
            <input type="text" class="cas-cons-input" maxlength="14" value="${escapeAttr(item.consonants)}" placeholder="cons." title="Consonantes asociadas" />
          </div>
        `;

        const keyInput = card.querySelector('.cas-key-input');
        const consInput = card.querySelector('.cas-cons-input');

        keyInput.addEventListener('input', () => {
          const val = keyInput.value.trim().toLowerCase();
          data.decimals.consonantMap[k].key = val;
          card.dataset.key = val;
          persist();
          refreshDuplicateWarning();
          renderList();
        });

        consInput.addEventListener('input', () => {
          data.decimals.consonantMap[k].consonants = consInput.value;
          persist();
        });

        els.mapContainer.appendChild(card);
      }
    } else {
      const bits = ui.binaryBits;
      const chains = generateBinaryList(bits);
      const bMap = data.binaries[bits].keyMap;

      els.mapSubtitle.textContent =
        `Asigna una consonante/atajo a cada cadena de ${bits} bits (ej. ${'0'.repeat(bits)} → r).`;

      const btnInherit = document.createElement('button');
      btnInherit.type = 'button';
      btnInherit.className = 'auto-btn';
      btnInherit.textContent = 'Heredar de decimales (0-9)';
      btnInherit.addEventListener('click', () => {
        chains.forEach((chain, idx) => {
          if (idx <= 9) {
            bMap[chain] = data.decimals.consonantMap[String(idx)]?.key || '';
          }
        });
        persist();
        renderMapSection();
        renderList();
      });

      const btnClear = document.createElement('button');
      btnClear.type = 'button';
      btnClear.className = 'auto-btn';
      btnClear.textContent = 'Limpiar atajos';
      btnClear.addEventListener('click', () => {
        chains.forEach((chain) => {
          bMap[chain] = '';
        });
        persist();
        renderMapSection();
        renderList();
      });

      els.mapActions.append(btnInherit, btnClear);

      chains.forEach((chain, idx) => {
        const keyVal = bMap[chain] || '';
        const card = document.createElement('div');
        card.className = 'cas-map-card';
        card.dataset.key = keyVal;
        card.innerHTML = `
          <div class="cas-map-top">
            <span class="cas-map-code">${chain}</span>
            <span class="cas-map-dec">=${idx}</span>
          </div>
          <div class="cas-map-inputs">
            <input type="text" class="cas-key-input" style="width:100%;" maxlength="2" value="${escapeAttr(keyVal)}" placeholder="tecla" title="Atajo para ${chain}" />
          </div>
        `;

        const keyInput = card.querySelector('.cas-key-input');
        keyInput.addEventListener('input', () => {
          const val = keyInput.value.trim().toLowerCase();
          bMap[chain] = val;
          card.dataset.key = val;
          persist();
          refreshDuplicateWarning();
          renderList();
        });

        els.mapContainer.appendChild(card);
      });
    }

    refreshDuplicateWarning();
  }

  function renderSubviewTabs() {
    els.subviewTabs.innerHTML = '';

    const options =
      ui.discipline === 'decimals'
        ? [
            { id: '2digits', label: '00 – 99' },
            { id: '1digit', label: '0 – 9' }
          ]
        : [
            { id: 'single', label: `Cadenas (${ui.binaryBits} bits)` },
            { id: 'pairs', label: 'Pares (2 filas)' }
          ];

    if (!options.some((o) => o.id === ui.subview)) {
      ui.subview = options[0].id;
    }

    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cas-subview-btn ${ui.subview === opt.id ? 'active' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        ui.subview = opt.id;
        renderSubviewTabs();
        renderExtraActions();
        renderList();
      });
      els.subviewTabs.appendChild(btn);
    });
  }

  function renderExtraActions() {
    els.extraActions.innerHTML = '';

    if (ui.discipline === 'binaries' && ui.subview === 'pairs' && ui.binaryBits <= 3) {
      els.extraActions.classList.remove('hidden');
      const maxNum = (1 << ui.binaryBits) - 1;
      const info = document.createElement('span');
      info.textContent =
        `Cada bloque combina 2 cadenas de ${ui.binaryBits} bits (equivalente decimal 00–${maxNum}${maxNum}).`;

      const btnSyncWords = document.createElement('button');
      btnSyncWords.type = 'button';
      btnSyncWords.className = 'auto-btn';
      btnSyncWords.textContent = `Copiar palabras de decimales (00–${maxNum}${maxNum})`;
      btnSyncWords.addEventListener('click', () => {
        const chains = generateBinaryList(ui.binaryBits);
        const target = data.binaries[ui.binaryBits].entries;
        chains.forEach((c1, i1) => {
          chains.forEach((c2, i2) => {
            const decCode = `${i1}${i2}`;
            const decEntry = data.decimals.entries[decCode];
            if (decEntry && decEntry.word) {
              const pairKey = `${c1}-${c2}`;
              target[pairKey] = {
                word: decEntry.word,
                customHotkey: target[pairKey]?.customHotkey || ''
              };
            }
          });
        });
        persist();
        renderList();
      });

      els.extraActions.append(info, btnSyncWords);
    } else if (ui.discipline === 'binaries' && ui.subview === 'pairs' && ui.binaryBits === 5) {
      els.extraActions.classList.remove('hidden');
      els.extraActions.innerHTML =
        '<span>Para 5 bits existen 1024 pares: escribe en el buscador (ej. <code>00001</code> o una palabra) para filtrarlos al instante.</span>';
    } else {
      els.extraActions.classList.add('hidden');
    }
  }

  function buildRowList() {
    const rows = [];

    if (ui.discipline === 'decimals') {
      if (ui.subview === '1digit') {
        for (let i = 0; i <= 9; i++) {
          const code = String(i);
          rows.push({ code, label: code, sublabel: '' });
        }
      } else {
        for (let i = 0; i <= 99; i++) {
          const code = String(i).padStart(2, '0');
          rows.push({ code, label: code, sublabel: '' });
        }
      }
      return rows;
    }

    const chains = generateBinaryList(ui.binaryBits);

    if (ui.subview === 'single') {
      chains.forEach((chain, idx) => {
        rows.push({ code: chain, label: chain, sublabel: `Decimal ${idx}` });
      });
      return rows;
    }

    // Pares de 2 cadenas
    if (ui.binaryBits === 5 && !ui.search.trim()) {
      // Evitar renderizar 1024 inputs vacíos sin filtro; mostrar los que tienen palabra o primeros 64
      let count = 0;
      for (let i = 0; i < chains.length; i++) {
        for (let j = 0; j < chains.length; j++) {
          const code = `${chains[i]}-${chains[j]}`;
          const hasWord = Boolean(getEntry(code).word);
          if (hasWord || count < 64) {
            rows.push({
              code,
              label: `${chains[i]} / ${chains[j]}`,
              sublabel: `${i} · ${j}`
            });
            count++;
          }
        }
      }
      return rows;
    }

    chains.forEach((c1, i1) => {
      chains.forEach((c2, i2) => {
        const sub = ui.binaryBits <= 3 ? `Dec ${i1}${i2}` : `${i1} · ${i2}`;
        rows.push({
          code: `${c1}-${c2}`,
          label: `${c1} / ${c2}`,
          sublabel: sub
        });
      });
    });

    return rows;
  }

  function renderList() {
    const query = ui.search.trim().toLowerCase();
    const isGrid = ui.viewMode === 'grid';

    els.listHeader.classList.toggle('hidden', isGrid);
    els.listContainer.classList.toggle('grid-mode', isGrid);
    els.listContainer.innerHTML = '';

    const rows = buildRowList();
    const frag = document.createDocumentFragment();
    let shown = 0;

    rows.forEach((item) => {
      const entry = getEntry(item.code);
      const autoHk = computeAutoHotkey(item.code);
      const effectiveHk = entry.customHotkey || autoHk;
      const hasWord = Boolean(entry.word && entry.word.trim());

      if (ui.filter === 'filled' && !hasWord) return;
      if (ui.filter === 'empty' && hasWord) return;

      if (query) {
        const hay = `${item.code} ${item.label} ${item.sublabel} ${entry.word} ${effectiveHk}`.toLowerCase();
        if (!hay.includes(query)) return;
      }

      shown++;
      const row = document.createElement('div');
      row.className = 'cas-row';

      const isCustomHk = Boolean(entry.customHotkey);

      row.innerHTML = `
        <div class="cas-row-top-grid">
          <div class="cas-row-code">
            ${escapeAttr(item.label)}
            ${item.sublabel ? `<small>${escapeAttr(item.sublabel)}</small>` : ''}
          </div>
        </div>
        <input
          type="text"
          class="cas-word-input"
          value="${escapeAttr(entry.word)}"
          placeholder="Añadir palabra..."
          autocomplete="off"
        />
        <div class="cas-hotkey-wrap">
          <input
            type="text"
            class="cas-hotkey-input ${isCustomHk ? 'custom' : ''}"
            value="${escapeAttr(effectiveHk)}"
            placeholder="${escapeAttr(autoHk || 'atajo')}"
            maxlength="6"
            title="${isCustomHk ? 'Atajo personalizado' : 'Atajo automático según mapa de consonantes'}"
            autocomplete="off"
          />
          <button
            type="button"
            class="cas-reset-hk-btn ${isCustomHk ? '' : 'hidden'}"
            title="Volver al atajo automático (${escapeAttr(autoHk || 'vacío')})"
          >↺</button>
        </div>
      `;

      const wordInput = row.querySelector('.cas-word-input');
      const hkInput = row.querySelector('.cas-hotkey-input');
      const resetBtn = row.querySelector('.cas-reset-hk-btn');

      wordInput.addEventListener('input', () => {
        setEntryField(item.code, 'word', wordInput.value);
      });

      hkInput.addEventListener('input', () => {
        const val = hkInput.value.trim().toLowerCase();
        const latestAuto = computeAutoHotkey(item.code);
        if (!val || val === latestAuto) {
          setEntryField(item.code, 'customHotkey', '');
          hkInput.classList.remove('custom');
          resetBtn.classList.add('hidden');
        } else {
          setEntryField(item.code, 'customHotkey', val);
          hkInput.classList.add('custom');
          resetBtn.classList.remove('hidden');
        }
      });

      resetBtn.addEventListener('click', () => {
        const latestAuto = computeAutoHotkey(item.code);
        setEntryField(item.code, 'customHotkey', '');
        hkInput.value = latestAuto;
        hkInput.classList.remove('custom');
        resetBtn.classList.add('hidden');
      });

      frag.appendChild(row);
    });

    if (shown === 0) {
      const empty = document.createElement('div');
      empty.className = 'cas-empty-msg';
      empty.textContent = 'No hay elementos que coincidan con el filtro actual.';
      els.listContainer.appendChild(empty);
      return;
    }

    els.listContainer.appendChild(frag);
  }

  // --- EVENTOS DEL MODAL ---
  els.btnClose.addEventListener('click', close);
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) close();
  });

  els.discBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.discipline = btn.dataset.disc;
      ui.subview = ui.discipline === 'decimals' ? '2digits' : 'single';
      ui.search = '';
      renderAll();
    });
  });

  els.bitsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.binaryBits = Number(btn.dataset.bits);
      ui.search = '';
      renderAll();
    });
  });

  els.searchInput.addEventListener('input', () => {
    ui.search = els.searchInput.value;
    renderList();
  });

  els.filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filter = btn.dataset.filter;
      els.filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderList();
    });
  });

  els.viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.viewMode = btn.dataset.view;
      els.viewBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderList();
    });
  });

  function open(discipline = 'decimals', binaryBits = 3) {
    ui.open = true;
    ui.discipline = discipline === 'binaries' ? 'binaries' : 'decimals';
    ui.binaryBits = binaryBits;
    ui.subview = ui.discipline === 'decimals' ? '2digits' : 'single';
    ui.search = '';
    els.modal.classList.remove('hidden');
    renderAll();
  }

  function close() {
    ui.open = false;
    els.modal.classList.add('hidden');
  }

  // Mapa inverso tecla -> código para usar en Modo Lento
  function getHotkeyLookup(discipline, binaryBits) {
    const lookup = {};
    if (discipline === 'decimals') {
      for (let d = 0; d <= 9; d++) {
        const k = (data.decimals.consonantMap[String(d)]?.key || '').trim().toLowerCase();
        if (k && k.length === 1 && !lookup[k]) {
          lookup[k] = String(d);
        }
      }
    } else if (discipline === 'binaries') {
      const bMap = data.binaries[binaryBits]?.keyMap || {};
      Object.entries(bMap).forEach(([chain, rawKey]) => {
        const k = (rawKey || '').trim().toLowerCase();
        if (k && k.length === 1 && !lookup[k]) {
          lookup[k] = chain;
        }
      });
    }
    return lookup;
  }

  function getHotkeySummaryText(discipline, binaryBits) {
    const lookup = getHotkeyLookup(discipline, binaryBits);
    const pairs = Object.entries(lookup).map(([key, val]) => `${key}→${val}`);
    if (pairs.length === 0) {
      return 'No hay teclas de 1 carácter configuradas en el Casillero para esta modalidad.';
    }
    return `Atajos activos: ${pairs.join('  ·  ')}`;
  }

  window.CasilleroManager = {
    async init() {
      const saved = await window.SpeedMemoryDB.get('casillero', null);
      data = mergeCasilleroData(saved);
    },
    async reload() {
      const saved = await window.SpeedMemoryDB.get('casillero', null);
      data = mergeCasilleroData(saved);
      if (ui.open) renderAll();
    },
    open,
    close,
    isOpen: () => ui.open,
    getHotkeyLookup,
    getHotkeySummaryText
  };
})();