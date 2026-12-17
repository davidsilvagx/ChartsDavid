import { Temporal } from '@js-temporal/polyfill';
import { formatDateBR, makeWeeks } from './calendar';
import {
  buildCharts,
  computeRecords,
  getCertification,
  getLibrary,
  itemOf,
  normalize,
  selectScrobblesForFilter,
  type CertificationTier,
} from './charts';
import { closedCache } from './closedWeeks';
import { genreGroupsOf, type GenreGroup } from './grammy';
import { listeningTime, metaKey, type EffectiveMeta } from './metadata';
import { computeProfile, musicalSign, PERSONAS, type MusicalSign, type ProfileResult } from './profile';
import type { CachedWeek, ChartWeek, Item, Kind, Scrobble, Settings, SourceFilter, Week } from './types';

export type RecapUnit = 'year' | 'quarter' | 'month' | 'all';

export interface RecapPeriodOption {
  unit: RecapUnit;
  id: string;
  label: string;
  shortLabel: string;
  start: number;
  end: number;
  previous?: { id: string; label: string; start: number; end: number };
}

export interface RecapTrackItem extends Item {
  share: number;
  firstPlayTs: number;
  peakDay: { date: string; plays: number } | null;
  weeksAtOne: number;
  peakRank: number | null;
  weeksOnChart: number;
}

export interface SuperfanTier {
  level: 'lendario' | 'devoto' | 'favorito' | 'rotacao';
  label: string;
  badge: string;
}

export interface RecapArtistItem extends Item {
  share: number;
  uniqueTracks: number;
  uniqueAlbums: number;
  activeDays: number;
  longestRun: number;
  weeksAtOne: number;
  peakRank: number | null;
  weeksOnChart: number;
  superfan: SuperfanTier;
}

export interface RecapAlbumItem extends Item {
  share: number;
  uniqueTracks: number;
  weeksAtOne: number;
  peakRank: number | null;
  weeksOnChart: number;
}

export interface RecapTimelinePoint {
  id: string;
  label: string;
  plays: number;
  topArtist: string;
  topTrack: string;
  topAlbum: string;
  eraShift: boolean;
}

export interface RecapEraPhase {
  artist: string;
  fromLabel: string;
  toLabel: string;
  plays: number;
  buckets: number;
  signatureTrack: string;
}

export interface RecapComparison {
  previousLabel: string;
  previousPlays: number;
  playsDelta: number;
  playsPercent: number | null;
  previousArtists: number;
  artistsDelta: number;
  previousActiveDays: number;
  activeDaysDelta: number;
}

export interface RecapGenreStat {
  group: GenreGroup;
  label: string;
  plays: number;
  share: number;
}

export interface RecapScrobbleMoment {
  timestamp: number;
  dateLabel: string;
  track: string;
  artist: string;
  album: string;
  image: string;
}

export interface RecapData {
  period: RecapPeriodOption;
  totalPlays: number;
  uniqueTracks: number;
  uniqueArtists: number;
  uniqueAlbums: number;
  activeDays: number;
  totalDays: number;
  avgPlaysPerActiveDay: number;
  longestDayStreak: { days: number; startDate: string; endDate: string } | null;
  coverage: { loadedWeeks: number; totalWeeks: number; missingWeeks: number };
  hasMissingBefore: boolean;
  listeningMs: number;
  durationCoverage: number;
  previous: RecapComparison | null;
  topTracks: RecapTrackItem[];
  topArtists: RecapArtistItem[];
  topAlbums: RecapAlbumItem[];
  mosaicAlbums: Item[];
  timeline: RecapTimelinePoint[];
  eras: RecapEraPhase[];
  hours: number[];
  peakHour: number;
  daypart: 'madrugada' | 'manhã' | 'tarde' | 'noite';
  weekdays: number[]; // 0=Seg .. 6=Dom
  peakWeekday: number;
  weekendShare: number;
  peakDay: { date: string; plays: number; topArtist: string; topTrack: string; topTrackPlays: number } | null;
  discoveryRate: number | null;
  newArtistsCount: number;
  newTracksCount: number;
  topDiscoveries: Array<{ kind: 'artists' | 'tracks'; item: Item; firstDate: string }>;
  firstMoment: RecapScrobbleMoment | null;
  lastMoment: RecapScrobbleMoment | null;
  profile: ProfileResult | null;
  persona: { code: string; name: string; tagline: string } | null;
  sign: MusicalSign | null;
  topGenres: RecapGenreStat[];
  genreCoverage: number;
}

export interface HallLegend {
  item: Item;
  peak: number | null;
  weeks: number;
  weeksAtOne: number;
  certification: CertificationTier;
  yearsPresent: number;
}

export interface HallHitmaker {
  artist: string;
  item: Item;
  numberOneSongs: number;
  totalWeeksAtOne: number;
  songs: string[];
}

export interface HallYearChampion {
  year: number;
  plays: number;
  loadedWeeks: number;
  totalWeeks: number;
  uniqueArtists: number;
  uniqueTracks: number;
  topArtist: Item | null;
  topTrack: Item | null;
  topAlbum: Item | null;
}

export interface HallMilestone {
  count: number;
  label: string;
  timestamp: number;
  dateLabel: string;
  track: string;
  artist: string;
  album: string;
  image: string;
}

export interface HallOfFameData {
  totals: {
    plays: number;
    tracks: number;
    artists: number;
    albums: number;
    loadedWeeks: number;
    totalWeeks: number;
    activeDays: number;
    firstYear: number | null;
    lastYear: number | null;
  };
  hasMissingGaps: boolean;
  legends: Record<Kind, HallLegend[]>;
  crowns: Record<Kind, HallLegend[]>;
  hitmakers: HallHitmaker[];
  yearlyChampions: HallYearChampion[];
  certifications: {
    tracksSummary: Record<Exclude<CertificationTier['tier'], 'none'>, number>;
    albumsSummary: Record<Exclude<CertificationTier['tier'], 'none'>, number>;
    tracks: Array<{ item: Item; cert: CertificationTier }>;
    albums: Array<{ item: Item; cert: CertificationTier }>;
  };
  milestones: HallMilestone[];
  records: {
    peakDay: { date: string; plays: number; topArtist: string; topTrack: string } | null;
    peakWeek: { id: string; number: number; label: string; plays: number; leaderName: string; leaderArtist: string } | null;
    longestDayStreak: { days: number; startDate: string; endDate: string } | null;
    mostConsistentArtist: { item: Item; yearsPresent: number } | null;
    longestChartRun: { item: Item; weeks: number; peak: number } | null;
    biggestJump: { item: Item; jump: number; weekLabel: string; weekNumber: number } | null;
    biggestComeback: { item: Item; hiatusWeeks: number } | null;
  };
}

const GENRE_LABELS: Partial<Record<GenreGroup, string>> = {
  pop: 'Pop',
  'asian-pop': 'Pop asiático / K-Pop',
  dance: 'Dance & Eletrônica',
  rock: 'Rock',
  metal: 'Metal',
  alternative: 'Alternativo & Indie',
  rnb: 'R&B / Soul',
  rap: 'Rap & Hip-Hop',
  jazz: 'Jazz',
  country: 'Country',
  latin: 'Latino',
  urbano: 'Urbano / Reggaeton',
  reggae: 'Reggae',
  classical: 'Clássico',
  soundtrack: 'Trilhas Sonoras',
  folk: 'Folk & Acústico',
  gospel: 'Gospel',
  christian: 'Cristã',
  african: 'Música Africana',
  'new-age': 'Ambient & New Age',
};

const MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTH_LONG = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const QUARTER_RANGE = ['Jan–Mar', 'Abr–Jun', 'Jul–Set', 'Out–Dez'];
const WEEKDAY_MAP: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
export const WEEKDAY_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;
export const WEEKDAY_FULL = ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo'] as const;

function epochOf(date: Temporal.PlainDate, timeZone: string): number {
  return Number(date.toZonedDateTime(timeZone).epochMilliseconds) / 1000;
}

function makeLocalClock(timeZone: string) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    hour: '2-digit',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const cache = new Map<number, { year: number; month: number; day: string; hour: number; weekday: number; weekend: boolean }>();
  return (ts: number) => {
    const bucket = Math.floor(ts / 1800);
    let hit = cache.get(bucket);
    if (!hit) {
      const parts = Object.fromEntries(fmt.formatToParts(new Date(bucket * 1800 * 1000)).map(p => [p.type, p.value]));
      const weekday = WEEKDAY_MAP[parts.weekday] ?? 0;
      hit = {
        year: Number(parts.year),
        month: Number(parts.month),
        day: `${parts.year}-${parts.month}-${parts.day}`,
        hour: Number(parts.hour) % 24,
        weekday,
        weekend: weekday >= 5,
      };
      cache.set(bucket, hit);
    }
    return hit;
  };
}

function computeLongestStreak(days: Set<string>): { days: number; startDate: string; endDate: string } | null {
  if (!days.size) return null;
  const sorted = [...days].sort();
  let bestLen = 1;
  let bestStart = sorted[0];
  let bestEnd = sorted[0];
  let curLen = 1;
  let curStart = sorted[0];
  let prev = Temporal.PlainDate.from(sorted[0]);
  for (let i = 1; i < sorted.length; i++) {
    const curr = Temporal.PlainDate.from(sorted[i]);
    if (prev.add({ days: 1 }).equals(curr)) {
      curLen++;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
        bestEnd = sorted[i];
      }
    } else {
      curLen = 1;
      curStart = sorted[i];
    }
    prev = curr;
  }
  return { days: bestLen, startDate: bestStart, endDate: bestEnd };
}

function superfanFor(plays: number, share: number): SuperfanTier {
  if (plays >= 400 || share >= 0.22) return { level: 'lendario', label: 'Superfã Lendário', badge: 'Nível 4' };
  if (plays >= 150 || share >= 0.12) return { level: 'devoto', label: 'Devoção Máxima', badge: 'Nível 3' };
  if (plays >= 60 || share >= 0.06) return { level: 'favorito', label: 'Favorito da Era', badge: 'Nível 2' };
  return { level: 'rotacao', label: 'Em Rotação', badge: 'Nível 1' };
}

function daypartFromHours(hours: number[]): 'madrugada' | 'manhã' | 'tarde' | 'noite' {
  const sum = (from: number, to: number) => hours.slice(from, to).reduce((n, v) => n + v, 0);
  const parts = [
    ['madrugada', sum(0, 6)],
    ['manhã', sum(6, 12)],
    ['tarde', sum(12, 18)],
    ['noite', sum(18, 24)],
  ] as const;
  return [...parts].sort((a, b) => b[1] - a[1])[0][0];
}

function formatIsoDay(iso: string): string {
  try {
    return formatDateBR(iso);
  } catch {
    return iso;
  }
}

/** Lista todos os períodos de Recap disponíveis para os dados sincronizados. */
export function listRecapPeriods(
  cached: CachedWeek[],
  settings: Pick<Settings, 'startDate' | 'timezone'>,
  now = Date.now(),
): Record<RecapUnit, RecapPeriodOption[]> {
  const calendar = makeWeeks(settings, now).filter(w => !w.partial);
  const closed = closedCache(calendar, cached);
  const tz = settings.timezone;
  const maxEnd = calendar.at(-1)?.end ?? Math.floor(now / 1000);
  const minStart = calendar[0]?.start ?? 0;

  if (!closed.length) {
    return { year: [], quarter: [], month: [], all: [] };
  }

  const clock = makeLocalClock(tz);
  const yearSet = new Set<number>();
  const quarterSet = new Set<string>();
  const monthSet = new Set<string>();

  for (const cw of closed) {
    const s = clock(cw.week.start);
    const e = clock(Math.max(cw.week.start, cw.week.end - 1));
    for (const pt of [s, e]) {
      yearSet.add(pt.year);
      const q = Math.floor((pt.month - 1) / 3) + 1;
      quarterSet.add(`${pt.year}-Q${q}`);
      monthSet.add(`${pt.year}-${String(pt.month).padStart(2, '0')}`);
    }
  }

  const years = [...yearSet].sort((a, b) => b - a).map((y): RecapPeriodOption => {
    const d0 = Temporal.PlainDate.from(`${y}-01-01`);
    const d1 = d0.add({ years: 1 });
    const p0 = d0.subtract({ years: 1 });
    return {
      unit: 'year',
      id: String(y),
      label: `Recap ${y}`,
      shortLabel: String(y),
      start: epochOf(d0, tz),
      end: Math.min(epochOf(d1, tz), maxEnd),
      previous: {
        id: String(y - 1),
        label: String(y - 1),
        start: epochOf(p0, tz),
        end: epochOf(d0, tz),
      },
    };
  });

  const quarters = [...quarterSet].sort().reverse().map((qid): RecapPeriodOption => {
    const [ys, qs] = qid.split('-Q');
    const y = Number(ys);
    const q = Number(qs);
    const startMonth = (q - 1) * 3 + 1;
    const d0 = Temporal.PlainDate.from({ year: y, month: startMonth, day: 1 });
    const d1 = d0.add({ months: 3 });
    const p0 = d0.subtract({ months: 3 });
    const pq = Math.floor((p0.month - 1) / 3) + 1;
    return {
      unit: 'quarter',
      id: qid,
      label: `${q}º Trimestre ${y} (${QUARTER_RANGE[q - 1]})`,
      shortLabel: `T${q} ${y} · ${QUARTER_RANGE[q - 1]}`,
      start: epochOf(d0, tz),
      end: Math.min(epochOf(d1, tz), maxEnd),
      previous: {
        id: `${p0.year}-Q${pq}`,
        label: `T${pq} ${p0.year}`,
        start: epochOf(p0, tz),
        end: epochOf(d0, tz),
      },
    };
  });

  const months = [...monthSet].sort().reverse().map((mid): RecapPeriodOption => {
    const [ys, ms] = mid.split('-');
    const y = Number(ys);
    const m = Number(ms);
    const d0 = Temporal.PlainDate.from({ year: y, month: m, day: 1 });
    const d1 = d0.add({ months: 1 });
    const p0 = d0.subtract({ months: 1 });
    return {
      unit: 'month',
      id: mid,
      label: `${MONTH_LONG[m - 1]} de ${y}`,
      shortLabel: `${MONTH_SHORT[m - 1]}/${String(y).slice(-2)}`,
      start: epochOf(d0, tz),
      end: Math.min(epochOf(d1, tz), maxEnd),
      previous: {
        id: `${p0.year}-${String(p0.month).padStart(2, '0')}`,
        label: `${MONTH_SHORT[p0.month - 1]}/${String(p0.year).slice(-2)}`,
        start: epochOf(p0, tz),
        end: epochOf(d0, tz),
      },
    };
  });

  const firstYear = years.at(-1)?.shortLabel ?? '';
  const lastYear = years[0]?.shortLabel ?? '';
  const all: RecapPeriodOption[] = [
    {
      unit: 'all',
      id: 'all',
      label: firstYear && lastYear && firstYear !== lastYear ? `Todo o Histórico (${firstYear}–${lastYear})` : 'Todo o Histórico',
      shortLabel: 'Todo o histórico',
      start: minStart,
      end: maxEnd,
    },
  ];

  return { year: years, quarter: quarters, month: months, all };
}

function chartStatsByItem(charts: ChartWeek[]) {
  const map = new Map<string, { peak: number; weeks: number; weeksAtOne: number }>();
  for (const w of charts) {
    if (w.status !== 'loaded') continue;
    for (const e of w.entries) {
      const prev = map.get(e.id);
      if (prev) {
        prev.peak = Math.min(prev.peak, e.rank);
        prev.weeks++;
        if (e.rank === 1) prev.weeksAtOne++;
      } else {
        map.set(e.id, { peak: e.rank, weeks: 1, weeksAtOne: e.rank === 1 ? 1 : 0 });
      }
    }
  }
  return map;
}

/** Calcula o Recap completo (Spotify Wrapped + YouTube Music Recap + Last.fm Report). */
export function buildRecap(
  cached: CachedWeek[],
  settings: Settings,
  source: SourceFilter,
  period: RecapPeriodOption,
  trackMetaEntries: Array<[string, EffectiveMeta]> = [],
  now = Date.now(),
): RecapData {
  const calendar = makeWeeks(settings, now).filter(w => !w.partial);
  const closed = closedCache(calendar, cached);
  const loadedIds = new Set(closed.map(w => w.week.id));
  const tz = settings.timezone;
  const clock = makeLocalClock(tz);
  const trackMeta = new Map<string, EffectiveMeta>(trackMetaEntries);

  const periodCalendar = calendar.filter(w => w.end > period.start && w.start < period.end);
  const loadedWeeks = periodCalendar.filter(w => loadedIds.has(w.id)).length;
  const totalWeeks = periodCalendar.length;
  const hasMissingBefore = calendar.some(w => w.end <= period.start && !loadedIds.has(w.id));

  // Global first-heard maps across all cached closed weeks (for discoveries)
  const firstTrackTs = new Map<string, number>();
  const firstArtistTs = new Map<string, number>();
  const inRange: Scrobble[] = [];
  const prevRange: Scrobble[] = [];

  for (const cw of closed) {
    const list = selectScrobblesForFilter(cw.scrobbles, settings.deduplicate, source, cw.week.start, cw.week.end);
    for (const s of list) {
      const trItem = itemOf(s, 'tracks', settings.aliases);
      const arItem = itemOf(s, 'artists', settings.aliases);
      if (trItem) {
        const seen = firstTrackTs.get(trItem.id);
        if (seen === undefined || s.timestamp < seen) firstTrackTs.set(trItem.id, s.timestamp);
      }
      if (arItem) {
        const seen = firstArtistTs.get(arItem.id);
        if (seen === undefined || s.timestamp < seen) firstArtistTs.set(arItem.id, s.timestamp);
      }
      if (s.timestamp >= period.start && s.timestamp < period.end) {
        inRange.push(s);
      }
      if (period.previous && s.timestamp >= period.previous.start && s.timestamp < period.previous.end) {
        prevRange.push(s);
      }
    }
  }

  inRange.sort((a, b) => a.timestamp - b.timestamp);

  // Build weekly charts overlapping period for accurate ZeroCharts peak/#1/weeks stats
  const trackCharts = buildCharts(periodCalendar, closed, 'tracks', settings.deduplicate, settings.aliases, source);
  const artistCharts = buildCharts(periodCalendar, closed, 'artists', settings.deduplicate, settings.aliases, source);
  const albumCharts = buildCharts(periodCalendar, closed, 'albums', settings.deduplicate, settings.aliases, source);
  const trackChartStats = chartStatsByItem(trackCharts);
  const artistChartStats = chartStatsByItem(artistCharts);
  const albumChartStats = chartStatsByItem(albumCharts);

  const totalPlays = inRange.length;
  const totalDays = Math.max(1, Math.ceil((period.end - period.start) / 86400));

  const tracksAcc = new Map<
    string,
    { item: Item; firstTs: number; dayCounts: Map<string, number> }
  >();
  const artistsAcc = new Map<
    string,
    { item: Item; tracks: Set<string>; albums: Set<string>; days: Set<string>; longestRun: number }
  >();
  const albumsAcc = new Map<string, { item: Item; tracks: Set<string> }>();
  const artistImages = new Map<string, string>();

  const activeDays = new Set<string>();
  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0);
  let weekendPlays = 0;

  // Peak day tracker
  const dayData = new Map<
    string,
    { plays: number; artists: Map<string, number>; tracks: Map<string, { name: string; artist: string; plays: number }> }
  >();

  // Timeline buckets
  const bucketAcc = new Map<
    string,
    {
      id: string;
      label: string;
      order: number;
      plays: number;
      artists: Map<string, { name: string; plays: number }>;
      tracks: Map<string, { name: string; plays: number }>;
      albums: Map<string, { name: string; plays: number }>;
    }
  >();

  const bucketFor = (ts: number, local: ReturnType<typeof clock>) => {
    if (period.unit === 'year' || period.unit === 'quarter') {
      const id = `${local.year}-${String(local.month).padStart(2, '0')}`;
      return { id, label: MONTH_SHORT[local.month - 1], order: local.year * 100 + local.month };
    }
    if (period.unit === 'month') {
      const dayNum = Number(local.day.slice(8, 10));
      const wk = Math.min(5, Math.floor((dayNum - 1) / 7) + 1);
      return { id: `W${wk}`, label: `Sem. ${wk}`, order: wk };
    }
    // all-time: by year
    return { id: String(local.year), label: String(local.year), order: local.year };
  };

  let curArtistKey = '';
  let curArtistRun = 0;
  let discoveryPlays = 0;
  const newArtistsSet = new Set<string>();
  const newTracksSet = new Set<string>();

  for (const s of inRange) {
    const local = clock(s.timestamp);
    activeDays.add(local.day);
    hours[local.hour]++;
    weekdays[local.weekday]++;
    if (local.weekend) weekendPlays++;

    const trItem = itemOf(s, 'tracks', settings.aliases);
    const arItem = itemOf(s, 'artists', settings.aliases);
    const alItem = itemOf(s, 'albums', settings.aliases);

    if (arItem && s.image && !artistImages.has(arItem.id)) {
      artistImages.set(arItem.id, s.image);
    }

    if (trItem) {
      const existing = tracksAcc.get(trItem.id);
      if (existing) {
        existing.item.plays++;
        if (!existing.item.image && trItem.image) existing.item.image = trItem.image;
        existing.dayCounts.set(local.day, (existing.dayCounts.get(local.day) ?? 0) + 1);
      } else {
        const dc = new Map<string, number>();
        dc.set(local.day, 1);
        tracksAcc.set(trItem.id, { item: { ...trItem, plays: 1 }, firstTs: s.timestamp, dayCounts: dc });
      }
      const firstTs = firstTrackTs.get(trItem.id) ?? s.timestamp;
      if (firstTs >= period.start && firstTs < period.end) {
        discoveryPlays++;
        newTracksSet.add(trItem.id);
      }
    }

    if (arItem) {
      if (arItem.id === curArtistKey) {
        curArtistRun++;
      } else {
        curArtistKey = arItem.id;
        curArtistRun = 1;
      }
      const existing = artistsAcc.get(arItem.id);
      if (existing) {
        existing.item.plays++;
        if (trItem) existing.tracks.add(trItem.id);
        if (alItem) existing.albums.add(alItem.id);
        existing.days.add(local.day);
        if (curArtistRun > existing.longestRun) existing.longestRun = curArtistRun;
      } else {
        const tracks = new Set<string>();
        const albums = new Set<string>();
        const days = new Set<string>([local.day]);
        if (trItem) tracks.add(trItem.id);
        if (alItem) albums.add(alItem.id);
        artistsAcc.set(arItem.id, {
          item: { ...arItem, plays: 1 },
          tracks,
          albums,
          days,
          longestRun: curArtistRun,
        });
      }
      const firstTs = firstArtistTs.get(arItem.id) ?? s.timestamp;
      if (firstTs >= period.start && firstTs < period.end) {
        newArtistsSet.add(arItem.id);
      }
    }

    if (alItem) {
      const existing = albumsAcc.get(alItem.id);
      if (existing) {
        existing.item.plays++;
        if (!existing.item.image && alItem.image) existing.item.image = alItem.image;
        if (trItem) existing.tracks.add(trItem.id);
      } else {
        const tracks = new Set<string>();
        if (trItem) tracks.add(trItem.id);
        albumsAcc.set(alItem.id, { item: { ...alItem, plays: 1 }, tracks });
      }
    }

    // Peak day
    let dd = dayData.get(local.day);
    if (!dd) {
      dd = { plays: 0, artists: new Map(), tracks: new Map() };
      dayData.set(local.day, dd);
    }
    dd.plays++;
    if (arItem) dd.artists.set(arItem.name, (dd.artists.get(arItem.name) ?? 0) + 1);
    if (trItem) {
      const td = dd.tracks.get(trItem.id) ?? { name: trItem.name, artist: trItem.artist, plays: 0 };
      td.plays++;
      dd.tracks.set(trItem.id, td);
    }

    // Timeline bucket
    const bMeta = bucketFor(s.timestamp, local);
    let b = bucketAcc.get(bMeta.id);
    if (!b) {
      b = { ...bMeta, plays: 0, artists: new Map(), tracks: new Map(), albums: new Map() };
      bucketAcc.set(bMeta.id, b);
    }
    b.plays++;
    if (arItem) {
      const x = b.artists.get(arItem.id) ?? { name: arItem.name, plays: 0 };
      x.plays++;
      b.artists.set(arItem.id, x);
    }
    if (trItem) {
      const x = b.tracks.get(trItem.id) ?? { name: trItem.name, plays: 0 };
      x.plays++;
      b.tracks.set(trItem.id, x);
    }
    if (alItem) {
      const x = b.albums.get(alItem.id) ?? { name: alItem.name, plays: 0 };
      x.plays++;
      b.albums.set(alItem.id, x);
    }
  }

  // Sort rankings (keep up to Top 100 so Recap stays concise at Top 5 while letting users explore up to Top 100)
  const topTracks: RecapTrackItem[] = [...tracksAcc.values()]
    .sort((a, b) => b.item.plays - a.item.plays || a.item.name.localeCompare(b.item.name))
    .slice(0, 100)
    .map(({ item, firstTs, dayCounts }) => {
      const peakEntry = [...dayCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
      const cs = trackChartStats.get(item.id);
      return {
        ...item,
        share: totalPlays ? item.plays / totalPlays : 0,
        firstPlayTs: firstTs,
        peakDay: peakEntry ? { date: formatIsoDay(peakEntry[0]), plays: peakEntry[1] } : null,
        weeksAtOne: cs?.weeksAtOne ?? 0,
        peakRank: cs?.peak ?? null,
        weeksOnChart: cs?.weeks ?? 0,
      };
    });

  const topArtists: RecapArtistItem[] = [...artistsAcc.values()]
    .sort((a, b) => b.item.plays - a.item.plays || a.item.name.localeCompare(b.item.name))
    .slice(0, 100)
    .map(({ item, tracks, albums, days, longestRun }) => {
      const share = totalPlays ? item.plays / totalPlays : 0;
      const cs = artistChartStats.get(item.id);
      return {
        ...item,
        image: item.image || artistImages.get(item.id) || '',
        share,
        uniqueTracks: tracks.size,
        uniqueAlbums: albums.size,
        activeDays: days.size,
        longestRun,
        weeksAtOne: cs?.weeksAtOne ?? 0,
        peakRank: cs?.peak ?? null,
        weeksOnChart: cs?.weeks ?? 0,
        superfan: superfanFor(item.plays, share),
      };
    });

  const topAlbums: RecapAlbumItem[] = [...albumsAcc.values()]
    .sort((a, b) => b.item.plays - a.item.plays || a.item.name.localeCompare(b.item.name))
    .slice(0, 100)
    .map(({ item, tracks }) => {
      const cs = albumChartStats.get(item.id);
      return {
        ...item,
        share: totalPlays ? item.plays / totalPlays : 0,
        uniqueTracks: tracks.size,
        weeksAtOne: cs?.weeksAtOne ?? 0,
        peakRank: cs?.peak ?? null,
        weeksOnChart: cs?.weeks ?? 0,
      };
    });

  const mosaicAlbums = topAlbums.slice(0, 9);

  // Timeline + Era Phases
  const orderedBuckets = [...bucketAcc.values()].sort((a, b) => a.order - b.order);
  let lastLeader = '';
  const timeline: RecapTimelinePoint[] = orderedBuckets.map(b => {
    const topArtist = [...b.artists.values()].sort((x, y) => y.plays - x.plays || x.name.localeCompare(y.name))[0]?.name ?? '';
    const topTrack = [...b.tracks.values()].sort((x, y) => y.plays - x.plays || x.name.localeCompare(y.name))[0]?.name ?? '';
    const topAlbum = [...b.albums.values()].sort((x, y) => y.plays - x.plays || x.name.localeCompare(y.name))[0]?.name ?? '';
    const eraShift = Boolean(topArtist && lastLeader && topArtist !== lastLeader);
    if (topArtist) lastLeader = topArtist;
    return { id: b.id, label: b.label, plays: b.plays, topArtist, topTrack, topAlbum, eraShift };
  });

  const eras: RecapEraPhase[] = [];
  for (const pt of timeline) {
    if (!pt.topArtist) continue;
    const prev = eras.at(-1);
    if (prev && prev.artist === pt.topArtist) {
      prev.toLabel = pt.label;
      prev.plays += pt.plays;
      prev.buckets++;
    } else {
      eras.push({
        artist: pt.topArtist,
        fromLabel: pt.label,
        toLabel: pt.label,
        plays: pt.plays,
        buckets: 1,
        signatureTrack: pt.topTrack,
      });
    }
  }

  // Peak Day
  let peakDay: RecapData['peakDay'] = null;
  const bestDayEntry = [...dayData.entries()].sort((a, b) => b[1].plays - a[1].plays || a[0].localeCompare(b[0]))[0];
  if (bestDayEntry) {
    const [dayIso, d] = bestDayEntry;
    const bestArtist = [...d.artists.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '';
    const bestTrack = [...d.tracks.values()].sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))[0];
    peakDay = {
      date: formatIsoDay(dayIso),
      plays: d.plays,
      topArtist: bestArtist,
      topTrack: bestTrack?.name ?? '',
      topTrackPlays: bestTrack?.plays ?? 0,
    };
  }

  // Previous comparison (only when previous range has data)
  let previous: RecapComparison | null = null;
  if (period.previous && prevRange.length > 0) {
    const prevArtists = new Set<string>();
    const prevDays = new Set<string>();
    for (const s of prevRange) {
      const ar = itemOf(s, 'artists', settings.aliases);
      if (ar) prevArtists.add(ar.id);
      prevDays.add(clock(s.timestamp).day);
    }
    const previousPlays = prevRange.length;
    const playsDelta = totalPlays - previousPlays;
    previous = {
      previousLabel: period.previous.label,
      previousPlays,
      playsDelta,
      playsPercent: previousPlays ? (playsDelta / previousPlays) * 100 : null,
      previousArtists: prevArtists.size,
      artistsDelta: artistsAcc.size - prevArtists.size,
      previousActiveDays: prevDays.size,
      activeDaysDelta: activeDays.size - prevDays.size,
    };
  }

  // Discoveries (Top new artists + new tracks first heard in this period)
  const topDiscoveries: RecapData['topDiscoveries'] = [];
  if (period.unit !== 'all') {
    const newArtists = [...artistsAcc.values()]
      .filter(a => newArtistsSet.has(a.item.id))
      .sort((a, b) => b.item.plays - a.item.plays || a.item.name.localeCompare(b.item.name))
      .slice(0, 4);
    for (const a of newArtists) {
      const firstTs = firstArtistTs.get(a.item.id) ?? period.start;
      topDiscoveries.push({
        kind: 'artists',
        item: { ...a.item, image: a.item.image || artistImages.get(a.item.id) || '' },
        firstDate: formatIsoDay(clock(firstTs).day),
      });
    }
    const newTracks = [...tracksAcc.values()]
      .filter(t => newTracksSet.has(t.item.id))
      .sort((a, b) => b.item.plays - a.item.plays || a.item.name.localeCompare(b.item.name))
      .slice(0, 4);
    for (const t of newTracks) {
      const firstTs = firstTrackTs.get(t.item.id) ?? t.firstTs;
      topDiscoveries.push({
        kind: 'tracks',
        item: t.item,
        firstDate: formatIsoDay(clock(firstTs).day),
      });
    }
  }

  // First & last scrobble moment of the period
  const momentOf = (s?: Scrobble): RecapScrobbleMoment | null =>
    s
      ? {
          timestamp: s.timestamp,
          dateLabel: formatIsoDay(clock(s.timestamp).day),
          track: s.track,
          artist: s.artist,
          album: s.album,
          image: s.image,
        }
      : null;

  // Profile / Persona / Musical Sign integration
  const profile = totalPlays >= 30
    ? computeProfile(closed, {
        start: period.start,
        end: period.end,
        timeZone: tz,
        deduplicate: settings.deduplicate,
        source,
      })
    : null;
  const persona = profile?.code && PERSONAS[profile.code]
    ? { code: profile.code, ...PERSONAS[profile.code] }
    : null;
  const sign = profile ? musicalSign(profile) : null;

  // Listening time & Genres (transparent metadata coverage)
  const lt = trackMeta.size
    ? listeningTime(closed, trackMeta, {
        start: period.start,
        end: period.end,
        deduplicate: settings.deduplicate,
        source,
      })
    : null;

  const genreCounts = new Map<GenreGroup, number>();
  let genreCoveredPlays = 0;
  if (trackMeta.size) {
    for (const { item } of tracksAcc.values()) {
      const g = trackMeta.get(metaKey('tracks', item))?.genre;
      if (!g) continue;
      const groups = genreGroupsOf(g);
      if (!groups.length) continue;
      genreCoveredPlays += item.plays;
      for (const grp of groups) {
        genreCounts.set(grp, (genreCounts.get(grp) ?? 0) + item.plays);
      }
    }
  }
  const topGenres: RecapGenreStat[] = genreCoveredPlays
    ? [...genreCounts.entries()]
        .filter(([grp]) => Boolean(GENRE_LABELS[grp]))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([group, plays]) => ({
          group,
          label: GENRE_LABELS[group]!,
          plays,
          share: plays / genreCoveredPlays,
        }))
    : [];

  const peakHour = hours.indexOf(Math.max(...hours));
  const peakWeekday = weekdays.indexOf(Math.max(...weekdays));

  return {
    period,
    totalPlays,
    uniqueTracks: tracksAcc.size,
    uniqueArtists: artistsAcc.size,
    uniqueAlbums: albumsAcc.size,
    activeDays: activeDays.size,
    totalDays,
    avgPlaysPerActiveDay: activeDays.size ? totalPlays / activeDays.size : 0,
    longestDayStreak: computeLongestStreak(activeDays),
    coverage: { loadedWeeks, totalWeeks, missingWeeks: Math.max(0, totalWeeks - loadedWeeks) },
    hasMissingBefore,
    listeningMs: lt?.ms ?? 0,
    durationCoverage: lt?.coverage ?? 0,
    previous,
    topTracks,
    topArtists,
    topAlbums,
    mosaicAlbums,
    timeline,
    eras,
    hours,
    peakHour,
    daypart: daypartFromHours(hours),
    weekdays,
    peakWeekday,
    weekendShare: totalPlays ? weekendPlays / totalPlays : 0,
    peakDay,
    discoveryRate: period.unit === 'all' || !totalPlays ? null : discoveryPlays / totalPlays,
    newArtistsCount: newArtistsSet.size,
    newTracksCount: newTracksSet.size,
    topDiscoveries,
    firstMoment: momentOf(inRange[0]),
    lastMoment: momentOf(inRange.at(-1)),
    profile,
    persona,
    sign,
    topGenres,
    genreCoverage: totalPlays ? genreCoveredPlays / totalPlays : 0,
  };
}

const MILESTONE_NUMBERS = [1, 100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000];

/** Calcula o Hall da Fama completo (Last.fm Hall of Fame + ZeroCharts All-Time Legends). */
export function buildHallOfFame(
  cached: CachedWeek[],
  settings: Settings,
  source: SourceFilter,
  now = Date.now(),
): HallOfFameData {
  const calendar = makeWeeks(settings, now).filter(w => !w.partial);
  const closed = closedCache(calendar, cached);
  const tz = settings.timezone;
  const clock = makeLocalClock(tz);

  const trackCharts = buildCharts(calendar, closed, 'tracks', settings.deduplicate, settings.aliases, source);
  const albumCharts = buildCharts(calendar, closed, 'albums', settings.deduplicate, settings.aliases, source);
  const artistCharts = buildCharts(calendar, closed, 'artists', settings.deduplicate, settings.aliases, source);

  const trackStats = chartStatsByItem(trackCharts);
  const albumStats = chartStatsByItem(albumCharts);
  const artistStats = chartStatsByItem(artistCharts);

  const trackLib = getLibrary(closed, 'tracks', settings.deduplicate, settings.aliases, source);
  const albumLib = getLibrary(closed, 'albums', settings.deduplicate, settings.aliases, source);
  const artistLib = getLibrary(closed, 'artists', settings.deduplicate, settings.aliases, source);

  // Collect all scrobbles chronologically for milestones, streaks, peak day & artist consistency
  const allScrobbles: Scrobble[] = [];
  const activeDays = new Set<string>();
  const artistYears = new Map<string, Set<number>>();
  const artistImageMap = new Map<string, string>();
  const dayData = new Map<
    string,
    { plays: number; artists: Map<string, number>; tracks: Map<string, number> }
  >();

  for (const cw of closed) {
    const list = selectScrobblesForFilter(cw.scrobbles, settings.deduplicate, source, cw.week.start, cw.week.end);
    for (const s of list) {
      allScrobbles.push(s);
    }
  }
  allScrobbles.sort((a, b) => a.timestamp - b.timestamp);

  for (const s of allScrobbles) {
    const local = clock(s.timestamp);
    activeDays.add(local.day);
    const ar = itemOf(s, 'artists', settings.aliases);
    if (ar) {
      let ys = artistYears.get(ar.id);
      if (!ys) {
        ys = new Set();
        artistYears.set(ar.id, ys);
      }
      ys.add(local.year);
      if (s.image && !artistImageMap.has(ar.id)) artistImageMap.set(ar.id, s.image);
    }
    let dd = dayData.get(local.day);
    if (!dd) {
      dd = { plays: 0, artists: new Map(), tracks: new Map() };
      dayData.set(local.day, dd);
    }
    dd.plays++;
    if (s.artist) dd.artists.set(s.artist, (dd.artists.get(s.artist) ?? 0) + 1);
    if (s.track) dd.tracks.set(s.track, (dd.tracks.get(s.track) ?? 0) + 1);
  }

  const withArtistImages = artistLib.map(a => ({ ...a, image: a.image || artistImageMap.get(a.id) || '' }));

  const makeLegends = (items: Item[], stats: Map<string, { peak: number; weeks: number; weeksAtOne: number }>, isArtist = false): HallLegend[] =>
    items.slice(0, 50).map(item => {
      const cs = stats.get(item.id);
      return {
        item,
        peak: cs?.peak ?? null,
        weeks: cs?.weeks ?? 0,
        weeksAtOne: cs?.weeksAtOne ?? 0,
        certification: getCertification(item.plays),
        yearsPresent: isArtist ? (artistYears.get(item.id)?.size ?? 0) : 0,
      };
    });

  const makeCrowns = (items: Item[], stats: Map<string, { peak: number; weeks: number; weeksAtOne: number }>, isArtist = false): HallLegend[] => {
    const byId = new Map(items.map(i => [i.id, i]));
    return [...stats.entries()]
      .filter(([id, s]) => s.weeksAtOne > 0 && byId.has(id))
      .sort((a, b) => b[1].weeksAtOne - a[1].weeksAtOne || b[1].weeks - a[1].weeks || (byId.get(b[0])!.plays - byId.get(a[0])!.plays))
      .slice(0, 6)
      .map(([id, cs]) => {
        const item = byId.get(id)!;
        return {
          item,
          peak: cs.peak,
          weeks: cs.weeks,
          weeksAtOne: cs.weeksAtOne,
          certification: getCertification(item.plays),
          yearsPresent: isArtist ? (artistYears.get(id)?.size ?? 0) : 0,
        };
      });
  };

  // Hitmakers: artists with most distinct #1 songs
  const hitmakerMap = new Map<string, { artist: string; songs: Set<string>; songNames: string[]; weeks: number }>();
  for (const w of trackCharts) {
    if (w.status !== 'loaded') continue;
    const leader = w.entries[0];
    if (!leader) continue;
    const key = normalize(leader.artist);
    const row = hitmakerMap.get(key) ?? { artist: leader.artist, songs: new Set<string>(), songNames: [], weeks: 0 };
    if (!row.songs.has(leader.id)) {
      row.songs.add(leader.id);
      row.songNames.push(leader.name);
    }
    row.weeks++;
    hitmakerMap.set(key, row);
  }
  const artistByNorm = new Map(withArtistImages.map(a => [normalize(a.name), a]));
  const hitmakers: HallHitmaker[] = [...hitmakerMap.values()]
    .sort((a, b) => b.songs.size - a.songs.size || b.weeks - a.weeks || a.artist.localeCompare(b.artist))
    .slice(0, 6)
    .map(row => {
      const arItem = artistByNorm.get(normalize(row.artist)) ?? {
        id: JSON.stringify(['artists', normalize(row.artist)]),
        name: row.artist,
        artist: row.artist,
        album: '',
        image: '',
        plays: 0,
      };
      return {
        artist: row.artist,
        item: arItem,
        numberOneSongs: row.songs.size,
        totalWeeksAtOne: row.weeks,
        songs: row.songNames.slice(0, 4),
      };
    });

  // Yearly Champions Gallery
  const byYearCalendar = new Map<number, Week[]>();
  for (const w of calendar) {
    const arr = byYearCalendar.get(w.year) ?? [];
    arr.push(w);
    byYearCalendar.set(w.year, arr);
  }
  const byYearClosed = new Map<number, CachedWeek[]>();
  for (const cw of closed) {
    const arr = byYearClosed.get(cw.week.year) ?? [];
    arr.push(cw);
    byYearClosed.set(cw.week.year, arr);
  }

  const yearsSorted = [...byYearClosed.keys()].sort((a, b) => b - a);
  const yearlyChampions: HallYearChampion[] = yearsSorted.map(y => {
    const yrClosed = byYearClosed.get(y) ?? [];
    const yrCal = byYearCalendar.get(y) ?? [];
    const yrTracks = getLibrary(yrClosed, 'tracks', settings.deduplicate, settings.aliases, source);
    const yrArtists = getLibrary(yrClosed, 'artists', settings.deduplicate, settings.aliases, source);
    const yrAlbums = getLibrary(yrClosed, 'albums', settings.deduplicate, settings.aliases, source);
    const plays = yrTracks.reduce((n, t) => n + t.plays, 0);
    const topArtistRaw = yrArtists[0] ?? null;
    const topArtist = topArtistRaw
      ? { ...topArtistRaw, image: topArtistRaw.image || artistImageMap.get(topArtistRaw.id) || '' }
      : null;
    return {
      year: y,
      plays,
      loadedWeeks: yrClosed.length,
      totalWeeks: yrCal.length,
      uniqueArtists: yrArtists.length,
      uniqueTracks: yrTracks.length,
      topArtist,
      topTrack: yrTracks[0] ?? null,
      topAlbum: yrAlbums[0] ?? null,
    };
  }).filter(yc => yc.plays > 0);

  // Certifications Vault
  const emptyCertSummary = (): Record<Exclude<CertificationTier['tier'], 'none'>, number> => ({
    diamond: 0,
    'double-platinum': 0,
    platinum: 0,
    gold: 0,
    silver: 0,
  });
  const tracksSummary = emptyCertSummary();
  const albumsSummary = emptyCertSummary();
  const certifiedTracks: Array<{ item: Item; cert: CertificationTier }> = [];
  const certifiedAlbums: Array<{ item: Item; cert: CertificationTier }> = [];

  for (const item of trackLib) {
    const cert = getCertification(item.plays);
    if (cert.tier !== 'none') {
      tracksSummary[cert.tier]++;
      if (certifiedTracks.length < 48) certifiedTracks.push({ item, cert });
    }
  }
  for (const item of albumLib) {
    const cert = getCertification(item.plays);
    if (cert.tier !== 'none') {
      albumsSummary[cert.tier]++;
      if (certifiedAlbums.length < 48) certifiedAlbums.push({ item, cert });
    }
  }

  // Exact Scrobble Milestones (Last.fm style!)
  const milestones: HallMilestone[] = [];
  for (const target of MILESTONE_NUMBERS) {
    if (allScrobbles.length >= target) {
      const s = allScrobbles[target - 1];
      milestones.push({
        count: target,
        label: target === 1 ? '1º scrobble registrado' : `Scrobble #${target.toLocaleString('pt-BR')}`,
        timestamp: s.timestamp,
        dateLabel: formatIsoDay(clock(s.timestamp).day),
        track: s.track,
        artist: s.artist,
        album: s.album,
        image: s.image,
      });
    }
  }

  // All-time Records
  const bestDay = [...dayData.entries()].sort((a, b) => b[1].plays - a[1].plays || a[0].localeCompare(b[0]))[0];
  const peakDay = bestDay
    ? {
        date: formatIsoDay(bestDay[0]),
        plays: bestDay[1].plays,
        topArtist: [...bestDay[1].artists.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '',
        topTrack: [...bestDay[1].tracks.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '',
      }
    : null;

  const bestWeek = [...trackCharts]
    .filter(w => w.status === 'loaded' && w.plays > 0)
    .sort((a, b) => b.plays - a.plays || a.number - b.number)[0];
  const peakWeek = bestWeek
    ? {
        id: bestWeek.id,
        number: bestWeek.number,
        label: bestWeek.label,
        plays: bestWeek.plays,
        leaderName: bestWeek.entries[0]?.name ?? '',
        leaderArtist: bestWeek.entries[0]?.artist ?? '',
      }
    : null;

  const longestDayStreak = computeLongestStreak(activeDays);

  const consistentArtist = withArtistImages
    .map(item => ({ item, yearsPresent: artistYears.get(item.id)?.size ?? 0 }))
    .filter(x => x.yearsPresent > 0)
    .sort((a, b) => b.yearsPresent - a.yearsPresent || b.item.plays - a.item.plays)[0] ?? null;

  const trackRecs = computeRecords(trackCharts);
  const longestChartRun = trackRecs.longestRun[0]
    ? { item: trackRecs.longestRun[0].item, weeks: trackRecs.longestRun[0].weeks, peak: trackRecs.longestRun[0].peak }
    : null;
  const biggestJump = trackRecs.biggestJumps[0]
    ? {
        item: trackRecs.biggestJumps[0].entry,
        jump: trackRecs.biggestJumps[0].jump,
        weekLabel: trackRecs.biggestJumps[0].weekLabel,
        weekNumber: trackRecs.biggestJumps[0].weekNumber,
      }
    : null;

  let biggestComeback: { item: Item; hiatusWeeks: number } | null = null;
  for (const w of trackCharts) {
    if (w.status !== 'loaded') continue;
    for (const e of w.entries) {
      if (e.change === 'RE' && e.hiatusWeeks && e.hiatusWeeks > (biggestComeback?.hiatusWeeks ?? 0)) {
        biggestComeback = { item: e, hiatusWeeks: e.hiatusWeeks };
      }
    }
  }

  const loadedWeekIds = new Set(closed.map(w => w.week.id));
  const hasMissingGaps = calendar.some(w => !loadedWeekIds.has(w.id));

  return {
    totals: {
      plays: allScrobbles.length,
      tracks: trackLib.length,
      artists: artistLib.length,
      albums: albumLib.length,
      loadedWeeks: closed.length,
      totalWeeks: calendar.length,
      activeDays: activeDays.size,
      firstYear: yearlyChampions.at(-1)?.year ?? null,
      lastYear: yearlyChampions[0]?.year ?? null,
    },
    hasMissingGaps,
    legends: {
      tracks: makeLegends(trackLib, trackStats),
      albums: makeLegends(albumLib, albumStats),
      artists: makeLegends(withArtistImages, artistStats, true),
    },
    crowns: {
      tracks: makeCrowns(trackLib, trackStats),
      albums: makeCrowns(albumLib, albumStats),
      artists: makeCrowns(withArtistImages, artistStats, true),
    },
    hitmakers,
    yearlyChampions,
    certifications: {
      tracksSummary,
      albumsSummary,
      tracks: certifiedTracks,
      albums: certifiedAlbums,
    },
    milestones,
    records: {
      peakDay,
      peakWeek,
      longestDayStreak,
      mostConsistentArtist: consistentArtist,
      longestChartRun,
      biggestJump,
      biggestComeback,
    },
  };
}
