import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock3,
  Crown,
  Disc3,
  Download,
  Flame,
  ListOrdered,
  Music2,
  Pause,
  Play,
  Sparkles,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import { download, shareCardPDF } from '../lib/export';
import { formatDuration, loadMetadata, type EffectiveMeta } from '../lib/metadata';
import {
  listRecapPeriods,
  WEEKDAY_FULL,
  WEEKDAY_SHORT,
  type HallOfFameData,
  type RecapData,
  type RecapUnit,
} from '../lib/recap';
import { renderRecapPoster } from '../lib/recapShare';
import type { CachedWeek, Item, Kind, Settings, SourceFilter } from '../lib/types';
import { PersonaCrest } from './Emblems';
import { HallOfFame } from './HallOfFame';
import { RecapExplorerModal } from './RecapExplorer';
import { RecapStories } from './RecapStories';
import { ScrollStrip } from './ScrollStrip';
import { Cover, Empty, MusicLoader, number, previewKnownMissing, useArtworkUrl } from './UI';

export type RecapViewMode = 'recap' | 'hall';

export function RecapHub({
  cached,
  settings,
  source,
  owner,
  dark,
  reduced,
  initialMode = 'recap',
  autoOpenStories = false,
  onConsumeAutoStories,
  playingId,
  loadingAudioId,
  onPreview,
  onDetail,
  onOpenCatalog,
  onSync,
}: {
  cached: CachedWeek[];
  settings: Settings;
  source: SourceFilter;
  owner: string;
  dark: boolean;
  reduced: boolean;
  initialMode?: RecapViewMode;
  autoOpenStories?: boolean;
  onConsumeAutoStories?: () => void;
  playingId?: string;
  loadingAudioId?: string;
  onPreview: (item: Item) => void;
  onDetail: (item: Item) => void;
  onOpenCatalog: () => void;
  onSync: () => void;
}) {
  const [mode, setMode] = useState<RecapViewMode>(initialMode);
  const periodsByUnit = useMemo(() => listRecapPeriods(cached, settings), [cached, settings.startDate, settings.timezone]);
  const [unit, setUnit] = useState<RecapUnit>('year');
  const [periodId, setPeriodId] = useState('');
  const [storiesOpen, setStoriesOpen] = useState(false);
  const [explorerKind, setExplorerKind] = useState<Kind | null>(null);
  const [expandedCards, setExpandedCards] = useState<Record<Kind, boolean>>({
    tracks: false,
    artists: false,
    albums: false,
  });

  const [recap, setRecap] = useState<RecapData | null>(null);
  const [recapLoading, setRecapLoading] = useState(false);
  const [recapError, setRecapError] = useState('');

  const [hall, setHall] = useState<HallOfFameData | null>(null);
  const [hallLoading, setHallLoading] = useState(false);
  const [hallError, setHallError] = useState('');

  const [trackMetaEntries, setTrackMetaEntries] = useState<Array<[string, EffectiveMeta]>>([]);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    void loadMetadata('tracks')
      .then(map => setTrackMetaEntries([...map.entries()]))
      .catch(() => setTrackMetaEntries([]));
  }, []);

  const options = periodsByUnit[unit];
  const currentPeriod = options.find(o => o.id === periodId) ?? options[0] ?? null;

  useEffect(() => {
    setExpandedCards({ tracks: false, artists: false, albums: false });
    setExplorerKind(null);
  }, [currentPeriod?.id, currentPeriod?.unit, source]);

  const toggleExpand = (k: Kind) =>
    setExpandedCards(prev => ({ ...prev, [k]: !prev[k] }));

  // Compute Recap in Web Worker whenever period or data changes
  useEffect(() => {
    if (mode !== 'recap') return;
    if (!currentPeriod) {
      setRecap(null);
      setRecapLoading(false);
      return;
    }
    let active = true;
    setRecapLoading(true);
    setRecapError('');
    const worker = new Worker(new URL('../workers/recap.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (!active) return;
      setRecapLoading(false);
      if (data.error) setRecapError(data.error);
      else setRecap(data.result);
      worker.terminate();
    };
    worker.onerror = () => {
      if (active) {
        setRecapLoading(false);
        setRecapError('Não foi possível calcular o Recap deste período.');
      }
      worker.terminate();
    };
    worker.postMessage({ mode: 'recap', cached, settings, source, period: currentPeriod, trackMetaEntries });
    return () => {
      active = false;
      worker.terminate();
    };
  }, [mode, currentPeriod?.id, currentPeriod?.unit, cached, settings, source, trackMetaEntries]);

  // Compute Hall of Fame in Web Worker when Hall tab opens
  useEffect(() => {
    if (mode !== 'hall') return;
    let active = true;
    setHallLoading(true);
    setHallError('');
    const worker = new Worker(new URL('../workers/recap.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (!active) return;
      setHallLoading(false);
      if (data.error) setHallError(data.error);
      else setHall(data.result);
      worker.terminate();
    };
    worker.onerror = () => {
      if (active) {
        setHallLoading(false);
        setHallError('Não foi possível montar o Hall da Fama agora.');
      }
      worker.terminate();
    };
    worker.postMessage({ mode: 'hall', cached, settings, source });
    return () => {
      active = false;
      worker.terminate();
    };
  }, [mode, cached, settings, source]);

  // Auto-open Stories when user clicks "Recap Interativo (Stories)" shortcut directly
  useEffect(() => {
    if (autoOpenStories && mode === 'recap' && recap && recap.totalPlays > 0 && !recapLoading) {
      setStoriesOpen(true);
      onConsumeAutoStories?.();
    }
  }, [autoOpenStories, mode, recap, recapLoading, onConsumeAutoStories]);

  const heroArt = useArtworkUrl(recap?.topTracks[0] ?? recap?.topArtists[0] ?? null);

  const exportPoster = async (asPdf: boolean) => {
    if (!recap || exporting) return;
    setExporting(true);
    setExportError('');
    try {
      const png = await renderRecapPoster({ recap, owner, theme: dark ? 'neon' : 'crystal' });
      download(asPdf ? await shareCardPDF(png) : png, `lastchart-recap-${recap.period.id}.${asPdf ? 'pdf' : 'png'}`);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Não foi possível exportar o pôster.');
    } finally {
      setExporting(false);
    }
  };

  const openYearRecap = (yr: number) => {
    setUnit('year');
    setPeriodId(String(yr));
    setMode('recap');
  };

  const maxHour = Math.max(1, ...(recap?.hours ?? [1]));
  const maxWeekday = Math.max(1, ...(recap?.weekdays ?? [1]));
  const maxTimeline = Math.max(1, ...(recap?.timeline.map(t => t.plays) ?? [1]));

  return (
    <section className="recap-hub" aria-label="Recap e Hall da Fama">
      <div className="recap-mode-bar">
        <div className="segmented" role="tablist" aria-label="Alternar entre Recap e Hall da Fama">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'recap'}
            className={mode === 'recap' ? 'selected' : ''}
            onClick={() => setMode('recap')}
          >
            <Sparkles size={16} />
            <span>Recap do Período</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'hall'}
            className={mode === 'hall' ? 'selected' : ''}
            onClick={() => setMode('hall')}
          >
            <Crown size={16} />
            <span>Hall da Fama</span>
          </button>
        </div>

        {mode === 'recap' && (
          <div className="recap-period-controls">
            <div className="segmented compact-seg" role="group" aria-label="Tipo de período do Recap">
              {(
                [
                  ['year', 'Ano'],
                  ['quarter', 'Trimestre'],
                  ['month', 'Mês'],
                  ['all', 'Tudo'],
                ] as const
              ).map(([u, lbl]) => (
                <button
                  type="button"
                  key={u}
                  className={unit === u ? 'selected' : ''}
                  aria-pressed={unit === u}
                  onClick={() => {
                    setUnit(u);
                    setPeriodId('');
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {unit !== 'all' && options.length > 0 && (
              <select
                aria-label="Selecionar período do Recap"
                value={currentPeriod?.id ?? ''}
                onChange={e => setPeriodId(e.target.value)}
              >
                {options.map(o => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {mode === 'hall' ? (
        hallLoading ? (
          <div className="spotlight-loading" role="status">
            <MusicLoader size="md" />
            <span>Construindo seu Hall da Fama com dados reais…</span>
          </div>
        ) : hallError ? (
          <p className="alert error" role="alert">{hallError}</p>
        ) : hall ? (
          <HallOfFame
            hall={hall}
            owner={owner}
            dark={dark}
            onDetail={onDetail}
            onOpenYearRecap={openYearRecap}
          />
        ) : null
      ) : !currentPeriod ? (
        <Empty
          title="Seu Recap começa na primeira sincronização"
          description="Sincronize semanas encerradas do seu perfil Last.fm ou importe Spotify / YouTube Music para desbloquear Stories, Eras e o Hall da Fama."
          action={
            <button type="button" className="button primary" onClick={onSync}>
              <Sparkles size={16} />
              <span>Sincronizar histórico</span>
            </button>
          }
        />
      ) : recapLoading ? (
        <div className="spotlight-loading" role="status">
          <MusicLoader size="md" />
          <span>Preparando seu {currentPeriod.label}…</span>
        </div>
      ) : recapError ? (
        <p className="alert error" role="alert">{recapError}</p>
      ) : !recap || recap.totalPlays === 0 ? (
        <Empty
          title={`Nenhuma reprodução em ${currentPeriod.label}`}
          description="Não encontramos plays registrados para a fonte selecionada neste período. Tente outro período ou sincronize mais semanas."
        />
      ) : (
        <div className="recap-report">
          <section className={`recap-hero ${heroArt ? 'has-art' : ''}`}>
            {heroArt && (
              <div className="recap-hero-bg" aria-hidden="true">
                <img src={heroArt} alt="" loading="lazy" />
              </div>
            )}
            <div className="recap-hero-inner">
              <div className="recap-hero-copy">
                <span className="eyebrow">
                  <Sparkles size={13} /> RETROSPECTIVA INTERATIVA · {recap.coverage.loadedWeeks}/{recap.coverage.totalWeeks} SEMANAS
                </span>
                <h2>{recap.period.label}</h2>
                <p>
                  @{owner} · {number(recap.totalPlays)} reproduções em {number(recap.activeDays)} dias ativos
                  {recap.longestDayStreak ? ` · sequência máxima de ${recap.longestDayStreak.days} dias seguidos` : ''}
                  {recap.durationCoverage >= 0.35 && recap.listeningMs > 0
                    ? ` · ${formatDuration(recap.listeningMs)} estimados (${Math.round(recap.durationCoverage * 100)}% com duração)`
                    : ''}
                  .
                </p>
                {recap.previous && recap.previous.playsPercent !== null && (
                  <div className={`recap-compare-pill ${recap.previous.playsDelta >= 0 ? 'up' : 'down'}`}>
                    {recap.previous.playsDelta >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                    <span>
                      {recap.previous.playsDelta >= 0 ? '+' : ''}
                      {recap.previous.playsPercent.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% plays vs{' '}
                      {recap.previous.previousLabel} ({recap.previous.artistsDelta >= 0 ? '+' : ''}
                      {number(recap.previous.artistsDelta)} artistas)
                    </span>
                  </div>
                )}
              </div>

              <div className="recap-hero-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setStoriesOpen(true)}
                >
                  <Play size={16} fill="currentColor" />
                  <span>Assistir Stories</span>
                </button>
                {recap.topTracks.length > 5 && (
                  <button
                    type="button"
                    className="button glass-btn"
                    onClick={() => setExplorerKind('tracks')}
                  >
                    <ListOrdered size={16} />
                    <span>Top {recap.topTracks.length}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="button glass-btn"
                  disabled={exporting}
                  onClick={() => void exportPoster(false)}
                >
                  {exporting ? <MusicLoader size="sm" /> : <Download size={16} />}
                  <span>{exporting ? 'Gerando…' : 'Pôster PNG'}</span>
                </button>
                <button
                  type="button"
                  className="button glass-btn"
                  disabled={exporting}
                  onClick={() => void exportPoster(true)}
                >
                  <Download size={15} />
                  <span>PDF</span>
                </button>
              </div>
            </div>

            <div className="recap-kpi-grid">
              <div>
                <span>Reproduções</span>
                <strong>{number(recap.totalPlays)}</strong>
                <small>{recap.avgPlaysPerActiveDay.toFixed(1)} plays/dia ativo</small>
              </div>
              <div>
                <span>Artistas ouvidos</span>
                <strong>{number(recap.uniqueArtists)}</strong>
                <small>{recap.discoveryRate !== null ? `${number(recap.newArtistsCount)} descobertas` : 'no arquivo'}</small>
              </div>
              <div>
                <span>Músicas distintas</span>
                <strong>{number(recap.uniqueTracks)}</strong>
                <small>{number(recap.uniqueAlbums)} álbuns explorados</small>
              </div>
              <div>
                <span>Maior sequência</span>
                <strong>{recap.longestDayStreak ? `${recap.longestDayStreak.days} dias` : '—'}</strong>
                <small>
                  {recap.activeDays} de {recap.totalDays} dias ({Math.round((recap.activeDays / Math.max(1, recap.totalDays)) * 100)}%)
                </small>
              </div>
            </div>
          </section>

          {exportError && <p className="alert error" role="alert">{exportError}</p>}

          <div className="recap-columns">
            <section className="panel recap-card">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">
                    {expandedCards.tracks ? `TOP ${Math.min(10, recap.topTracks.length)} MÚSICAS` : 'TOP 5 MÚSICAS'}
                  </span>
                  <h3>Seus maiores hinos</h3>
                </div>
                <Music2 size={18} />
              </div>
              <ol className="recap-rank-list">
                {recap.topTracks.slice(0, expandedCards.tracks ? 10 : 5).map((t, i) => {
                  const isPlaying = playingId === t.id;
                  const isLoadingAudio = loadingAudioId === t.id;
                  return (
                    <li key={t.id} className={i === 0 ? 'is-first' : ''}>
                      <span className="recap-pos">{String(i + 1).padStart(2, '0')}</span>
                      <button type="button" className="recap-row-main" onClick={() => onDetail(t)}>
                        <Cover item={t} />
                        <span className="truncate">
                          <strong>{t.name}</strong>
                          <small>
                            {t.artist}
                            {t.weeksAtOne > 0 ? ` · ${t.weeksAtOne}× #1` : ''}
                            {i === 0 && t.peakDay ? ` · pico ${t.peakDay.plays}× em ${t.peakDay.date}` : ''}
                          </small>
                        </span>
                      </button>
                      <span className="recap-count">{number(t.plays)}</span>
                      {!previewKnownMissing(t) && (
                        <button
                          type="button"
                          className={`icon-button mini-action ${isPlaying ? 'playing' : ''}`}
                          aria-label={`Ouvir prévia de ${t.name}`}
                          onClick={() => onPreview(t)}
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
              {recap.topTracks.length > 5 && (
                <div className="recap-card-footer">
                  <button type="button" className="recap-peek-btn" onClick={() => toggleExpand('tracks')}>
                    {expandedCards.tracks ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{expandedCards.tracks ? 'Voltar ao Top 5' : `Ver Top ${Math.min(10, recap.topTracks.length)}`}</span>
                  </button>
                  <button
                    type="button"
                    className="recap-explore-btn"
                    onClick={() => setExplorerKind('tracks')}
                  >
                    <ListOrdered size={14} />
                    <span>Explorar Top {recap.topTracks.length}</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              )}
            </section>

            <section className="panel recap-card">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">
                    {expandedCards.artists ? `TOP ${Math.min(10, recap.topArtists.length)} ARTISTAS & SUPERFÃ` : 'TOP 5 ARTISTAS & SUPERFÃ'}
                  </span>
                  <h3>Quem dominou seu fone</h3>
                </div>
                <Users size={18} />
              </div>
              <ol className="recap-rank-list">
                {recap.topArtists.slice(0, expandedCards.artists ? 10 : 5).map((a, i) => (
                  <li key={a.id} className={i === 0 ? 'is-first' : ''}>
                    <span className="recap-pos">{String(i + 1).padStart(2, '0')}</span>
                    <button type="button" className="recap-row-main" onClick={() => onDetail(a)}>
                      <Cover item={a} round />
                      <span className="truncate">
                        <strong>{a.name}</strong>
                        <small>
                          {Math.round(a.share * 100)}% do período · {a.uniqueTracks} {a.uniqueTracks === 1 ? 'faixa' : 'faixas'} · {a.superfan.label}
                        </small>
                      </span>
                    </button>
                    <span className="recap-count">{number(a.plays)}</span>
                  </li>
                ))}
              </ol>
              {recap.topArtists.length > 5 && (
                <div className="recap-card-footer">
                  <button type="button" className="recap-peek-btn" onClick={() => toggleExpand('artists')}>
                    {expandedCards.artists ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{expandedCards.artists ? 'Voltar ao Top 5' : `Ver Top ${Math.min(10, recap.topArtists.length)}`}</span>
                  </button>
                  <button
                    type="button"
                    className="recap-explore-btn"
                    onClick={() => setExplorerKind('artists')}
                  >
                    <ListOrdered size={14} />
                    <span>Explorar Top {recap.topArtists.length}</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              )}
            </section>
          </div>

          <div className="recap-columns">
            <section className="panel recap-card">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">ÁLBUNS & MOSAICO VISUAL</span>
                  <h3>Estante do período</h3>
                </div>
                <Disc3 size={18} />
              </div>
              {recap.topAlbums.length ? (
                <>
                  <div className="recap-albums-wrap">
                    <div className="recap-mosaic" aria-label="Mosaico dos álbuns mais ouvidos">
                      {recap.mosaicAlbums.slice(0, recap.mosaicAlbums.length >= 9 ? 9 : 4).map(al => (
                        <button
                          type="button"
                          key={al.id}
                          className="mosaic-tile"
                          title={`${al.name} — ${al.artist} (${al.plays} plays)`}
                          onClick={() => onDetail(al)}
                        >
                          <Cover item={al} />
                        </button>
                      ))}
                    </div>
                    <ol className="recap-rank-list compact-list">
                      {recap.topAlbums.slice(0, expandedCards.albums ? 10 : 5).map((al, i) => (
                        <li key={al.id}>
                          <span className="recap-pos">{String(i + 1).padStart(2, '0')}</span>
                          <button type="button" className="recap-row-main" onClick={() => onDetail(al)}>
                            <span className="truncate">
                              <strong>{al.name}</strong>
                              <small>
                                {al.artist} · {al.uniqueTracks} {al.uniqueTracks === 1 ? 'faixa' : 'faixas'}
                              </small>
                            </span>
                          </button>
                          <span className="recap-count">{number(al.plays)}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  {recap.topAlbums.length > 5 && (
                    <div className="recap-card-footer">
                      <button type="button" className="recap-peek-btn" onClick={() => toggleExpand('albums')}>
                        {expandedCards.albums ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        <span>{expandedCards.albums ? 'Voltar ao Top 5' : `Ver Top ${Math.min(10, recap.topAlbums.length)}`}</span>
                      </button>
                      <button
                        type="button"
                        className="recap-explore-btn"
                        onClick={() => setExplorerKind('albums')}
                      >
                        <ListOrdered size={14} />
                        <span>Explorar Top {recap.topAlbums.length}</span>
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <p className="note">Nenhum álbum identificado nas reproduções deste período.</p>
              )}
            </section>

            <section className="panel recap-card">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">EVOLUÇÃO MUSICAL</span>
                  <h3>Suas eras no período</h3>
                </div>
                <CalendarDays size={18} />
              </div>
              {recap.timeline.length ? (
                <>
                  <ScrollStrip
                    className="recap-timeline-wrap"
                    trackClassName="recap-timeline-chart"
                    role="region"
                    ariaLabel="Evolução de reproduções ao longo do período"
                  >
                    {recap.timeline.map(pt => (
                      <div
                        key={pt.id}
                        className={`recap-tl-col ${pt.eraShift ? 'is-shift' : ''}`}
                        title={`${pt.label}: ${pt.plays} ${pt.plays === 1 ? 'play' : 'plays'} · Líder: ${pt.topArtist || '—'}`}
                      >
                        <i style={{ height: `${Math.max(8, Math.round((pt.plays / maxTimeline) * 100))}%` }} />
                        <span>{pt.label}</span>
                      </div>
                    ))}
                  </ScrollStrip>
                  <div className="recap-eras-strip">
                    {recap.eras.slice(0, 6).map((era, idx) => (
                      <div key={`${era.artist}-${idx}`} className="era-pill-card">
                        <small>{era.fromLabel === era.toLabel ? era.fromLabel : `${era.fromLabel}–${era.toLabel}`}</small>
                        <strong>{era.artist}</strong>
                        <span>
                          {number(era.plays)} {era.plays === 1 ? 'play' : 'plays'}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="note">Dados insuficientes para desenhar a linha do tempo de eras.</p>
              )}
            </section>
          </div>

          <div className="recap-columns">
            <section className="panel recap-card">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">RELÓGIO, RITMO & DIA RECORDE</span>
                  <h3>Quando você mais dá play</h3>
                </div>
                <Clock3 size={18} />
              </div>
              <p className="recap-card-lead">
                Pico às <strong>{String(recap.peakHour).padStart(2, '0')}h</strong> ({recap.daypart}) · dia mais forte:{' '}
                <strong>{WEEKDAY_FULL[recap.peakWeekday]}</strong>.
              </p>
              <div className="clock-bars">
                {recap.hours.map((n, h) => (
                  <div key={h} title={`${String(h).padStart(2, '0')}h: ${n} plays`}>
                    <i style={{ height: `${Math.max(4, Math.round((n / maxHour) * 100))}%` }} />
                    <span>{h % 6 === 0 ? `${String(h).padStart(2, '0')}h` : ''}</span>
                  </div>
                ))}
              </div>
              <div className="recap-weekdays">
                {recap.weekdays.map((n, idx) => (
                  <div key={WEEKDAY_SHORT[idx]} className={idx === recap.peakWeekday ? 'is-peak' : ''}>
                    <div className="recap-wd-track">
                      <i style={{ height: `${Math.max(8, Math.round((n / maxWeekday) * 100))}%` }} />
                    </div>
                    <span>{WEEKDAY_SHORT[idx]}</span>
                  </div>
                ))}
              </div>
              {recap.peakDay && (
                <div className="recap-peak-banner">
                  <Flame size={20} />
                  <div>
                    <strong>
                      Dia recorde: {recap.peakDay.date} · {number(recap.peakDay.plays)} plays
                    </strong>
                    <small>
                      Liderado por {recap.peakDay.topArtist} com “{recap.peakDay.topTrack}” ({recap.peakDay.topTrackPlays}×)
                    </small>
                  </div>
                </div>
              )}
              {recap.firstMoment && recap.lastMoment && (
                <div className="recap-bookends">
                  <div>
                    <small>COMO COMEÇOU · {recap.firstMoment.dateLabel}</small>
                    <strong>{recap.firstMoment.track}</strong>
                    <span>{recap.firstMoment.artist}</span>
                  </div>
                  <div>
                    <small>ÚLTIMO PLAY DO PERÍODO · {recap.lastMoment.dateLabel}</small>
                    <strong>{recap.lastMoment.track}</strong>
                    <span>{recap.lastMoment.artist}</span>
                  </div>
                </div>
              )}
            </section>

            <section className="panel recap-card">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PERSONALIDADE, DESCOBERTAS & GÊNEROS</span>
                  <h3>DNA musical do período</h3>
                </div>
                <Trophy size={18} />
              </div>

              {recap.persona && (
                <div className="recap-persona-box">
                  <PersonaCrest code={recap.persona.code} size={74} animate={false} />
                  <div>
                    <strong>{recap.persona.name}</strong>
                    <p>{recap.persona.tagline}</p>
                    {recap.sign && <small>Signo musical: {recap.sign.artist}</small>}
                  </div>
                </div>
              )}

              {recap.discoveryRate !== null && (
                <div className="recap-discovery-box">
                  <div className="recap-discovery-top">
                    <span>Taxa de novidades</span>
                    <strong>{Math.round(recap.discoveryRate * 100)}%</strong>
                  </div>
                  <div className="bar-track">
                    <i style={{ width: `${Math.max(4, Math.round(recap.discoveryRate * 100))}%` }} />
                  </div>
                  <small>
                    {number(recap.newArtistsCount)} artistas e {number(recap.newTracksCount)} músicas apareceram pela primeira vez neste período
                    {recap.hasMissingBefore ? ' (considerando as semanas já baixadas).' : '.'}
                  </small>
                  {recap.topDiscoveries.length > 0 && (
                    <div className="recap-discovery-chips">
                      {recap.topDiscoveries.slice(0, 6).map(d => (
                        <button type="button" key={`${d.kind}-${d.item.id}`} onClick={() => onDetail(d.item)}>
                          <strong>{d.item.name}</strong>
                          <span>{number(d.item.plays)}p</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="recap-genres-box">
                <h4>Gêneros predominantes</h4>
                {recap.topGenres.length > 0 ? (
                  <>
                    <div className="recap-genre-list">
                      {recap.topGenres.map(g => (
                        <div key={g.group} className="artist-bar-row">
                          <div className="artist-bar-label">
                            <span>{g.label}</span>
                            <strong>{Math.round(g.share * 100)}%</strong>
                          </div>
                          <div className="bar-track">
                            <i style={{ width: `${Math.max(6, Math.round(g.share * 100))}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <small className="muted">
                      Cobertura de gênero verificado: {Math.round(recap.genreCoverage * 100)}% dos plays do período.
                    </small>
                  </>
                ) : (
                  <div className="recap-genre-empty">
                    <p>Consulte os metadados no Acervo para desbloquear o gráfico de gêneros e tempo exato ouvido.</p>
                    <button type="button" className="button small" onClick={onOpenCatalog}>
                      <span>Consultar gêneros no Acervo</span>
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {explorerKind && recap && recap.totalPlays > 0 && (
        <RecapExplorerModal
          recap={recap}
          initialKind={explorerKind}
          playingId={playingId}
          loadingAudioId={loadingAudioId}
          onPreview={onPreview}
          onDetail={onDetail}
          onClose={() => setExplorerKind(null)}
        />
      )}

      {storiesOpen && recap && recap.totalPlays > 0 && (
        <RecapStories
          recap={recap}
          owner={owner}
          reduced={reduced}
          dark={dark}
          playingId={playingId}
          loadingAudioId={loadingAudioId}
          onPreview={onPreview}
          onOpenHall={() => setMode('hall')}
          onClose={() => setStoriesOpen(false)}
        />
      )}
    </section>
  );
}
