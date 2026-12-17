import { buildHallOfFame, buildRecap, type RecapPeriodOption } from '../lib/recap';
import type { EffectiveMeta } from '../lib/metadata';
import type { CachedWeek, Settings, SourceFilter } from '../lib/types';

type RecapRequest =
  | {
      mode: 'recap';
      cached: CachedWeek[];
      settings: Settings;
      source: SourceFilter;
      period: RecapPeriodOption;
      trackMetaEntries?: Array<[string, EffectiveMeta]>;
    }
  | {
      mode: 'hall';
      cached: CachedWeek[];
      settings: Settings;
      source: SourceFilter;
    };

self.onmessage = ({ data }: MessageEvent<RecapRequest>) => {
  try {
    if (data.mode === 'hall') {
      self.postMessage({ mode: 'hall', result: buildHallOfFame(data.cached, data.settings, data.source) });
    } else {
      self.postMessage({
        mode: 'recap',
        result: buildRecap(data.cached, data.settings, data.source, data.period, data.trackMetaEntries ?? []),
      });
    }
  } catch (error) {
    self.postMessage({
      mode: data.mode,
      error: error instanceof Error ? error.message : 'Não foi possível preparar este resumo agora.',
    });
  }
};
