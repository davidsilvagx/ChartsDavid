import release from '../../app-version.json';
import { mediaIsBusy, waitForMediaIdle } from './mediaActivity';

export interface RemoteVersionManifest {
  version: string;
  channel?: string;
  buildId: string;
  builtAt?: string;
}

export type AppUpdatePhase = 'idle' | 'deferred' | 'updating' | 'updated';
export type AppUpdateReason = 'deploy' | 'sw' | 'chunk-error';

export interface AppUpdateState {
  phase: AppUpdatePhase;
  currentVersion: string;
  targetVersion?: string;
  targetBuildId?: string;
  reason?: AppUpdateReason;
  step: string;
  progress: number;
}

export const CURRENT_VERSION = release.version;
export const CURRENT_CHANNEL = release.channel;
export const CURRENT_BUILD_ID =
  typeof __APP_BUILD_ID__ === 'string' && __APP_BUILD_ID__ ? __APP_BUILD_ID__ : `${release.version}-dev`;

const ATTEMPT_KEY = 'lastchart-updater:attempt:v1';
const JUST_UPDATED_KEY = 'lastchart-updater:just-updated:v1';
const LOOP_GUARD_MS = 60_000;
const POLL_INTERVAL_MS = 45_000;
const MIN_CHECK_GAP_MS = 8_000;
const TOAST_DURATION_MS = 4_800;

export function isRemoteVersionManifest(value: unknown): value is RemoteVersionManifest {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.version === 'string' &&
    candidate.version.trim().length > 0 &&
    typeof candidate.buildId === 'string' &&
    candidate.buildId.trim().length > 0
  );
}

export function hasNewerBuild(localBuildId: string, remote: RemoteVersionManifest): boolean {
  const local = localBuildId.trim();
  const next = remote.buildId.trim();
  if (!local || !next) return false;
  return local !== next;
}

function readSessionJSON<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSessionJSON(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Restricted storage */
  }
}

function removeSessionKey(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* Restricted storage */
  }
}

export function canAttemptUpdate(targetBuildId: string, now = Date.now()): boolean {
  const prev = readSessionJSON<{ buildId?: string; at?: number }>(ATTEMPT_KEY);
  if (!prev?.buildId || typeof prev.at !== 'number') return true;
  if (prev.buildId === targetBuildId && now - prev.at < LOOP_GUARD_MS) return false;
  return true;
}

function markAttemptedUpdate(targetBuildId: string, now = Date.now()): void {
  writeSessionJSON(ATTEMPT_KEY, { buildId: targetBuildId, at: now });
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

let state: AppUpdateState = {
  phase: 'idle',
  currentVersion: CURRENT_VERSION,
  step: '',
  progress: 0,
};

const listeners = new Set<() => void>();
let started = false;
let applying = false;
let waitingForIdle = false;
let lastCheckAt = 0;
let swRegistration: ServiceWorkerRegistration | null = null;
let controllerChangeResolvers: Array<() => void> = [];
let toastTimer: ReturnType<typeof setTimeout> | null = null;

function setState(next: Partial<AppUpdateState>): void {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

export function getAppUpdateState(): AppUpdateState {
  return state;
}

export function subscribeAppUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissUpdatedToast(): void {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (state.phase === 'updated') {
    setState({ phase: 'idle', step: '', progress: 0 });
  }
}

export interface UpdateRunnerDeps {
  localBuildId?: string;
  fetchManifest?: () => Promise<RemoteVersionManifest | null>;
  clearCaches?: () => Promise<void>;
  activateServiceWorker?: () => Promise<void>;
  reload?: () => void;
  minOverlayMs?: number;
  now?: () => number;
}

async function defaultFetchManifest(): Promise<RemoteVersionManifest | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const res = await fetch(`/version.json?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('json')) return null;
    const data: unknown = await res.json();
    return isRemoteVersionManifest(data) ? data : null;
  } catch {
    return null;
  }
}

async function defaultClearCaches(): Promise<void> {
  try {
    swRegistration?.active?.postMessage('CLEAR_CACHES');
    swRegistration?.waiting?.postMessage('CLEAR_CACHES');
  } catch {
    /* ignore */
  }
  if (typeof caches === 'undefined') return;
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('lastchart-')).map(key => caches.delete(key)));
  } catch {
    /* ignore */
  }
}

async function defaultActivateServiceWorker(): Promise<void> {
  const reg = swRegistration;
  if (!reg) return;
  try {
    await reg.update();
  } catch {
    /* Offline or transient network error */
  }
  const waiting = reg.waiting;
  if (!waiting) return;
  const changed = new Promise<void>(resolve => {
    controllerChangeResolvers.push(resolve);
    setTimeout(resolve, 900);
  });
  try {
    waiting.postMessage('SKIP_WAITING');
  } catch {
    return;
  }
  await changed;
}

export async function applyAppUpdateNow(
  target: { version?: string; buildId: string; reason: AppUpdateReason },
  deps: UpdateRunnerDeps = {},
): Promise<boolean> {
  if (applying) return false;
  const nowFn = deps.now ?? Date.now;
  if (!canAttemptUpdate(target.buildId, nowFn())) return false;

  applying = true;
  markAttemptedUpdate(target.buildId, nowFn());
  const startedAt = nowFn();
  const minOverlayMs = deps.minOverlayMs ?? (prefersReducedMotion() ? 220 : 950);

  setState({
    phase: 'updating',
    targetVersion: target.version,
    targetBuildId: target.buildId,
    reason: target.reason,
    step: 'Preparando as novidades…',
    progress: 26,
  });

  try {
    await (deps.activateServiceWorker ?? defaultActivateServiceWorker)();
    setState({ step: 'Afinando seus charts e músicas…', progress: 64 });
    await (deps.clearCaches ?? defaultClearCaches)();
    setState({ step: 'Aplicando melhorias para suas músicas…', progress: 90 });

    const elapsed = nowFn() - startedAt;
    if (elapsed < minOverlayMs) {
      await delay(minOverlayMs - elapsed);
    }

    writeSessionJSON(JUST_UPDATED_KEY, {
      version: target.version ?? CURRENT_VERSION,
      buildId: target.buildId,
      at: nowFn(),
    });
    setState({ step: 'Tudo afinado! Abrindo a nova versão…', progress: 100 });
    await delay(prefersReducedMotion() ? 40 : 140);

    const reload = deps.reload ?? (() => window.location.reload());
    reload();
    return true;
  } catch {
    applying = false;
    setState({ phase: 'idle', step: '', progress: 0 });
    return false;
  }
}

export async function triggerAppUpdateNow(deps?: UpdateRunnerDeps): Promise<boolean> {
  const buildId = state.targetBuildId ?? `manual-${Date.now()}`;
  return applyAppUpdateNow(
    {
      version: state.targetVersion,
      buildId,
      reason: state.reason ?? 'deploy',
    },
    deps,
  );
}

export async function handleDetectedUpdate(
  target: { version?: string; buildId: string; reason: AppUpdateReason },
  deps: UpdateRunnerDeps = {},
): Promise<'updating' | 'deferred' | 'skipped'> {
  if (applying) return 'skipped';
  const nowFn = deps.now ?? Date.now;
  if (!canAttemptUpdate(target.buildId, nowFn())) return 'skipped';

  // Never interrupt an active video export or audio recording; queue cleanly instead.
  if (target.reason !== 'chunk-error' && mediaIsBusy()) {
    setState({
      phase: 'deferred',
      targetVersion: target.version,
      targetBuildId: target.buildId,
      reason: target.reason,
      step: 'Atualização pronta · será aplicada ao concluir',
      progress: 0,
    });
    if (!waitingForIdle) {
      waitingForIdle = true;
      void waitForMediaIdle().then(() => {
        waitingForIdle = false;
        if (!applying && state.phase === 'deferred') {
          void applyAppUpdateNow(
            {
              version: state.targetVersion ?? target.version,
              buildId: state.targetBuildId ?? target.buildId,
              reason: state.reason ?? target.reason,
            },
            deps,
          );
        }
      });
    }
    return 'deferred';
  }

  const startedApply = await applyAppUpdateNow(target, deps);
  return startedApply ? 'updating' : 'skipped';
}

export async function checkForAppUpdate(force = false, deps: UpdateRunnerDeps = {}): Promise<boolean> {
  if (applying) return false;
  const nowFn = deps.now ?? Date.now;
  const now = nowFn();
  if (!force && now - lastCheckAt < MIN_CHECK_GAP_MS) return false;
  lastCheckAt = now;

  const localBuildId = deps.localBuildId ?? CURRENT_BUILD_ID;
  const remote = await (deps.fetchManifest ?? defaultFetchManifest)();
  if (!remote || !hasNewerBuild(localBuildId, remote)) return false;

  const outcome = await handleDetectedUpdate(
    { version: remote.version, buildId: remote.buildId, reason: 'deploy' },
    deps,
  );
  return outcome !== 'skipped';
}

function consumePostUpdateNotice(): void {
  const notice = readSessionJSON<{ version?: string; buildId?: string; at?: number }>(JUST_UPDATED_KEY);
  if (!notice) return;
  removeSessionKey(JUST_UPDATED_KEY);
  if (typeof notice.at === 'number' && Date.now() - notice.at > 120_000) return;

  setState({
    phase: 'updated',
    targetVersion: CURRENT_VERSION,
    step: `Atualizado para a versão ${CURRENT_VERSION}`,
    progress: 100,
  });
  toastTimer = setTimeout(() => {
    dismissUpdatedToast();
  }, TOAST_DURATION_MS);
}

export function __resetAppUpdaterForTest(): void {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  started = false;
  applying = false;
  waitingForIdle = false;
  lastCheckAt = 0;
  swRegistration = null;
  controllerChangeResolvers = [];
  state = {
    phase: 'idle',
    currentVersion: CURRENT_VERSION,
    step: '',
    progress: 0,
  };
  removeSessionKey(ATTEMPT_KEY);
  removeSessionKey(JUST_UPDATED_KEY);
}

export function startAppUpdater(): void {
  if (started || typeof window === 'undefined') return;
  started = true;

  // Expose a safe dev-only preview hook so UI states can be visually verified without reloading.
  if (import.meta.env.DEV) {
    (window as Window & { __previewAppUpdate?: (next: Partial<AppUpdateState> | null) => void }).__previewAppUpdate =
      next => {
        if (!next) {
          setState({ phase: 'idle', step: '', progress: 0, targetVersion: undefined, targetBuildId: undefined });
          return;
        }
        setState(next);
      };
    const preview = new URLSearchParams(window.location.search).get('previewUpdate');
    if (preview === 'updating') {
      setState({
        phase: 'updating',
        currentVersion: CURRENT_VERSION,
        targetVersion: '0.5.1',
        step: 'Afinando seus charts e músicas…',
        progress: 64,
      });
    } else if (preview === 'deferred') {
      setState({
        phase: 'deferred',
        currentVersion: CURRENT_VERSION,
        targetVersion: '0.5.1',
        step: 'Atualização pronta · será aplicada ao concluir',
        progress: 0,
      });
    } else if (preview === 'updated') {
      setState({
        phase: 'updated',
        currentVersion: '0.5.1',
        targetVersion: '0.5.1',
        step: 'Atualizado para a versão 0.5.1',
        progress: 100,
      });
    }
    return;
  }

  consumePostUpdateNotice();

  // Catch Vite lazy-chunk 404s right after a fresh Vercel deploy and seamlessly auto-update.
  window.addEventListener('vite:preloadError', event => {
    event.preventDefault();
    void (async () => {
      const remote = await defaultFetchManifest();
      await handleDetectedUpdate({
        version: remote?.version,
        buildId: remote?.buildId ?? `chunk-${Date.now()}`,
        reason: 'chunk-error',
      });
    })();
  });

  // Register Service Worker cleanly & wire lifecycle updates into the unified overlay flow.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (controllerChangeResolvers.length) {
          const list = controllerChangeResolvers;
          controllerChangeResolvers = [];
          list.forEach(resolve => resolve());
          return;
        }
        if (hadController && !applying) {
          void (async () => {
            const remote = await defaultFetchManifest();
            await handleDetectedUpdate({
              version: remote?.version,
              buildId: remote?.buildId ?? `sw-${Date.now()}`,
              reason: 'sw',
            });
          })();
        }
      });

      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then(reg => {
          swRegistration = reg;

          const triggerSwUpdate = async () => {
            const remote = await defaultFetchManifest();
            await handleDetectedUpdate({
              version: remote?.version,
              buildId: remote?.buildId ?? `sw-${Date.now()}`,
              reason: 'sw',
            });
          };

          if (reg.waiting && hadController) {
            void triggerSwUpdate();
          }

          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                void triggerSwUpdate();
              }
            });
          });
        })
        .catch(() => {
          /* App remains fully operational even without SW support */
        });
    });
  }

  // Immediate check shortly after boot (bypasses SW and HTTP cache completely via /version.json).
  setTimeout(() => {
    void checkForAppUpdate(true);
  }, 1_200);

  // Instant re-check when returning to the PWA / focusing window / regaining connection.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void swRegistration?.update().catch(() => {});
      void checkForAppUpdate(false);
    }
  });
  window.addEventListener('focus', () => {
    void checkForAppUpdate(false);
  });
  window.addEventListener('online', () => {
    void swRegistration?.update().catch(() => {});
    void checkForAppUpdate(true);
  });

  // Periodic lightweight heartbeat while the app is open on screen.
  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void swRegistration?.update().catch(() => {});
      void checkForAppUpdate(false);
    }
  }, POLL_INTERVAL_MS);
}
