import { useMemo, useState } from 'react';
import {
  Crown,
  Disc3,
  Flame,
  Music2,
  Pause,
  Search,
  Sparkles,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { RecapAlbumItem, RecapArtistItem, RecapData, RecapTrackItem } from '../lib/recap';
import type { Item, Kind } from '../lib/types';
import { ScrollStrip } from './ScrollStrip';
import { Cover, Modal, MusicLoader, number, previewKnownMissing } from './UI';

type RankRange = 'all' | '1-10' | '11-25' | '26-50' | '51-100';

const RANGES: Array<{ id: RankRange; label: string; min: number; max: number }> = [
  { id: 'all', label: 'Todos', min: 1, max: 100 },
  { id: '1-10', label: 'Top 1–10', min: 1, max: 10 },
  { id: '11-25', label: '11–25', min: 11, max: 25 },
  { id: '26-50', label: '26–50', min: 26, max: 50 },
  { id: '51-100', label: '51–100', min: 51, max: 100 },
];

export function RecapExplorerModal({
  recap,
  initialKind,
  playingId,
  loadingAudioId,
  onPreview,
  onDetail,
  onClose,
}: {
  recap: RecapData;
  initialKind: Kind;
  playingId?: string;
  loadingAudioId?: string;
  onPreview: (item: Item) => void;
  onDetail: (item: Item) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<Kind>(initialKind);
  const [range, setRange] = useState<RankRange>('all');
  const [query, setQuery] = useState('');

  const items: Array<RecapTrackItem | RecapArtistItem | RecapAlbumItem> =
    kind === 'tracks' ? recap.topTracks : kind === 'artists' ? recap.topArtists : recap.topAlbums;

  const maxPlays = Math.max(1, items[0]?.plays ?? 1);
  const listedPlays = useMemo(() => items.reduce((sum, x) => sum + x.plays, 0), [items]);
  const sharePct = recap.totalPlays > 0 ? Math.min(100, Math.round((listedPlays / recap.totalPlays) * 100)) : 0;

  const visibleRanges = useMemo(
    () => RANGES.filter(r => r.id === 'all' || items.length >= r.min),
    [items.length],
  );

  const activeRange = visibleRanges.find(r => r.id === range) ?? visibleRanges[0];
  const normalizedQuery = query.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const filtered = useMemo(() => {
    return items
      .map((item, idx) => ({ item, rank: idx + 1 }))
      .filter(({ item, rank }) => {
        if (normalizedQuery) {
          const hay = `${item.name} ${item.artist} ${item.album}`
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
          return hay.includes(normalizedQuery);
        }
        return rank >= activeRange.min && rank <= activeRange.max;
      });
  }, [items, activeRange.min, activeRange.max, normalizedQuery]);

  const kindMeta: Record<Kind, { title: string; singular: string; plural: string; rankedPlural: string; rankedSingular: string }> = {
    tracks: { title: 'Músicas', singular: 'faixa', plural: 'faixas', rankedSingular: 'ranqueada', rankedPlural: 'ranqueadas' },
    artists: { title: 'Artistas', singular: 'artista', plural: 'artistas', rankedSingular: 'ranqueado', rankedPlural: 'ranqueados' },
    albums: { title: 'Álbuns', singular: 'álbum', plural: 'álbuns', rankedSingular: 'ranqueado', rankedPlural: 'ranqueados' },
  };

  return (
    <Modal
      title={`Explorador Top ${items.length} · ${recap.period.label}`}
      subtitle={`Mergulhe fundo no seu ranking completo de ${kindMeta[kind].title.toLowerCase()} sem perder o visual limpo do Recap.`}
      onClose={onClose}
      wide
      className="recap-explorer-dialog"
    >
      <div className="recap-explorer">
        <div className="recap-explorer-summary">
          <div className="recap-explorer-summary-copy">
            <span className="eyebrow">
              <Sparkles size={13} /> RAIO-X DO TOP {items.length}
            </span>
            <strong>
              {sharePct}% das suas reproduções estão neste Top {items.length}
            </strong>
            <small>
              {number(listedPlays)} de {number(recap.totalPlays)} plays totais ·{' '}
              {items.length}{' '}
              {items.length === 1
                ? `${kindMeta[kind].singular} ${kindMeta[kind].rankedSingular}`
                : `${kindMeta[kind].plural} ${kindMeta[kind].rankedPlural}`}
            </small>
          </div>
          <div className="recap-explorer-meter" aria-hidden="true">
            <div className="recap-explorer-meter-fill" style={{ width: `${Math.max(6, sharePct)}%` }} />
          </div>
        </div>

        <div className="recap-explorer-toolbar">
          <div className="segmented compact-seg" role="tablist" aria-label="Categoria do Top 100">
            {(
              [
                ['tracks', 'Músicas', Music2, recap.topTracks.length],
                ['artists', 'Artistas', Users, recap.topArtists.length],
                ['albums', 'Álbuns', Disc3, recap.topAlbums.length],
              ] as const
            ).map(([k, label, Icon, count]) => (
              <button
                type="button"
                role="tab"
                key={k}
                aria-selected={kind === k}
                className={kind === k ? 'selected' : ''}
                onClick={() => {
                  setKind(k);
                  setRange('all');
                }}
              >
                <Icon size={14} />
                <span>{label}</span>
                <em className="recap-tab-count">{count}</em>
              </button>
            ))}
          </div>

          <div className="search-field recap-explorer-search">
            <Search size={16} />
            <input
              aria-label={`Buscar em ${kindMeta[kind].title} do Recap`}
              placeholder={`Buscar ${kindMeta[kind].singular} ou artista no Top ${items.length}…`}
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="icon-button" aria-label="Limpar busca" onClick={() => setQuery('')}>
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {!normalizedQuery && visibleRanges.length > 2 && (
          <ScrollStrip
            className="recap-range-strip"
            trackClassName="recap-range-pills"
            role="group"
            ariaLabel="Pular para faixa do ranking"
          >
            {visibleRanges.map(r => (
              <button
                type="button"
                key={r.id}
                className={`year-pill ${activeRange.id === r.id ? 'active' : ''}`}
                onClick={() => setRange(r.id)}
              >
                {r.label}
              </button>
            ))}
          </ScrollStrip>
        )}

        {filtered.length ? (
          <ol className="recap-explorer-list">
            {filtered.map(({ item, rank }) => {
              const pctOfTop = Math.max(4, Math.round((item.plays / maxPlays) * 100));
              const shareText = (item.share * 100).toLocaleString('pt-BR', {
                maximumFractionDigits: item.share >= 0.1 ? 0 : 1,
              });
              const isTrack = kind === 'tracks';
              const isArtist = kind === 'artists';
              const track = isTrack ? (item as RecapTrackItem) : null;
              const artist = isArtist ? (item as RecapArtistItem) : null;
              const album = !isTrack && !isArtist ? (item as RecapAlbumItem) : null;
              const isPlaying = isTrack && playingId === item.id;
              const isLoadingAudio = isTrack && loadingAudioId === item.id;
              const medalClass = rank === 1 ? 'medal-1' : rank === 2 ? 'medal-2' : rank === 3 ? 'medal-3' : '';

              return (
                <li key={item.id} className={`recap-explorer-row ${medalClass}`}>
                  <span className="recap-exp-rank">{String(rank).padStart(2, '0')}</span>
                  <button
                    type="button"
                    className="recap-exp-main"
                    onClick={() => {
                      onClose();
                      onDetail(item);
                    }}
                  >
                    <Cover item={item} round={isArtist} />
                    <div className="recap-exp-copy">
                      <strong className="recap-exp-title">{item.name}</strong>
                      <small className="recap-exp-sub">
                        {track && (
                          <>
                            {track.artist}
                            {track.weeksAtOne > 0 ? ` · ${track.weeksAtOne}× #1` : ''}
                            {track.peakRank ? ` · Pico #${track.peakRank}` : ''}
                            {track.weeksOnChart > 0 ? ` · ${track.weeksOnChart} sem.` : ''}
                          </>
                        )}
                        {artist && (
                          <>
                            {artist.uniqueTracks} {artist.uniqueTracks === 1 ? 'faixa' : 'faixas'} · {artist.superfan.label}
                            {artist.weeksAtOne > 0 ? ` · ${artist.weeksAtOne}× #1` : ''}
                          </>
                        )}
                        {album && (
                          <>
                            {album.artist} · {album.uniqueTracks} {album.uniqueTracks === 1 ? 'faixa' : 'faixas'}
                            {album.peakRank ? ` · Pico #${album.peakRank}` : ''}
                          </>
                        )}
                      </small>
                      <div className="recap-exp-bar" aria-hidden="true">
                        <i style={{ width: `${pctOfTop}%` }} />
                      </div>
                    </div>
                  </button>
                  <div className="recap-exp-right">
                    <strong>{number(item.plays)}</strong>
                    <small>{shareText}%</small>
                    {rank === 1 && (
                      <span className="recap-exp-crown" aria-label="Líder do período">
                        <Crown size={11} />
                      </span>
                    )}
                    {track && track.weeksAtOne > 0 && rank > 1 && (
                      <span className="recap-exp-flame" title={`${track.weeksAtOne} semanas em #1`}>
                        <Flame size={11} />
                      </span>
                    )}
                  </div>
                  {isTrack && !previewKnownMissing(item) && (
                    <button
                      type="button"
                      className={`icon-button mini-action ${isPlaying ? 'playing' : ''}`}
                      aria-label={`Ouvir prévia de ${item.name}`}
                      onClick={() => onPreview(item)}
                    >
                      {isLoadingAudio ? (
                        <MusicLoader size="sm" />
                      ) : isPlaying ? (
                        <Pause size={14} fill="currentColor" />
                      ) : (
                        <Volume2 size={14} />
                      )}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="resource-empty">
            <Search size={28} />
            <p>Nenhum resultado para “{query}” neste Top {items.length}.</p>
            <button type="button" className="button small" onClick={() => setQuery('')}>
              Limpar filtro
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
