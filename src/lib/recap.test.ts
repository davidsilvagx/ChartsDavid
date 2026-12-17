import { describe, expect, it } from 'vitest';
import { makeWeeks } from './calendar';
import { metaKey, type EffectiveMeta } from './metadata';
import { buildHallOfFame, buildRecap, listRecapPeriods } from './recap';
import { defaults, type CachedWeek, type Scrobble, type Settings } from './types';

const settings: Settings = {
  ...defaults,
  user: 'tester',
  startDate: '2025-12-05', // Friday
  timezone: 'UTC',
};

// Fixed "now" in April 2026 so Dec 2025..Mar 2026 weeks are closed
const NOW = Date.parse('2026-04-10T12:00:00Z');

function makeScrobble(iso: string, artist: string, track: string, album: string, source?: Scrobble['source']): Scrobble {
  return {
    timestamp: Math.floor(Date.parse(iso) / 1000),
    artist,
    track,
    album,
    image: '',
    source,
  };
}

function buildFixtureCached(): CachedWeek[] {
  const weeks = makeWeeks(settings, NOW).filter(w => !w.partial);
  const scrobbles: Scrobble[] = [];

  // December 2025 (previous year): Artist A dominates
  for (let d = 6; d <= 12; d++) {
    for (let k = 0; k < 4; k++) {
      scrobbles.push(
        makeScrobble(
          `2025-12-${String(d).padStart(2, '0')}T${String(18 + (k % 3)).padStart(2, '0')}:${String(k * 10).padStart(2, '0')}:00Z`,
          'Artist A',
          'Old Hit',
          'Album 2025',
        ),
      );
    }
  }

  // January 2026: Artist A continues + Track 1 surges
  for (let d = 2; d <= 8; d++) {
    for (let k = 0; k < 6; k++) {
      scrobbles.push(
        makeScrobble(
          `2026-01-${String(d).padStart(2, '0')}T21:${String(k * 5).padStart(2, '0')}:00Z`,
          'Artist A',
          k < 4 ? 'Winter Anthem' : 'Old Hit',
          'Album Winter',
        ),
      );
    }
  }

  // February 2026: Era shift -> Artist B (discovery!) takes over with 12 plays on peak day Feb 14
  for (let k = 0; k < 12; k++) {
    scrobbles.push(
      makeScrobble(
        `2026-02-14T22:${String(k * 4).padStart(2, '0')}:00Z`,
        'Artist B',
        'Feb Obsession',
        'Heart Album',
      ),
    );
  }
  for (let d = 15; d <= 20; d++) {
    for (let k = 0; k < 5; k++) {
      scrobbles.push(
        makeScrobble(
          `2026-02-${String(d).padStart(2, '0')}T20:${String(k * 6).padStart(2, '0')}:00Z`,
          'Artist B',
          k % 2 === 0 ? 'Feb Obsession' : 'B-Side Track',
          'Heart Album',
        ),
      );
    }
  }

  // Extra Spotify-only plays in March 2026
  for (let k = 0; k < 6; k++) {
    scrobbles.push(
      makeScrobble(
        `2026-03-10T15:${String(k * 5).padStart(2, '0')}:00Z`,
        'Artist C',
        'Spotify Gem',
        'Spring EP',
        'spotify',
      ),
    );
  }

  return weeks.map(week => ({
    key: `test:${week.id}`,
    week,
    scrobbles: scrobbles.filter(s => s.timestamp >= week.start && s.timestamp < week.end),
    fetchedAt: NOW,
    cutoff: week.end,
    duplicates: 0,
    lastfmSynced: true,
  }));
}

describe('recap and hall of fame engine', () => {
  it('lists annual, quarterly, monthly, and all-time periods from cached weeks', () => {
    const cached = buildFixtureCached();
    const periods = listRecapPeriods(cached, settings, NOW);

    expect(periods.year.map(p => p.id)).toEqual(['2026', '2025']);
    expect(periods.quarter.some(p => p.id === '2026-Q1')).toBe(true);
    expect(periods.month.some(p => p.id === '2026-02')).toBe(true);
    expect(periods.all).toHaveLength(1);
    expect(periods.year[0].previous?.id).toBe('2025');
  });

  it('computes complete 2026 Recap with eras, streaks, peak day, comparison, discoveries, and genres', () => {
    const cached = buildFixtureCached();
    const periods = listRecapPeriods(cached, settings, NOW);
    const p2026 = periods.year.find(p => p.id === '2026')!;

    const meta: Array<[string, EffectiveMeta]> = [
      [
        metaKey('tracks', { artist: 'Artist B', name: 'Feb Obsession', album: 'Heart Album' }),
        {
          key: 'k1',
          kind: 'tracks',
          artist: 'Artist B',
          name: 'Feb Obsession',
          album: 'Heart Album',
          status: 'matched',
          source: 'itunes',
          fetchedAt: NOW,
          match: 'exact',
          versions: [],
          genre: 'Pop',
          durationMs: 210_000,
          reviewed: false,
        },
      ],
      [
        metaKey('tracks', { artist: 'Artist A', name: 'Winter Anthem', album: 'Album Winter' }),
        {
          key: 'k2',
          kind: 'tracks',
          artist: 'Artist A',
          name: 'Winter Anthem',
          album: 'Album Winter',
          status: 'matched',
          source: 'itunes',
          fetchedAt: NOW,
          match: 'exact',
          versions: [],
          genre: 'R&B/Soul',
          durationMs: 200_000,
          reviewed: false,
        },
      ],
    ];

    const recap = buildRecap(cached, settings, 'all', p2026, meta, NOW);

    expect(recap.totalPlays).toBe(42 + 12 + 30 + 6); // 90 plays in 2026
    expect(recap.uniqueArtists).toBe(3);
    expect(recap.topArtists[0].name).toBe('Artist A');
    expect(recap.topArtists[0].plays).toBe(42);
    expect(recap.topArtists[1].name).toBe('Artist B');
    expect(recap.topArtists[1].plays).toBe(42);
    expect(recap.topArtists[0].superfan.level).toBe('lendario'); // >= 22% share

    // Peak day is Feb 14 with 12 plays of Feb Obsession
    expect(recap.peakDay).toMatchObject({
      date: '14/02/26',
      plays: 12,
      topArtist: 'Artist B',
      topTrack: 'Feb Obsession',
      topTrackPlays: 12,
    });

    // Consecutive streak: 7 days (Jan 2..8 AND Feb 14..20)
    expect(recap.longestDayStreak?.days).toBe(7);

    // Era shifts across Jan (Artist A) -> Feb (Artist B) -> Mar (Artist C)
    expect(recap.timeline.map(t => t.topArtist)).toEqual(['Artist A', 'Artist B', 'Artist C']);
    expect(recap.timeline[1].eraShift).toBe(true);
    expect(recap.eras).toHaveLength(3);

    // Previous year comparison (90 in 2026 vs 28 in 2025)
    expect(recap.previous).not.toBeNull();
    expect(recap.previous?.previousPlays).toBe(28);
    expect(recap.previous?.playsDelta).toBe(62);

    // Discoveries: Artist B & Artist C first appeared in 2026; Artist A was already in 2025
    expect(recap.newArtistsCount).toBe(2);
    expect(recap.discoveryRate).not.toBeNull();
    expect(recap.discoveryRate!).toBeGreaterThan(0.5);

    // Genres & Duration coverage from metadata
    expect(recap.topGenres.length).toBeGreaterThanOrEqual(2);
    expect(recap.listeningMs).toBeGreaterThan(0);
    expect(recap.durationCoverage).toBeGreaterThan(0.5);

    // First & last moments
    expect(recap.firstMoment?.artist).toBe('Artist A');
    expect(recap.lastMoment?.artist).toBe('Artist C');
  });

  it('respects sourceFilter and sets discoveryRate to null for all-time recap', () => {
    const cached = buildFixtureCached();
    const periods = listRecapPeriods(cached, settings, NOW);

    const spotifyOnly = buildRecap(cached, settings, 'spotify', periods.all[0], [], NOW);
    expect(spotifyOnly.totalPlays).toBe(6);
    expect(spotifyOnly.topArtists[0].name).toBe('Artist C');
    expect(spotifyOnly.discoveryRate).toBeNull();
  });

  it('builds complete Hall of Fame with legends, crowns, yearly champions, certifications, and milestones', () => {
    const cached = buildFixtureCached();
    const hall = buildHallOfFame(cached, settings, 'all', NOW);

    expect(hall.totals.plays).toBe(118); // 28 in 2025 + 90 in 2026
    expect(hall.totals.firstYear).toBe(2025);
    expect(hall.totals.lastYear).toBe(2026);

    // Legends all-time: Artist A (70 plays) > Artist B (42 plays) > Artist C (6 plays)
    expect(hall.legends.artists[0].item.name).toBe('Artist A');
    expect(hall.legends.artists[0].item.plays).toBe(70);
    expect(hall.legends.artists[0].yearsPresent).toBe(2);

    // Crowns & Hitmakers
    expect(hall.crowns.tracks.length).toBeGreaterThan(0);
    expect(hall.hitmakers.some(h => h.artist === 'Artist A' && h.numberOneSongs >= 2)).toBe(true);

    // Yearly Champions sorted newest-first
    expect(hall.yearlyChampions.map(y => y.year)).toEqual([2026, 2025]);
    expect(hall.yearlyChampions[1].topArtist?.name).toBe('Artist A');

    // Certifications vault (Old Hit has 28+14 = 42 plays -> Gold; Winter Anthem 28 -> Gold; Feb Obsession 30 -> Gold)
    expect(hall.certifications.tracksSummary.gold).toBeGreaterThanOrEqual(3);

    // Milestones: 1st and 100th scrobble exist (total 118)
    expect(hall.milestones.map(m => m.count)).toEqual([1, 100]);
    expect(hall.milestones[0].track).toBe('Old Hit');

    // All-time records
    expect(hall.records.peakDay?.plays).toBe(12);
    expect(hall.records.mostConsistentArtist?.item.name).toBe('Artist A');
    expect(hall.records.longestDayStreak?.days).toBe(7);
  });

  it('returns up to 100 items in Recap rankings and up to 50 legends in Hall of Fame', () => {
    const weeks = makeWeeks(settings, NOW).filter(w => !w.partial);
    const week = weeks.find(w => w.id.startsWith('2026-01'))!;
    const scrobbles: Scrobble[] = [];
    for (let i = 1; i <= 115; i++) {
      const plays = i <= 5 ? 20 - i : 2;
      for (let p = 0; p < plays; p++) {
        scrobbles.push({
          timestamp: week.start + i * 30 + p,
          artist: `Artist ${String(i).padStart(3, '0')}`,
          track: `Track ${String(i).padStart(3, '0')}`,
          album: `Album ${String(i).padStart(3, '0')}`,
          image: '',
        });
      }
    }
    const cached: CachedWeek[] = [
      { key: `t:${week.id}`, week, scrobbles, fetchedAt: NOW, cutoff: week.end, duplicates: 0, lastfmSynced: true },
    ];
    const periods = listRecapPeriods(cached, settings, NOW);
    const recap = buildRecap(cached, settings, 'all', periods.year[0], [], NOW);
    expect(recap.topTracks).toHaveLength(100);
    expect(recap.topArtists).toHaveLength(100);
    expect(recap.topAlbums).toHaveLength(100);

    const hall = buildHallOfFame(cached, settings, 'all', NOW);
    expect(hall.legends.tracks).toHaveLength(50);
    expect(hall.legends.artists).toHaveLength(50);
  });

  it('handles empty cache cleanly without errors', () => {
    const periods = listRecapPeriods([], settings, NOW);
    expect(periods.year).toEqual([]);
    const hall = buildHallOfFame([], settings, 'all', NOW);
    expect(hall.totals.plays).toBe(0);
    expect(hall.milestones).toEqual([]);
    expect(hall.yearlyChampions).toEqual([]);
  });
});
