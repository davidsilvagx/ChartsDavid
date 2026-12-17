import { describe, expect, it } from 'vitest';
import { captureWorkspace, isWorkspaceKey, switchWorkspacePreferences } from './accountWorkspace';
import { mergeAccountSnapshots, parseAccountSnapshot, snapshotHashes, type AccountSnapshot } from './accountSync';
import { allowedLocal } from './projectSync';
import {
  APP_RESOURCES,
  COMPACT_PRESETS,
  DEFAULT_COMPACT_WIDGETS,
  DEFAULT_SHORTCUTS,
  moveItem,
  readWorkspacePrefs,
  sanitizeWorkspacePrefs,
  saveWorkspacePrefs,
  searchResources,
  WORKSPACE_PREFS_KEY,
} from './workspacePrefs';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: key => store.get(key) ?? null,
    key: i => [...store.keys()][i] ?? null,
    removeItem: key => { store.delete(key); },
    setItem: (key, val) => { store.set(key, String(val)); },
  };
}

describe('workspacePrefs and Compact Mode catalog', () => {
  it('returns clean defaults when storage is empty', () => {
    const prefs = readWorkspacePrefs(memoryStorage());
    expect(prefs.compactMode).toBe(false);
    expect(prefs.widgets).toEqual(DEFAULT_COMPACT_WIDGETS);
    expect(prefs.shortcuts).toEqual(DEFAULT_SHORTCUTS);
  });

  it('migrates legacy quick-access pins while adding Recap and Hall of Fame', () => {
    const storage = memoryStorage({
      'lastchart-studio:quick-access': JSON.stringify(['live', 'favorites', 'achievements']),
    });
    const prefs = readWorkspacePrefs(storage);
    expect(prefs.shortcuts).toContain('charts-live');
    expect(prefs.shortcuts).toContain('favorites');
    expect(prefs.shortcuts).toContain('achievements');
    expect(prefs.shortcuts).toContain('recap-stories');
    expect(prefs.shortcuts).toContain('hall-of-fame');
  });

  it('sanitizes invalid IDs, deduplicates, and guarantees at least one widget', () => {
    const clean = sanitizeWorkspacePrefs({
      compactMode: true,
      widgets: ['unknown-widget'],
      shortcuts: ['hall-of-fame', 'hall-of-fame', 'invalid-id'],
    });
    expect(clean.compactMode).toBe(true);
    expect(clean.widgets).toEqual(['shortcuts']);
    expect(clean.shortcuts).toEqual(['hall-of-fame']);
  });

  it('persists and reads back customized Compact Mode preferences', () => {
    const storage = memoryStorage();
    const preset = COMPACT_PRESETS[2];
    saveWorkspacePrefs({ compactMode: true, widgets: preset.widgets, shortcuts: preset.shortcuts }, storage);
    const loaded = readWorkspacePrefs(storage);
    expect(loaded).toEqual({ compactMode: true, widgets: preset.widgets, shortcuts: preset.shortcuts });
  });

  it('reorders items safely within bounds', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });

  it('finds resources by accent-insensitive keywords and category', () => {
    expect(searchResources('wrapped').some(r => r.id === 'recap-stories')).toBe(true);
    expect(searchResources('hall da fama').some(r => r.id === 'hall-of-fame')).toBe(true);
    expect(searchResources('grammy').some(r => r.id === 'awards')).toBe(true);
    expect(searchResources('video 60fps').some(r => r.id === 'studio')).toBe(true);
    expect(searchResources('', 'recap').every(r => r.category === 'recap')).toBe(true);
    expect(APP_RESOURCES.every(r => r.location.length > 0 && r.description.length > 0)).toBe(true);
  });

  it('syncs workspace-prefs key across devices, accounts, and cloud snapshots', async () => {
    expect(allowedLocal(WORKSPACE_PREFS_KEY)).toBe(true);
    expect(isWorkspaceKey(WORKSPACE_PREFS_KEY)).toBe(true);

    const storage = memoryStorage();
    const accountId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    switchWorkspacePreferences(accountId, false, storage);
    const custom = {
      compactMode: true,
      widgets: ['shortcuts', 'recap'] as const,
      shortcuts: ['hall-of-fame', 'recap-stories', 'studio'] as const,
    };
    saveWorkspacePrefs({ compactMode: custom.compactMode, widgets: [...custom.widgets], shortcuts: [...custom.shortcuts] }, storage);

    // Captures into account workspace & survives logout -> login on the same device
    const captured = captureWorkspace(storage);
    expect(captured[WORKSPACE_PREFS_KEY]).toBeTruthy();
    switchWorkspacePreferences('guest', false, storage);
    expect(storage.getItem(WORKSPACE_PREFS_KEY)).toBeNull();
    switchWorkspacePreferences(accountId, false, storage);
    expect(readWorkspacePrefs(storage)).toEqual(custom);

    // Survives Supabase cloud snapshot serialization & merge (new device / cleared storage)
    const snap: AccountSnapshot = {
      version: 1,
      lastfmApiKey: '',
      project: {
        app: 'LastChartStudioPro',
        type: 'project',
        version: 1,
        exportedAt: 'now',
        device: 'QA',
        local: captured,
        meta: {},
        audio: {},
      },
    };
    const parsed = parseAccountSnapshot(JSON.stringify(snap));
    expect(JSON.parse(parsed.project.local[WORKSPACE_PREFS_KEY])).toEqual(custom);

    const emptyBase: AccountSnapshot = { ...snap, project: { ...snap.project, local: {} } };
    const merged = await mergeAccountSnapshots(emptyBase, parsed, {
      revision: 1,
      hashes: await snapshotHashes(emptyBase),
    });
    expect(merged.conflicts).toEqual([]);
    expect(JSON.parse(merged.snapshot.project.local[WORKSPACE_PREFS_KEY])).toEqual(custom);
  });
});
