(() => {
  const DB_NAME = 'SpeedMemoryProDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'kv';
  const LS_PREFIX = 'smpro_db_';

  let idb = null;
  const changeListeners = new Set();

  function emitChange(key, value) {
    changeListeners.forEach((fn) => {
      try {
        fn(key, value);
      } catch {
        // Nunca romper la escritura local por un listener externo
      }
    });
  }

  function openIDB() {
    return new Promise((resolve) => {
      if (!('indexedDB' in window)) {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  function idbGet(key) {
    return new Promise((resolve) => {
      if (!idb) return resolve(undefined);
      try {
        const tx = idb.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(undefined);
      } catch {
        resolve(undefined);
      }
    });
  }

  function idbSet(key, value) {
    return new Promise((resolve) => {
      if (!idb) return resolve(false);
      try {
        const tx = idb.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function lsGet(key) {
    try {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw ? JSON.parse(raw) : undefined;
    } catch {
      return undefined;
    }
  }

  function lsSet(key, value) {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
    } catch {
      // Ignorar si almacenamiento lleno
    }
  }

  window.SpeedMemoryDB = {
    async init() {
      idb = await openIDB();
    },

    async get(key, fallback) {
      const fromIdb = await idbGet(key);
      if (fromIdb !== undefined) return fromIdb;
      const fromLs = lsGet(key);
      if (fromLs !== undefined) return fromLs;
      return fallback;
    },

    async set(key, value, options = {}) {
      lsSet(key, value);
      await idbSet(key, value);
      if (!options || !options.silent) {
        emitChange(key, value);
      }
    },

    onChange(listener) {
      if (typeof listener !== 'function') return () => {};
      changeListeners.add(listener);
      return () => changeListeners.delete(listener);
    },

    async exportAll() {
      const config = await this.get('config', null);
      const panels = await this.get('panels', []);
      const casillero = await this.get('casillero', null);
      return JSON.stringify(
        {
          app: 'SpeedMemoryPro',
          version: 2,
          exportedAt: new Date().toISOString(),
          config,
          panels,
          casillero
        },
        null,
        2
      );
    },

    async importAll(jsonText) {
      const parsed = JSON.parse(jsonText);
      if (!parsed || parsed.app !== 'SpeedMemoryPro') {
        throw new Error('Archivo no válido.');
      }
      if (parsed.config) await this.set('config', parsed.config);
      if (Array.isArray(parsed.panels)) await this.set('panels', parsed.panels);
      if (parsed.casillero) await this.set('casillero', parsed.casillero);
      return parsed;
    }
  };
})();