/**
 * GistService v2 - Persistencia ROBUSTA con GitHub Gist API
 *
 * ESTRATEGIA ANTI-ECONNRESET:
 * ═══════════════════════════
 * 1. RETRY con backoff exponencial — si falla, reintenta 3 veces esperando más cada vez
 * 2. TIMEOUT por request — corta conexiones colgadas antes de que el servidor las corte
 * 3. OFFLINE QUEUE — si no hay red, encola los cambios y los sube cuando vuelva
 * 4. FALLBACK localStorage — SIEMPRE guarda local primero, luego sincroniza
 * 5. DEBOUNCE — agrupa escrituras rápidas en una sola llamada API
 * 6. ESTADO DE SYNC — la UI sabe en todo momento si los datos están sincronizados
 */

const GIST_API = 'https://api.github.com/gists';
const GIST_DESCRIPTION = 'Report Mina - Datos operacionales mineros [NO BORRAR]';
const FILE_CONFIG = 'reportmina_config.json';
const FILE_REPORTS = 'reportmina_reports.json';

// Claves localStorage (siempre se usa como cache local)
const LS = {
  token: 'reportmina_gh_token',
  gistId: 'reportmina_gist_id',
  config: 'reportmina_config',
  reports: 'reportmina_reports',
  pendingSync: 'reportmina_pending_sync',  // flag: hay cambios sin subir
  lastSync: 'reportmina_last_sync',
};

// ─── Utilidades ──────────────────────────────────────────────

/** Espera N milisegundos */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Fetch con timeout (previene conexiones colgadas que causan ECONNRESET) */
async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch con reintentos y backoff exponencial
 * - Intento 1: inmediato
 * - Intento 2: espera 1s
 * - Intento 3: espera 3s
 * - Intento 4: espera 7s
 * Solo reintenta errores de red (ECONNRESET, timeout, etc), NO errores HTTP 4xx
 */
async function fetchWithRetry(url, options = {}, { maxRetries = 3, timeoutMs = 15000 } = {}) {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetchWithTimeout(url, options, timeoutMs);

      // Si es error HTTP del cliente (4xx), no reintentar
      if (res.status >= 400 && res.status < 500) return res;

      // Si es error del servidor (5xx), reintentar
      if (res.status >= 500) {
        lastError = new Error(`HTTP ${res.status}`);
        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt) - 1000, 7000);
          console.warn(`[GistService] Server error ${res.status}, reintentando en ${delay}ms (${attempt + 1}/${maxRetries})`);
          await sleep(Math.max(delay, 500));
          continue;
        }
        return res; // Último intento, devolver lo que hay
      }

      return res; // 2xx, 3xx — éxito
    } catch (err) {
      lastError = err;
      // AbortError = timeout, TypeError = network error (ECONNRESET, etc)
      const isRetryable = err.name === 'AbortError' || err.name === 'TypeError' || err.message?.includes('fetch');

      if (isRetryable && attempt < maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 8000);
        console.warn(`[GistService] ${err.name}: ${err.message} — reintentando en ${delay}ms (${attempt + 1}/${maxRetries})`);
        await sleep(delay);
        continue;
      }
      throw err; // No retryable o últimos intentos agotados
    }
  }
  throw lastError;
}

// ─── Clase Principal ─────────────────────────────────────────

class GistService {
  constructor() {
    this.token = localStorage.getItem(LS.token) || '';
    this.gistId = localStorage.getItem(LS.gistId) || '';
    this.syncing = false;
    this._saveTimer = null;         // Timer para debounce
    this._listeners = new Set();    // Callbacks para cambios de estado
    this._online = navigator.onLine;

    // Escuchar cambios de conectividad
    window.addEventListener('online', () => {
      this._online = true;
      this._notify('online');
      // Al volver online, intentar sincronizar pendientes
      if (this.hasPendingSync()) {
        this._syncPending();
      }
    });
    window.addEventListener('offline', () => {
      this._online = false;
      this._notify('offline');
    });
  }

  // ─── Estado y listeners ──────────────────────────

  /** Registrar listener para cambios de estado (sync, error, online, offline) */
  onStateChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _notify(event, data) {
    this._listeners.forEach((fn) => {
      try { fn(event, data); } catch {}
    });
  }

  isOnline() { return this._online; }
  isConfigured() { return !!this.token; }
  hasPendingSync() { return localStorage.getItem(LS.pendingSync) === 'true'; }

  getLastSync() {
    const ts = localStorage.getItem(LS.lastSync);
    return ts ? new Date(parseInt(ts)) : null;
  }

  // ─── Token y sesión ──────────────────────────────

  setToken(token) {
    this.token = token;
    localStorage.setItem(LS.token, token);
  }

  logout() {
    this.token = '';
    this.gistId = '';
    localStorage.removeItem(LS.token);
    localStorage.removeItem(LS.gistId);
  }

  _headers() {
    return {
      'Authorization': `Bearer ${this.token}`,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json',
    };
  }

  // ─── localStorage (SIEMPRE disponible como cache) ─

  saveLocal(config, reports) {
    try {
      if (config !== undefined) localStorage.setItem(LS.config, JSON.stringify(config));
      if (reports !== undefined) localStorage.setItem(LS.reports, JSON.stringify(reports));
    } catch (e) {
      console.error('[GistService] Error guardando en localStorage:', e);
    }
  }

  loadLocal() {
    try {
      const config = localStorage.getItem(LS.config);
      const reports = localStorage.getItem(LS.reports);
      return {
        config: config ? JSON.parse(config) : null,
        reports: reports ? JSON.parse(reports) : {},
      };
    } catch {
      return { config: null, reports: {} };
    }
  }

  _markPending(pending) {
    if (pending) {
      localStorage.setItem(LS.pendingSync, 'true');
    } else {
      localStorage.removeItem(LS.pendingSync);
      localStorage.setItem(LS.lastSync, Date.now().toString());
    }
  }

  // ─── API de GitHub ───────────────────────────────

  async verifyToken() {
    try {
      const res = await fetchWithRetry('https://api.github.com/user', {
        headers: this._headers()
      }, { maxRetries: 2, timeoutMs: 10000 });

      if (!res.ok) return { ok: false, error: 'Token inválido o expirado' };
      const user = await res.json();
      return { ok: true, user: user.login, avatar: user.avatar_url };
    } catch (e) {
      return { ok: false, error: `Error de conexión: ${e.message}` };
    }
  }

  async findGist() {
    if (this.gistId) {
      try {
        const res = await fetchWithRetry(`${GIST_API}/${this.gistId}`, {
          headers: this._headers()
        }, { maxRetries: 2 });
        if (res.ok) return this.gistId;
      } catch {}
      this.gistId = '';
      localStorage.removeItem(LS.gistId);
    }

    try {
      let page = 1;
      while (page <= 5) {
        const res = await fetchWithRetry(`${GIST_API}?per_page=100&page=${page}`, {
          headers: this._headers()
        }, { maxRetries: 2 });
        if (!res.ok) break;
        const gists = await res.json();
        if (gists.length === 0) break;

        const found = gists.find((g) => g.description === GIST_DESCRIPTION);
        if (found) {
          this.gistId = found.id;
          localStorage.setItem(LS.gistId, found.id);
          return found.id;
        }
        page++;
      }
    } catch {}
    return null;
  }

  async createGist(configData, reportsData) {
    const res = await fetchWithRetry(GIST_API, {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        public: false,
        files: {
          [FILE_CONFIG]: { content: JSON.stringify(configData, null, 2) },
          [FILE_REPORTS]: { content: JSON.stringify(reportsData, null, 2) },
        },
      }),
    }, { maxRetries: 3, timeoutMs: 20000 });

    if (!res.ok) throw new Error(`Error creando Gist: HTTP ${res.status}`);
    const gist = await res.json();
    this.gistId = gist.id;
    localStorage.setItem(LS.gistId, gist.id);
    return gist.id;
  }

  // ─── Cargar datos (Gist → local) ────────────────

  async loadData() {
    // Siempre cargar local primero (instantáneo)
    const local = this.loadLocal();

    // Si no hay red o no hay token, devolver local
    if (!this._online || !this.token) return local;

    try {
      this._notify('syncing');
      const gistId = await this.findGist();
      if (!gistId) {
        this._notify('synced');
        return local;
      }

      const res = await fetchWithRetry(`${GIST_API}/${gistId}`, {
        headers: this._headers(),
      }, { maxRetries: 3 });

      if (!res.ok) {
        this._notify('error', 'Error leyendo datos remotos');
        return local; // Fallback a local
      }

      const gist = await res.json();
      const config = gist.files[FILE_CONFIG]
        ? JSON.parse(gist.files[FILE_CONFIG].content)
        : local.config;
      const reports = gist.files[FILE_REPORTS]
        ? JSON.parse(gist.files[FILE_REPORTS].content)
        : local.reports;

      // Actualizar cache local
      this.saveLocal(config, reports);
      this._markPending(false);
      this._notify('synced');

      return { config, reports };
    } catch (e) {
      console.warn('[GistService] Carga remota falló, usando datos locales:', e.message);
      this._notify('error', 'Sin conexión — usando datos locales');
      return local; // Fallback a local
    }
  }

  // ─── Guardar datos (local → Gist con debounce) ──

  /**
   * Guarda inmediatamente en localStorage y programa una subida a Gist
   * con debounce de 2 segundos (agrupa escrituras rápidas).
   */
  save(configData, reportsData) {
    // 1. Guardar LOCAL inmediatamente (nunca se pierde)
    this.saveLocal(configData, reportsData);
    this._markPending(true);
    this._notify('pending');

    // 2. Debounce la subida remota
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this._uploadToGist(configData, reportsData);
    }, 2000);
  }

  /** Subida real a Gist con manejo de errores */
  async _uploadToGist(configData, reportsData) {
    if (!this.token || !this._online) return; // Queda en cola local
    if (this.syncing) return;
    this.syncing = true;
    this._notify('syncing');

    try {
      if (!this.gistId) {
        await this.createGist(configData, reportsData);
      } else {
        const res = await fetchWithRetry(`${GIST_API}/${this.gistId}`, {
          method: 'PATCH',
          headers: this._headers(),
          body: JSON.stringify({
            files: {
              [FILE_CONFIG]: { content: JSON.stringify(configData, null, 2) },
              [FILE_REPORTS]: { content: JSON.stringify(reportsData, null, 2) },
            },
          }),
        }, { maxRetries: 3, timeoutMs: 20000 });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      }

      this._markPending(false);
      this._notify('synced');
    } catch (e) {
      console.error('[GistService] Error subiendo a Gist:', e.message);
      this._notify('error', `No se pudo sincronizar: ${e.message}`);
      // Los datos están seguros en localStorage — se reintentará
    } finally {
      this.syncing = false;
    }
  }

  /** Intentar sincronizar cambios pendientes (se llama al volver online) */
  async _syncPending() {
    if (!this.hasPendingSync()) return;
    const local = this.loadLocal();
    if (local.config) {
      await this._uploadToGist(local.config, local.reports);
    }
  }

  /** Forzar sincronización manual */
  async forceSync() {
    const local = this.loadLocal();
    if (local.config) {
      this.syncing = false; // Reset para permitir
      await this._uploadToGist(local.config, local.reports);
    }
  }
}

// Singleton
export const gistService = new GistService();
export default gistService;
