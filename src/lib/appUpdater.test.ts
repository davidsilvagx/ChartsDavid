import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __resetAppUpdaterForTest,
  canAttemptUpdate,
  checkForAppUpdate,
  getAppUpdateState,
  hasNewerBuild,
  isRemoteVersionManifest,
} from './appUpdater';
import { setMediaBusy } from './mediaActivity';

describe('appUpdater', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    });
    __resetAppUpdaterForTest();
    setMediaBusy('studio', false);
  });

  afterEach(() => {
    setMediaBusy('studio', false);
    __resetAppUpdaterForTest();
    vi.unstubAllGlobals();
  });

  it('validates remote manifests and detects when a new buildId is live', () => {
    expect(isRemoteVersionManifest({ version: '0.5.0', buildId: '0.5.0-123' })).toBe(true);
    expect(isRemoteVersionManifest({ version: '', buildId: '0.5.0-123' })).toBe(false);
    expect(isRemoteVersionManifest(null)).toBe(false);

    expect(hasNewerBuild('0.4.0-100', { version: '0.5.0', buildId: '0.5.0-200' })).toBe(true);
    expect(hasNewerBuild('0.5.0-200', { version: '0.5.0', buildId: '0.5.0-200' })).toBe(false);
  });

  it('triggers overlay, clears old caches, activates SW, reloads once, and blocks infinite reload loops', async () => {
    const clearCaches = vi.fn(async () => {});
    const activateServiceWorker = vi.fn(async () => {});
    const reload = vi.fn();

    const updated = await checkForAppUpdate(true, {
      localBuildId: '0.4.0-100',
      fetchManifest: async () => ({ version: '0.5.0', channel: 'beta', buildId: '0.5.0-200' }),
      clearCaches,
      activateServiceWorker,
      reload,
      minOverlayMs: 0,
      now: () => 10_000,
    });

    expect(updated).toBe(true);
    expect(activateServiceWorker).toHaveBeenCalledTimes(1);
    expect(clearCaches).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(getAppUpdateState().phase).toBe('updating');
    expect(getAppUpdateState().targetVersion).toBe('0.5.0');

    // Loop protection blocks retrying the exact same buildId within 60 seconds
    expect(canAttemptUpdate('0.5.0-200', 25_000)).toBe(false);
    // A brand-new buildId is allowed immediately
    expect(canAttemptUpdate('0.5.1-300', 25_000)).toBe(true);
  });

  it('defers reload while Studio is recording/playing and applies automatically once media finishes', async () => {
    setMediaBusy('studio', true);
    const clearCaches = vi.fn(async () => {});
    const activateServiceWorker = vi.fn(async () => {});
    const reload = vi.fn();

    const detected = await checkForAppUpdate(true, {
      localBuildId: '0.4.0-100',
      fetchManifest: async () => ({ version: '0.5.0', channel: 'beta', buildId: '0.5.0-999' }),
      clearCaches,
      activateServiceWorker,
      reload,
      minOverlayMs: 0,
      now: () => 10_000,
    });

    expect(detected).toBe(true);
    expect(getAppUpdateState().phase).toBe('deferred');
    expect(reload).not.toHaveBeenCalled();

    // Release active media (recording finished) -> auto-update proceeds smoothly
    setMediaBusy('studio', false);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1), { timeout: 2000 });
    expect(clearCaches).toHaveBeenCalledTimes(1);
    expect(getAppUpdateState().phase).toBe('updating');
  });
});
