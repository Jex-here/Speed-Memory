(() => {
  const SYNC_SCHEMA_VERSION = 2;
  const UPLOAD_DEBOUNCE_MS = 1500;
  const META_STORAGE_KEY = 'smpro_cloud_sync_meta_v1';
  const SYNCED_DB_KEYS = new Set(['config', 'panels', 'configPresets', 'casillero', 'stats', 'casilleroSrs']);

  let supabaseClient = null;
  let uploadTimer = null;
  let authSubscription = null;
  let initialized = false;
  let interactiveAuthPending = false;

  const state = {
    configured: false,
    sdkAvailable: false,
    modalOpen: false,
    authTab: 'magic', // 'magic' | 'password'
    status: 'disconnected', // 'unconfigured' | 'disconnected' | 'syncing' | 'synced' | 'conflict' | 'offline' | 'error'
    user: null,
    plan: 'free', // 'free' | 'pro'
    lastSyncedAt: null,
    pendingConflict: null, // { reason: 'first_sync' | 'conflict', remoteRow, remoteUpdatedAt }
    isSyncing: false,
    isApplyingRemote: false,
    isAuthSubmitting: false,
    feedback: null // { type: 'info' | 'success' | 'error' | 'warning', text: string }
  };

  // --- METADATOS LOCALES DE SINCRONIZACIÓN ---
  function readSyncMeta() {
    try {
      const raw = localStorage.getItem(META_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeSyncMeta(patch) {
    try {
      const next = { ...readSyncMeta(), ...patch };
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(next));
      return next;
    } catch {
      return {};
    }
  }

  // Serialización determinista (ordena claves) para comparar con jsonb de Postgres sin falsos conflictos
  function canonicalSerialize(value) {
    if (value === null || typeof value !== 'object') {
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      return '[' + value.map((item) => canonicalSerialize(item)).join(',') + ']';
    }
    const keys = Object.keys(value).sort();
    const parts = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (value[k] === undefined) continue;
      parts.push(JSON.stringify(k) + ':' + canonicalSerialize(value[k]));
    }
    return '{' + parts.join(',') + '}';
  }

  function extractComparablePayload(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
      config: raw.config ?? null,
      panels: Array.isArray(raw.panels) ? raw.panels : [],
      configPresets: raw.configPresets ?? { decimals: [], binaries: [], hex: [], cards: [] },
      casillero: raw.casillero ?? null,
      stats: Array.isArray(raw.stats) ? raw.stats : [],
      casilleroSrs: raw.casilleroSrs && typeof raw.casilleroSrs === 'object' ? raw.casilleroSrs : {}
    };
  }

  function computePayloadSignature(raw) {
    return canonicalSerialize(extractComparablePayload(raw));
  }

  function formatSyncTimestamp(isoStr) {
    if (!isoStr) return 'Todavía sin sincronizar';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return 'Fecha desconocida';
    try {
      return d.toLocaleString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function getRedirectUrl() {
    const { origin, pathname } = window.location;
    if (origin && origin !== 'null' && (origin.startsWith('http://') || origin.startsWith('https://'))) {
      return origin + pathname;
    }
    return undefined;
  }

  function cleanAuthParamsFromUrl() {
    try {
      const url = new URL(window.location.href);
      const authParams = ['code', 'type', 'token_hash', 'error', 'error_code', 'error_description'];
      let changed = false;
      authParams.forEach((p) => {
        if (url.searchParams.has(p)) {
          url.searchParams.delete(p);
          changed = true;
        }
      });
      if (
        url.hash &&
        (url.hash.includes('access_token=') ||
          url.hash.includes('refresh_token=') ||
          url.hash.includes('error_description='))
      ) {
        url.hash = '';
        changed = true;
      }
      if (changed) {
        const cleanUrl = url.pathname + (url.search ? url.search : '') + (url.hash ? url.hash : '');
        window.history.replaceState({}, document.title, cleanUrl);
      }
    } catch {
      // Ignorar si history.replaceState no está disponible
    }
  }

  function readConfigCredentials() {
    const cfg = window.SPEED_MEMORY_SUPABASE_CONFIG || {};
    const url = typeof cfg.SUPABASE_URL === 'string' ? cfg.SUPABASE_URL.trim() : '';
    const anonKey = typeof cfg.SUPABASE_ANON_KEY === 'string' ? cfg.SUPABASE_ANON_KEY.trim() : '';
    const validUrl = /^https?:\/\/.+/i.test(url);
    return {
      url,
      anonKey,
      isConfigured: Boolean(validUrl && anonKey)
    };
  }

  function waitForSupabaseSdk(timeoutMs = 8000) {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      return Promise.resolve(true);
    }
    const scriptEl = document.getElementById('supabase-sdk-script');
    if (!scriptEl) {
      return Promise.resolve(false);
    }
    if (scriptEl.dataset.loadFailed === '1') {
      return Promise.resolve(false);
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        scriptEl.removeEventListener('load', onLoad);
        scriptEl.removeEventListener('error', onError);
        resolve(ok);
      };
      const onLoad = () => {
        done(Boolean(window.supabase && typeof window.supabase.createClient === 'function'));
      };
      const onError = () => {
        scriptEl.dataset.loadFailed = '1';
        done(false);
      };
      const timer = setTimeout(() => {
        done(Boolean(window.supabase && typeof window.supabase.createClient === 'function'));
      }, timeoutMs);

      scriptEl.addEventListener('load', onLoad);
      scriptEl.addEventListener('error', onError);
    });
  }

  // --- REFERENCIAS AL DOM DEL MODAL Y BOTONES DE CUENTA ---
  const els = {
    btnDesktopAccount: document.getElementById('btn-open-account'),
    dotDesktopAccount: document.getElementById('account-status-dot'),
    btnMobileAccount: document.getElementById('btn-mobile-account'),
    dotMobileAccount: document.getElementById('mobile-account-status-dot'),

    modal: document.getElementById('account-modal'),
    btnClose: document.getElementById('btn-close-account'),

    unconfiguredBanner: document.getElementById('account-unconfigured-banner'),
    feedbackBanner: document.getElementById('account-feedback-banner'),

    // Vista sin sesión
    viewSignedOut: document.getElementById('account-view-signed-out'),
    btnGoogleLogin: document.getElementById('btn-account-google'),

    passwordForm: document.getElementById('account-password-form'),
    inputPassEmail: document.getElementById('input-account-pass-email'),
    inputPassSecret: document.getElementById('input-account-password'),
    btnPasswordSignIn: document.getElementById('btn-account-pass-signin'),
    btnPasswordSignUp: document.getElementById('btn-account-pass-signup'),

    // Vista con sesión
    viewSignedIn: document.getElementById('account-view-signed-in'),
    userEmail: document.getElementById('account-user-email'),
    syncStateText: document.getElementById('account-sync-state-text'),
    lastSyncLabel: document.getElementById('account-last-sync'),

    conflictBox: document.getElementById('account-conflict-box'),
    conflictText: document.getElementById('account-conflict-text'),
    conflictMeta: document.getElementById('account-conflict-meta'),
    btnConflictUpload: document.getElementById('btn-conflict-upload'),
    btnConflictDownload: document.getElementById('btn-conflict-download'),

    btnSyncNow: document.getElementById('btn-account-sync-now'),
    btnSignOut: document.getElementById('btn-account-signout')
  };

  function setFeedback(type, text) {
    state.feedback = text ? { type, text } : null;
    renderModal();
  }

  function clearFeedback() {
    state.feedback = null;
  }

  function updateStatusDots() {
    const dots = [
      els.dotDesktopAccount,
      els.dotMobileAccount
    ].filter(Boolean);
    const statusLabels = {
      unconfigured: 'Sincronización en la nube sin configurar (modo local)',
      disconnected: 'Sin iniciar sesión (modo local)',
      syncing: 'Sincronizando con la nube...',
      synced: 'Sincronizado con la nube',
      conflict: 'Sincronización pendiente de decisión',
      offline: 'Sin conexión (cambios guardados localmente)',
      error: 'Error de sincronización (pulsa Cuenta para reintentar)'
    };

    const tooltip = statusLabels[state.status] || 'Cuenta';

    dots.forEach((dot) => {
      dot.classList.remove('sync-synced', 'sync-syncing', 'sync-conflict', 'sync-error', 'ready');
      if (state.status === 'synced') {
        dot.classList.add('sync-synced');
      } else if (state.status === 'syncing') {
        dot.classList.add('sync-syncing');
      } else if (state.status === 'conflict') {
        dot.classList.add('sync-conflict');
      } else if (state.status === 'error' || state.status === 'offline') {
        dot.classList.add('sync-error');
      }
    });

    if (els.btnDesktopAccount) els.btnDesktopAccount.title = tooltip;
    if (els.btnMobileAccount) els.btnMobileAccount.title = tooltip;
  }

  function renderModal() {
    updateStatusDots();
    if (!els.modal) return;

    // Aviso si no está configurado o no se pudo cargar el SDK offline
    if (els.unconfiguredBanner) {
      if (!state.configured) {
        els.unconfiguredBanner.textContent =
          'La sincronización en la nube aún no está configurada. Puedes seguir usando Speed Memory Pro al 100% en modo local y sin conexión.';
        els.unconfiguredBanner.classList.remove('hidden');
      } else if (!state.sdkAvailable) {
        els.unconfiguredBanner.textContent =
          'Sin conexión con el servicio de cuentas en este momento. Tus datos siguen guardándose al instante en este dispositivo.';
        els.unconfiguredBanner.classList.remove('hidden');
      } else {
        els.unconfiguredBanner.classList.add('hidden');
      }
    }

    // Banner de feedback (éxito / aviso / error)
    if (els.feedbackBanner) {
      if (state.feedback && state.feedback.text) {
        els.feedbackBanner.textContent = state.feedback.text;
        els.feedbackBanner.className = `account-banner account-banner-${state.feedback.type || 'info'}`;
      } else {
        els.feedbackBanner.textContent = '';
        els.feedbackBanner.className = 'account-banner hidden';
      }
    }

    const isSignedIn = Boolean(state.user);
    if (els.viewSignedOut) els.viewSignedOut.classList.toggle('hidden', isSignedIn);
    if (els.viewSignedIn) els.viewSignedIn.classList.toggle('hidden', !isSignedIn);

    if (!isSignedIn) {
      const authDisabled = !state.configured || !state.sdkAvailable || state.isAuthSubmitting;
      if (els.btnGoogleLogin) els.btnGoogleLogin.disabled = authDisabled;
      if (els.btnPasswordSignIn) els.btnPasswordSignIn.disabled = authDisabled;
      if (els.btnPasswordSignUp) els.btnPasswordSignUp.disabled = authDisabled;
      if (els.inputPassEmail) els.inputPassEmail.disabled = !state.configured || !state.sdkAvailable;
      if (els.inputPassSecret) els.inputPassSecret.disabled = !state.configured || !state.sdkAvailable;
      return;
    }

    // Con sesión iniciada
    if (els.userEmail) {
      els.userEmail.textContent = state.user.email || 'Usuario conectado';
    }

    if (els.syncStateText) {
      const textMap = {
        syncing: 'Sincronizando...',
        synced: 'Sincronizado',
        conflict: 'Acción requerida',
        offline: 'Sin conexión (guardado local)',
        error: 'Error de sincronización'
      };
      els.syncStateText.textContent = textMap[state.status] || 'Conectado';
      els.syncStateText.className = `account-sync-pill status-${state.status}`;
    }

    if (els.lastSyncLabel) {
      els.lastSyncLabel.textContent = formatSyncTimestamp(state.lastSyncedAt);
    }

    // Bloque de resolución de conflicto / primera sincronización
    const hasConflict = Boolean(state.pendingConflict);
    if (els.conflictBox) {
      els.conflictBox.classList.toggle('hidden', !hasConflict);
      if (hasConflict) {
        if (els.conflictText) {
          els.conflictText.textContent =
            state.pendingConflict.reason === 'first_sync'
              ? 'Ya existen datos guardados tanto en este dispositivo como en tu cuenta en la nube. Elige qué versión quieres conservar para evitar sobrescribir nada por error:'
              : 'Se han detectado cambios tanto en este dispositivo como en la nube desde la última sincronización. Elige qué copia quieres mantener:';
        }
        if (els.conflictMeta) {
          const remoteDate = state.pendingConflict.remoteUpdatedAt
            ? formatSyncTimestamp(state.pendingConflict.remoteUpdatedAt)
            : 'Fecha desconocida';
          els.conflictMeta.textContent = `Última actualización en la nube: ${remoteDate}`;
        }
      }
    }

    const busy = state.isSyncing || state.isAuthSubmitting;
    if (els.btnConflictUpload) els.btnConflictUpload.disabled = busy;
    if (els.btnConflictDownload) els.btnConflictDownload.disabled = busy;
    if (els.btnSyncNow) {
      els.btnSyncNow.disabled = busy || hasConflict;
      els.btnSyncNow.textContent = state.isSyncing ? 'Sincronizando...' : 'Sincronizar ahora';
    }
    if (els.btnSignOut) els.btnSignOut.disabled = state.isAuthSubmitting;
  }

  // --- OPERACIONES CON SUPABASE ---
  async function fetchUserProfile(userId) {
    if (!supabaseClient || !userId) return 'free';
    try {
      const { data, error } = await supabaseClient
        .from('profiles')
        .select('plan')
        .eq('id', userId)
        .maybeSingle();

      if (error || !data) return 'free';
      return data.plan === 'pro' ? 'pro' : 'free';
    } catch {
      return 'free';
    }
  }

  async function fetchRemoteSyncRow(userId) {
    const { data, error } = await supabaseClient
      .from('user_sync')
      .select('schema_version, payload, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data || null;
  }

  async function pushLocalToCloud() {
    if (!supabaseClient || !state.user) return false;
    if (!navigator.onLine) {
      state.status = 'offline';
      writeSyncMeta({ hasLocalChangesSinceSync: true });
      renderModal();
      return false;
    }

    const appBridge = window.SpeedMemoryApp;
    if (!appBridge || typeof appBridge.buildFullSyncPayload !== 'function') return false;

    state.isSyncing = true;
    state.status = 'syncing';
    renderModal();

    try {
      const fullPayload = await appBridge.buildFullSyncPayload();
      const cloudBody = {
        config: fullPayload.config,
        panels: fullPayload.panels,
        configPresets: fullPayload.configPresets,
        casillero: fullPayload.casillero,
        stats: Array.isArray(fullPayload.stats) ? fullPayload.stats : [],
        casilleroSrs:
          fullPayload.casilleroSrs && typeof fullPayload.casilleroSrs === 'object'
            ? fullPayload.casilleroSrs
            : {}
      };

      const { data, error } = await supabaseClient
        .from('user_sync')
        .upsert(
          {
            user_id: state.user.id,
            schema_version: SYNC_SCHEMA_VERSION,
            payload: cloudBody
          },
          { onConflict: 'user_id' }
        )
        .select('updated_at')
        .single();

      if (error) throw error;

      const updatedAt = data?.updated_at || new Date().toISOString();
      const hash = computePayloadSignature(cloudBody);

      state.lastSyncedAt = updatedAt;
      state.pendingConflict = null;
      state.status = 'synced';
      writeSyncMeta({
        lastSyncedUserId: state.user.id,
        lastSyncedAt: updatedAt,
        lastSyncedHash: hash,
        hasLocalChangesSinceSync: false
      });
      return true;
    } catch (err) {
      state.status = navigator.onLine ? 'error' : 'offline';
      writeSyncMeta({ hasLocalChangesSinceSync: true });
      if (state.modalOpen) {
        setFeedback('error', err?.message || 'No se pudieron subir los datos a la nube.');
      }
      return false;
    } finally {
      state.isSyncing = false;
      renderModal();
    }
  }

  async function applyRemoteRowLocally(remoteRow) {
    const appBridge = window.SpeedMemoryApp;
    if (!appBridge || typeof appBridge.validateAndApplyPayload !== 'function') {
      throw new Error('La aplicación no está lista para aplicar datos.');
    }

    if (!remoteRow || !remoteRow.payload || typeof remoteRow.payload !== 'object') {
      throw new Error('Los datos de la nube están vacíos o dañados.');
    }

    const envelope = {
      schemaVersion: remoteRow.schema_version,
      config: remoteRow.payload.config,
      panels: remoteRow.payload.panels,
      configPresets: remoteRow.payload.configPresets,
      casillero: remoteRow.payload.casillero,
      stats: Array.isArray(remoteRow.payload.stats) ? remoteRow.payload.stats : [],
      casilleroSrs:
        remoteRow.payload.casilleroSrs && typeof remoteRow.payload.casilleroSrs === 'object'
          ? remoteRow.payload.casilleroSrs
          : {}
    };

    state.isApplyingRemote = true;
    try {
      await appBridge.validateAndApplyPayload(envelope, { silentDb: true });
      const normalizedAfterApply = await appBridge.buildFullSyncPayload();
      const updatedAt = remoteRow.updated_at || new Date().toISOString();
      const hash = computePayloadSignature(normalizedAfterApply);

      state.lastSyncedAt = updatedAt;
      state.pendingConflict = null;
      state.status = 'synced';
      writeSyncMeta({
        lastSyncedUserId: state.user.id,
        lastSyncedAt: updatedAt,
        lastSyncedHash: hash,
        hasLocalChangesSinceSync: false
      });
    } finally {
      state.isApplyingRemote = false;
    }
  }

  async function reconcileWithCloud({ openModalOnConflict = false, manual = false } = {}) {
    if (!supabaseClient || !state.user || state.isSyncing) return;
    if (!navigator.onLine) {
      state.status = 'offline';
      if (manual) setFeedback('warning', 'Sin conexión a internet. Tus datos locales están a salvo.');
      renderModal();
      return;
    }

    if (uploadTimer) {
      clearTimeout(uploadTimer);
      uploadTimer = null;
    }

    state.isSyncing = true;
    state.status = 'syncing';
    if (manual) clearFeedback();
    renderModal();

    try {
      const remoteRow = await fetchRemoteSyncRow(state.user.id);

      const appBridge = window.SpeedMemoryApp;
      const localPayload = await appBridge.buildFullSyncPayload();
      const localSig = computePayloadSignature(localPayload);
      const meta = readSyncMeta();
      const sameUserSyncedBefore = meta.lastSyncedUserId === state.user.id && Boolean(meta.lastSyncedHash);
      const hasLocalData = Boolean(
        (typeof appBridge.hasMeaningfulLocalData === 'function' && appBridge.hasMeaningfulLocalData()) ||
          meta.hasUserModifiedLocal
      );

      // Caso 1: La nube está vacía todavía -> inicializamos la nube con los datos locales
      if (!remoteRow || !remoteRow.payload || Object.keys(remoteRow.payload).length === 0) {
        state.isSyncing = false;
        const ok = await pushLocalToCloud();
        if (ok && manual) {
          setFeedback('success', 'Tus datos de este dispositivo se han guardado en la nube.');
        }
        return;
      }

      const remoteSig = computePayloadSignature(remoteRow.payload);

      // Caso 2: Ya son idénticos
      if (localSig === remoteSig) {
        state.lastSyncedAt = remoteRow.updated_at || meta.lastSyncedAt || new Date().toISOString();
        state.pendingConflict = null;
        state.status = 'synced';
        writeSyncMeta({
          lastSyncedUserId: state.user.id,
          lastSyncedAt: state.lastSyncedAt,
          lastSyncedHash: localSig,
          hasLocalChangesSinceSync: false
        });
        if (manual) setFeedback('success', 'Todo está sincronizado al día.');
        return;
      }

      // Caso 3: Primera sincronización en este dispositivo con esta cuenta
      if (!sameUserSyncedBefore) {
        if (hasLocalData) {
          // Hay datos locales y datos en la nube distintos: preguntar SIEMPRE antes de sobrescribir
          state.pendingConflict = {
            reason: 'first_sync',
            remoteRow,
            remoteUpdatedAt: remoteRow.updated_at
          };
          state.status = 'conflict';
          if (openModalOnConflict || manual) {
            openModal();
          }
          return;
        }

        // Dispositivo nuevo sin datos locales propios: descargar de la nube tras validar
        await applyRemoteRowLocally(remoteRow);
        if (manual) setFeedback('success', 'Datos descargados desde tu cuenta.');
        return;
      }

      // Caso 4: Mismo usuario ya sincronizado previamente en este dispositivo
      const lastSig = meta.lastSyncedHash;
      if (localSig === lastSig) {
        // Sin cambios locales sin subir, solo la nube avanzó en otro dispositivo
        await applyRemoteRowLocally(remoteRow);
        if (manual) setFeedback('success', 'Datos actualizados desde la nube.');
        return;
      }

      if (remoteSig === lastSig) {
        // Solo cambió este dispositivo mientras estaba offline
        state.isSyncing = false;
        const ok = await pushLocalToCloud();
        if (ok && manual) {
          setFeedback('success', 'Cambios locales subidos a la nube.');
        }
        return;
      }

      // Caso 5: Divergencia real (cambios en local y en nube) -> pedir decisión explícita
      state.pendingConflict = {
        reason: 'conflict',
        remoteRow,
        remoteUpdatedAt: remoteRow.updated_at
      };
      state.status = 'conflict';
      if (openModalOnConflict || manual) {
        openModal();
      }
    } catch (err) {
      state.status = navigator.onLine ? 'error' : 'offline';
      if (manual || state.modalOpen) {
        setFeedback('error', err?.message || 'No se pudo completar la sincronización.');
      }
    } finally {
      state.isSyncing = false;
      renderModal();
    }
  }

  function scheduleDebouncedUpload() {
    if (!supabaseClient || !state.user || state.isApplyingRemote || state.pendingConflict) {
      return;
    }

    if (!navigator.onLine) {
      state.status = 'offline';
      writeSyncMeta({ hasLocalChangesSinceSync: true });
      updateStatusDots();
      return;
    }

    if (uploadTimer) clearTimeout(uploadTimer);
    state.status = 'syncing';
    updateStatusDots();

    uploadTimer = setTimeout(() => {
      uploadTimer = null;
      if (!state.user || state.pendingConflict || state.isApplyingRemote) return;
      pushLocalToCloud();
    }, UPLOAD_DEBOUNCE_MS);
  }

  // --- GESTIÓN DE SESIÓN ---
  async function handleSessionChange(session, { fromAuthEvent = false } = {}) {
    const nextUser = session?.user || null;
    const prevUserId = state.user?.id || null;

    if (!nextUser) {
      if (uploadTimer) {
        clearTimeout(uploadTimer);
        uploadTimer = null;
      }
      state.user = null;
      state.plan = 'free';
      state.pendingConflict = null;
      state.isSyncing = false;
      state.status = state.configured ? 'disconnected' : 'unconfigured';
      renderModal();
      return;
    }

    state.user = nextUser;
    const meta = readSyncMeta();
    state.lastSyncedAt = meta.lastSyncedUserId === nextUser.id ? meta.lastSyncedAt || null : null;
    cleanAuthParamsFromUrl();
    renderModal();

    const isNewSignIn = prevUserId !== nextUser.id;
    const shouldSurfaceConflict = interactiveAuthPending || (fromAuthEvent && isNewSignIn);
    interactiveAuthPending = false;

    if (isNewSignIn) {
      await reconcileWithCloud({ openModalOnConflict: shouldSurfaceConflict, manual: false });
    }
  }

  function formatAuthError(err) {
    const raw = String(err?.message || '').trim();
    const low = raw.toLowerCase();
    if (low.includes('rate limit')) {
      return 'Supabase ha alcanzado el límite de correos por hora del plan gratuito (2 correos/hora). Espera un poco o desactiva "Confirm email" en Supabase durante las pruebas.';
    }
    if (low.includes('email not confirmed')) {
      return 'Tu correo todavía no está confirmado. Revisa tu bandeja de entrada o la carpeta de Spam.';
    }
    if (low.includes('invalid login credentials')) {
      return 'Correo o contraseña incorrectos.';
    }
    if (low.includes('unsupported provider') || low.includes('provider is not enabled')) {
      return 'El inicio de sesión con Google todavía no está activado en tu panel de Supabase (Authentication → Providers → Google).';
    }
    if (low.includes('user already registered')) {
      return 'Ese correo ya está registrado. Pulsa «Iniciar sesión».';
    }
    if (low.includes('invalid format') || low.includes('unable to validate email')) {
      return 'Introduce un correo electrónico con formato válido.';
    }
    return raw || 'No se pudo completar la autenticación.';
  }

  async function handleGoogleLogin() {
    if (!supabaseClient) return;
    clearFeedback();
    state.isAuthSubmitting = true;
    interactiveAuthPending = true;
    renderModal();
    try {
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getRedirectUrl()
        }
      });
      if (error) throw error;
    } catch (err) {
      interactiveAuthPending = false;
      setFeedback('error', formatAuthError(err));
    } finally {
      state.isAuthSubmitting = false;
      renderModal();
    }
  }

  async function handlePasswordAuth(mode) {
    if (!supabaseClient) return;
    const email = (els.inputPassEmail?.value || '').trim();
    const password = els.inputPassSecret?.value || '';

    if (!email) {
      setFeedback('warning', 'Introduce tu correo electrónico.');
      els.inputPassEmail?.focus();
      return;
    }
    if (password.length < 6) {
      setFeedback('warning', 'La contraseña debe tener al menos 6 caracteres.');
      els.inputPassSecret?.focus();
      return;
    }

    clearFeedback();
    state.isAuthSubmitting = true;
    interactiveAuthPending = true;
    renderModal();

    try {
      if (mode === 'signup') {
        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getRedirectUrl()
          }
        });
        if (error) throw error;
        if (data?.session) {
          if (els.inputPassSecret) els.inputPassSecret.value = '';
          setFeedback('success', 'Cuenta creada e inicio de sesión completado.');
        } else if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          interactiveAuthPending = false;
          setFeedback('warning', 'Ese correo ya tiene una cuenta creada. Pulsa «Iniciar sesión».');
        } else {
          interactiveAuthPending = false;
          setFeedback(
            'success',
            `Cuenta creada. Revisa tu correo (${email}) —incluida la carpeta de Spam— para confirmar la dirección antes de entrar.`
          );
        }
      } else {
        const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (els.inputPassSecret) els.inputPassSecret.value = '';
      }
    } catch (err) {
      interactiveAuthPending = false;
      setFeedback('error', formatAuthError(err));
    } finally {
      state.isAuthSubmitting = false;
      renderModal();
    }
  }

  async function handleSignOut() {
    if (!supabaseClient) return;
    clearFeedback();
    state.isAuthSubmitting = true;
    state.isSyncing = false;
    if (uploadTimer) {
      clearTimeout(uploadTimer);
      uploadTimer = null;
    }
    renderModal();

    try {
      await Promise.race([
        supabaseClient.auth.signOut({ scope: 'local' }),
        new Promise((resolve) => setTimeout(resolve, 3000))
      ]);
    } catch {
      // Garantizar cierre de sesión local aunque falle la red
    } finally {
      state.user = null;
      state.plan = 'free';
      state.pendingConflict = null;
      state.status = 'disconnected';
      state.isSyncing = false;
      state.isAuthSubmitting = false;
      setFeedback('info', 'Sesión cerrada. Tus datos siguen guardados localmente en este dispositivo.');
      renderModal();
    }
  }

  async function resolveConflictUpload() {
    if (!state.pendingConflict || !state.user) return;
    clearFeedback();
    const ok = await pushLocalToCloud();
    if (ok) {
      setFeedback('success', 'Datos de este dispositivo subidos a la nube correctamente.');
    }
  }

  async function resolveConflictDownload() {
    if (!state.pendingConflict || !state.user) return;
    const remoteRow = state.pendingConflict.remoteRow;
    clearFeedback();
    state.isSyncing = true;
    state.status = 'syncing';
    renderModal();

    try {
      await applyRemoteRowLocally(remoteRow);
      setFeedback('success', 'Datos de la nube descargados y aplicados en este dispositivo.');
    } catch (err) {
      state.status = 'conflict';
      setFeedback(
        'error',
        err?.message ||
          'Los datos de la nube no superaron la validación de seguridad. No se ha modificado ningún dato local.'
      );
    } finally {
      state.isSyncing = false;
      renderModal();
    }
  }

  // --- APERTURA / CIERRE DEL MODAL ---
  function openModal() {
    if (!els.modal) return;
    if (window.SpeedMemoryApp && typeof window.SpeedMemoryApp.closeMobileDrawers === 'function') {
      window.SpeedMemoryApp.closeMobileDrawers();
    }
    state.modalOpen = true;
    els.modal.classList.remove('hidden');
    renderModal();
    if (window.SpeedMemoryApp && typeof window.SpeedMemoryApp.syncMobileBackGuard === 'function') {
      setTimeout(window.SpeedMemoryApp.syncMobileBackGuard, 0);
    }
  }

  function closeModal() {
    if (!els.modal || !state.modalOpen) return;
    state.modalOpen = false;
    els.modal.classList.add('hidden');
    if (window.SpeedMemoryApp && typeof window.SpeedMemoryApp.syncMobileBackGuard === 'function') {
      setTimeout(window.SpeedMemoryApp.syncMobileBackGuard, 0);
    }
  }

  function isModalOpen() {
    return state.modalOpen;
  }

  // --- EVENTOS DEL MODAL ---
  function bindUIEvents() {
    if (els.btnClose) {
      els.btnClose.addEventListener('click', closeModal);
    }
    if (els.modal) {
      els.modal.addEventListener('pointerdown', (e) => {
        if (e.target === els.modal && (e.pointerType !== 'mouse' || e.button === 0)) {
          closeModal();
        }
      });
    }
    if (els.btnGoogleLogin) {
      els.btnGoogleLogin.addEventListener('click', handleGoogleLogin);
    }
    if (els.passwordForm) {
      els.passwordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handlePasswordAuth('signin');
      });
    }
    if (els.btnPasswordSignUp) {
      els.btnPasswordSignUp.addEventListener('click', () => handlePasswordAuth('signup'));
    }
    if (els.btnConflictUpload) {
      els.btnConflictUpload.addEventListener('click', resolveConflictUpload);
    }
    if (els.btnConflictDownload) {
      els.btnConflictDownload.addEventListener('click', resolveConflictDownload);
    }
    if (els.btnSyncNow) {
      els.btnSyncNow.addEventListener('click', () =>
        reconcileWithCloud({ openModalOnConflict: true, manual: true })
      );
    }
    if (els.btnSignOut) {
      els.btnSignOut.addEventListener('click', handleSignOut);
    }
  }

  // --- INICIALIZACIÓN NO BLOQUEANTE (LOCAL-FIRST) ---
  async function connectSupabaseIfPossible() {
    const creds = readConfigCredentials();
    state.configured = creds.isConfigured;

    if (!creds.isConfigured) {
      state.sdkAvailable = false;
      state.status = 'unconfigured';
      renderModal();
      return;
    }

    const sdkReady = await waitForSupabaseSdk();
    state.sdkAvailable = sdkReady;

    if (!sdkReady) {
      state.status = navigator.onLine ? 'error' : 'offline';
      renderModal();
      return;
    }

    if (!supabaseClient) {
      try {
        supabaseClient = window.supabase.createClient(creds.url, creds.anonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        });
      } catch {
        state.sdkAvailable = false;
        state.status = 'error';
        renderModal();
        return;
      }

      const { data: subData } = supabaseClient.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
          handleSessionChange(session, { fromAuthEvent: event === 'SIGNED_IN' });
        }
      });
      authSubscription = subData?.subscription || null;
    }

    try {
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;
      if (data?.session) {
        await handleSessionChange(data.session, { fromAuthEvent: false });
      } else {
        state.status = 'disconnected';
        renderModal();
      }
    } catch {
      state.status = navigator.onLine ? 'disconnected' : 'offline';
      renderModal();
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    bindUIEvents();

    // Escuchar escrituras locales en IndexedDB para programar subida en segundo plano
    if (window.SpeedMemoryDB && typeof window.SpeedMemoryDB.onChange === 'function') {
      window.SpeedMemoryDB.onChange((key) => {
        if (!SYNCED_DB_KEYS.has(key)) return;
        writeSyncMeta({ hasUserModifiedLocal: true });
        if (state.user) {
          writeSyncMeta({ hasLocalChangesSinceSync: true });
          scheduleDebouncedUpload();
        }
      });
    }

    // Reintentar sincronización automáticamente al recuperar la conexión
    window.addEventListener('online', () => {
      if (state.configured && !supabaseClient) {
        connectSupabaseIfPossible();
        return;
      }
      if (state.user && !state.pendingConflict) {
        const meta = readSyncMeta();
        if (meta.hasLocalChangesSinceSync || state.status === 'offline' || state.status === 'error') {
          reconcileWithCloud({ openModalOnConflict: false, manual: false });
        }
      }
    });

    window.addEventListener('offline', () => {
      if (state.user) {
        state.status = 'offline';
        renderModal();
      }
    });

    // Al volver a la pestaña/app desde otro dispositivo, comprobar si hay cambios más recientes en la nube
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (!navigator.onLine || !supabaseClient || !state.user) return;
      if (state.isSyncing || state.pendingConflict || state.isApplyingRemote) return;
      reconcileWithCloud({ openModalOnConflict: false, manual: false });
    });

    // Arrancar conexión con Supabase en segundo plano sin bloquear el arranque local
    connectSupabaseIfPossible();
  }

  window.CloudSync = {
    init,
    openModal,
    closeModal,
    isModalOpen,
    syncNow: () => reconcileWithCloud({ openModalOnConflict: true, manual: true }),
    getStatus: () => state.status,
    destroy: () => {
      if (authSubscription) authSubscription.unsubscribe();
      if (uploadTimer) clearTimeout(uploadTimer);
    }
  };
})();
