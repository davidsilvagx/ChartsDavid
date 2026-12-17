import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crown,
  Disc3,
  Download,
  Flame,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { pushChrome } from '../lib/chrome';
import { download, shareCardPDF } from '../lib/export';
import { formatDuration } from '../lib/metadata';
import { WEEKDAY_FULL, WEEKDAY_SHORT, type RecapData } from '../lib/recap';
import { renderRecapPoster, type RecapPosterTheme } from '../lib/recapShare';
import type { Item } from '../lib/types';
import { PersonaCrest } from './Emblems';
import { Cover, MusicLoader, number, previewKnownMissing, useArtworkUrl } from './UI';

type SlideId = 'intro' | 'tracks' | 'artists' | 'albums' | 'eras' | 'rhythm' | 'persona' | 'poster';

const SLIDE_MS = 7500;
const POSTER_THEMES: Array<{ id: RecapPosterTheme; label: string }> = [
  { id: 'neon', label: 'Studio Neon' },
  { id: 'gold', label: 'Ouro' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'crystal', label: 'Cristal' },
];

export function RecapStories({
  recap,
  owner,
  reduced,
  dark,
  playingId,
  loadingAudioId,
  onPreview,
  onOpenHall,
  onClose,
}: {
  recap: RecapData;
  owner: string;
  reduced: boolean;
  dark: boolean;
  playingId?: string;
  loadingAudioId?: string;
  onPreview: (item: Item) => void;
  onOpenHall: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const slides = useMemo<SlideId[]>(() => {
    const out: SlideId[] = ['intro'];
    if (recap.topTracks.length) out.push('tracks');
    if (recap.topArtists.length) out.push('artists');
    if (recap.topAlbums.length) out.push('albums');
    if (recap.timeline.length >= 2) out.push('eras');
    if (recap.peakDay || recap.totalPlays > 0) out.push('rhythm');
    if (recap.persona || recap.topDiscoveries.length || recap.topGenres.length) out.push('persona');
    out.push('poster');
    return out;
  }, [recap]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(reduced);
  const [posterTheme, setPosterTheme] = useState<RecapPosterTheme>(dark ? 'neon' : 'crystal');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const slide = slides[Math.min(index, slides.length - 1)];
  const heroItem = useMemo<Item | null>(() => {
    if (slide === 'tracks') return recap.topTracks[0] ?? null;
    if (slide === 'artists') return recap.topArtists[0] ?? null;
    if (slide === 'albums') return recap.topAlbums[0] ?? null;
    return recap.topTracks[0] ?? recap.topArtists[0] ?? recap.topAlbums[0] ?? null;
  }, [slide, recap]);
  const backdrop = useArtworkUrl(heroItem);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
    const release = pushChrome(() => '#070b13');
    return () => {
      release();
      if (d?.open) d.close();
    };
  }, []);

  // Auto-advance slides smoothly unless paused, reduced motion, on final slide, or preview playing
  useEffect(() => {
    if (paused || reduced || slide === 'poster' || Boolean(playingId)) return;
    const timer = setTimeout(() => {
      setIndex(i => (i + 1 < slides.length ? i + 1 : i));
    }, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, paused, reduced, slide, slides.length, playingId]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const prev = () => {
    setPaused(true);
    setIndex(i => Math.max(0, i - 1));
  };
  const next = () => {
    setIndex(i => Math.min(slides.length - 1, i + 1));
  };

  const exportPoster = async (asPdf: boolean) => {
    if (exporting) return;
    setExporting(true);
    setExportError('');
    try {
      const png = await renderRecapPoster({ recap, owner, theme: posterTheme });
      const blob = asPdf ? await shareCardPDF(png) : png;
      download(blob, `lastchart-recap-${recap.period.id}.${asPdf ? 'pdf' : 'png'}`);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Não foi possível gerar o pôster.');
    } finally {
      setExporting(false);
    }
  };

  const maxHour = Math.max(1, ...recap.hours);
  const maxTimeline = Math.max(1, ...recap.timeline.map(t => t.plays));
  const topTrack = recap.topTracks[0];
  const topArtist = recap.topArtists[0];
  const topAlbum = recap.topAlbums[0];

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`recap-stories-dialog theme-${posterTheme} ${reduced ? 'is-reduced' : ''}`}
      aria-label={`Stories do ${recap.period.label}`}
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={e => {
        if (e.key === 'ArrowRight') next();
        else if (e.key === 'ArrowLeft') prev();
        else if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault();
          setPaused(p => !p);
        }
      }}
    >
      <div className="story-shell">
        {backdrop && (
          <div className="story-backdrop" aria-hidden="true">
            <img src={backdrop} alt="" decoding="async" />
          </div>
        )}
        <div className="story-scrim" aria-hidden="true" />

        <header className="story-top">
          <div className="story-progress" role="tablist" aria-label="Capítulos do Recap">
            {slides.map((id, i) => {
              const state = i < index ? 'done' : i === index ? 'active' : 'upcoming';
              return (
                <button
                  type="button"
                  key={id}
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Capítulo ${i + 1} de ${slides.length}`}
                  className={`story-bar ${state} ${i === index && (paused || reduced || slide === 'poster' || Boolean(playingId)) ? 'is-paused' : ''}`}
                  onClick={() => {
                    setPaused(true);
                    setIndex(i);
                  }}
                >
                  <span style={i === index ? { animationDuration: `${SLIDE_MS}ms` } : undefined} />
                </button>
              );
            })}
          </div>

          <div className="story-header-bar">
            <div className="story-brand">
              <Sparkles size={16} />
              <span>{recap.period.label}</span>
              <small>@{owner}</small>
            </div>
            <div className="story-top-actions">
              {slide !== 'poster' && !reduced && (
                <button
                  type="button"
                  className="icon-button story-ctrl"
                  onClick={() => setPaused(p => !p)}
                  aria-label={paused ? 'Continuar avanço automático' : 'Pausar avanço automático'}
                  title={paused ? 'Continuar' : 'Pausar'}
                >
                  {paused ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
                </button>
              )}
              <button
                type="button"
                className="icon-button story-ctrl"
                onClick={onClose}
                aria-label="Fechar Recap Stories"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </header>

        <div className="story-body" key={slide}>
          {slide === 'intro' && (
            <section className="story-card story-intro">
              <span className="story-eyebrow">SEU UNIVERSO EM PLAYS</span>
              <h2>{recap.period.label}</h2>
              <p className="story-lead">
                Cada faixa, obsessão e virada musical registradas no seu histórico real.
              </p>
              <div className="story-big-stat">
                <strong>{number(recap.totalPlays)}</strong>
                <span>reproduções verificadas</span>
              </div>
              {recap.previous && recap.previous.playsPercent !== null && (
                <div className={`story-delta ${recap.previous.playsDelta >= 0 ? 'up' : 'down'}`}>
                  {recap.previous.playsDelta >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  <span>
                    {recap.previous.playsDelta >= 0 ? '+' : ''}
                    {recap.previous.playsPercent.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% vs{' '}
                    {recap.previous.previousLabel}
                  </span>
                </div>
              )}
              <div className="story-mini-grid">
                <div>
                  <strong>{number(recap.uniqueArtists)}</strong>
                  <small>artistas</small>
                </div>
                <div>
                  <strong>{number(recap.uniqueTracks)}</strong>
                  <small>músicas</small>
                </div>
                <div>
                  <strong>{number(recap.activeDays)}</strong>
                  <small>dias com música</small>
                </div>
                <div>
                  <strong>
                    {recap.durationCoverage >= 0.35 && recap.listeningMs > 0
                      ? formatDuration(recap.listeningMs)
                      : `${recap.longestDayStreak?.days ?? 0}d`}
                  </strong>
                  <small>
                    {recap.durationCoverage >= 0.35 && recap.listeningMs > 0 ? 'tempo estimado' : 'maior sequência'}
                  </small>
                </div>
              </div>
              {recap.coverage.missingWeeks > 0 && (
                <p className="story-note">
                  Baseado em {recap.coverage.loadedWeeks} de {recap.coverage.totalWeeks} semanas baixadas.
                </p>
              )}
            </section>
          )}

          {slide === 'tracks' && topTrack && (
            <section className="story-card">
              <span className="story-eyebrow">
                <Music2 size={14} /> O HINO DO PERÍODO
              </span>
              <div className="story-spotlight">
                <div className="story-art-frame">
                  <Cover item={topTrack} size="large" />
                  <span className="story-rank-tag">#1</span>
                </div>
                <div className="story-spotlight-copy">
                  <h2>{topTrack.name}</h2>
                  <p>{topTrack.artist}</p>
                  <div className="story-pills">
                    <span>{number(topTrack.plays)} plays</span>
                    {topTrack.weeksAtOne > 0 && <span>{topTrack.weeksAtOne}× #1</span>}
                    {topTrack.peakDay && <span>Pico: {topTrack.peakDay.plays}× em {topTrack.peakDay.date}</span>}
                  </div>
                  {!previewKnownMissing(topTrack) && (
                    <button
                      type="button"
                      className="button small primary story-play-btn"
                      onClick={() => onPreview(topTrack)}
                    >
                      {loadingAudioId === topTrack.id ? (
                        <MusicLoader size="sm" tone="ink" />
                      ) : playingId === topTrack.id ? (
                        <Pause size={15} fill="currentColor" />
                      ) : (
                        <Volume2 size={15} />
                      )}
                      <span>{playingId === topTrack.id ? 'Pausar prévia' : 'Ouvir prévia 30s'}</span>
                    </button>
                  )}
                </div>
              </div>
              <ol className="story-top-list">
                {recap.topTracks.slice(0, 5).map((t, i) => (
                  <li key={t.id}>
                    <b>{String(i + 1).padStart(2, '0')}</b>
                    <Cover item={t} />
                    <div className="truncate">
                      <strong>{t.name}</strong>
                      <small>{t.artist}</small>
                    </div>
                    <span>{number(t.plays)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {slide === 'artists' && topArtist && (
            <section className="story-card">
              <span className="story-eyebrow">
                <Crown size={14} /> SEU ARTISTA #1 · {topArtist.superfan.label.toUpperCase()}
              </span>
              <div className="story-spotlight">
                <div className="story-art-frame is-round">
                  <Cover item={topArtist} size="large" round />
                  <span className="story-rank-tag">#1</span>
                </div>
                <div className="story-spotlight-copy">
                  <h2>{topArtist.name}</h2>
                  <p>
                    Responsável por <strong>{Math.round(topArtist.share * 100)}%</strong> de tudo que você ouviu neste período.
                  </p>
                  <div className="story-pills">
                    <span>{number(topArtist.plays)} plays</span>
                    <span>{topArtist.uniqueTracks} {topArtist.uniqueTracks === 1 ? 'faixa' : 'faixas'}</span>
                    <span>{topArtist.activeDays} {topArtist.activeDays === 1 ? 'dia ativo' : 'dias ativos'}</span>
                    {topArtist.longestRun >= 3 && <span>Maratona: {topArtist.longestRun}× seguidas</span>}
                  </div>
                </div>
              </div>
              <ol className="story-top-list">
                {recap.topArtists.slice(0, 5).map((a, i) => (
                  <li key={a.id}>
                    <b>{String(i + 1).padStart(2, '0')}</b>
                    <Cover item={a} round />
                    <div className="truncate">
                      <strong>{a.name}</strong>
                      <small>
                        {Math.round(a.share * 100)}% · {a.superfan.label}
                      </small>
                    </div>
                    <span>{number(a.plays)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {slide === 'albums' && topAlbum && (
            <section className="story-card">
              <span className="story-eyebrow">
                <Disc3 size={14} /> DISCOS QUE DEFINIRAM SUA ERA
              </span>
              <div className="story-album-layout">
                <div className="story-mosaic" aria-label="Mosaico de capas dos álbuns mais ouvidos">
                  {recap.mosaicAlbums.slice(0, recap.mosaicAlbums.length >= 9 ? 9 : 4).map(al => (
                    <Cover key={al.id} item={al} />
                  ))}
                </div>
                <div className="story-album-copy">
                  <span className="story-badge">ÁLBUM #1</span>
                  <h2>{topAlbum.name}</h2>
                  <p>{topAlbum.artist}</p>
                  <div className="story-pills">
                    <span>{number(topAlbum.plays)} plays</span>
                    <span>{topAlbum.uniqueTracks} {topAlbum.uniqueTracks === 1 ? 'faixa ouvida' : 'faixas ouvidas'}</span>
                    {topAlbum.weeksAtOne > 0 && <span>{topAlbum.weeksAtOne}× #1</span>}
                  </div>
                </div>
              </div>
              <ol className="story-top-list">
                {recap.topAlbums.slice(0, 5).map((al, i) => (
                  <li key={al.id}>
                    <b>{String(i + 1).padStart(2, '0')}</b>
                    <Cover item={al} />
                    <div className="truncate">
                      <strong>{al.name}</strong>
                      <small>{al.artist}</small>
                    </div>
                    <span>{number(al.plays)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {slide === 'eras' && (
            <section className="story-card">
              <span className="story-eyebrow">
                <CalendarDays size={14} /> EVOLUÇÃO DAS SUAS ERAS
              </span>
              <h2>Como seu som mudou ao longo do período</h2>
              <div className="story-timeline-bars" role="img" aria-label="Volume de reproduções ao longo do período">
                {recap.timeline.slice(-12).map(pt => (
                  <div key={pt.id} className={pt.eraShift ? 'is-shift' : ''} title={`${pt.label}: ${pt.plays} plays · ${pt.topArtist}`}>
                    <i style={{ height: `${Math.max(10, Math.round((pt.plays / maxTimeline) * 100))}%` }} />
                    <span>{pt.label}</span>
                  </div>
                ))}
              </div>
              <ul className="story-era-list">
                {recap.eras.slice(0, 5).map((era, idx) => (
                  <li key={`${era.artist}-${idx}`}>
                    <span className="story-era-span">
                      {era.fromLabel === era.toLabel ? era.fromLabel : `${era.fromLabel}–${era.toLabel}`}
                    </span>
                    <div className="truncate">
                      <strong>Era {era.artist}</strong>
                      <small>Destaque: {era.signatureTrack || 'várias faixas'}</small>
                    </div>
                    <em>{number(era.plays)}p</em>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {slide === 'rhythm' && (
            <section className="story-card">
              <span className="story-eyebrow">
                <Clock3 size={14} /> RITMO & DIA RECORDE
              </span>
              <h2>
                Seu som brilha mais de {recap.daypart}
              </h2>
              <p className="story-lead">
                Horário de ouro às <strong>{String(recap.peakHour).padStart(2, '0')}h</strong> · dia favorito:{' '}
                <strong>{WEEKDAY_FULL[recap.peakWeekday]}</strong> ({Math.round(recap.weekendShare * 100)}% no fim de semana).
              </p>
              <div className="story-clock-bars" aria-hidden="true">
                {recap.hours.map((v, h) => (
                  <div key={h} className={h === recap.peakHour ? 'is-peak' : ''}>
                    <i style={{ height: `${Math.max(6, Math.round((v / maxHour) * 100))}%` }} />
                    <span>{h % 6 === 0 ? `${String(h).padStart(2, '0')}h` : ''}</span>
                  </div>
                ))}
              </div>
              <div className="story-weekday-strip">
                {WEEKDAY_SHORT.map((lbl, idx) => (
                  <span key={lbl} className={idx === recap.peakWeekday ? 'is-peak' : ''}>
                    {lbl}
                  </span>
                ))}
              </div>
              {recap.peakDay && (
                <div className="story-peak-day">
                  <Flame size={22} />
                  <div>
                    <small>SEU DIA MAIS INTENSO · {recap.peakDay.date}</small>
                    <strong>{number(recap.peakDay.plays)} reproduções em um único dia</strong>
                    <span>
                      Trilha do dia: {recap.peakDay.topTrack} ({recap.peakDay.topArtist})
                    </span>
                  </div>
                </div>
              )}
            </section>
          )}

          {slide === 'persona' && (
            <section className="story-card">
              <span className="story-eyebrow">
                <Sparkles size={14} /> IDENTIDADE & DESCOBERTAS
              </span>
              {recap.persona ? (
                <div className="story-persona-head">
                  <PersonaCrest code={recap.persona.code} size={92} animate={!reduced} />
                  <div>
                    <h2>{recap.persona.name}</h2>
                    <p>{recap.persona.tagline}</p>
                    {recap.sign && <span className="story-badge">Signo musical: {recap.sign.artist}</span>}
                  </div>
                </div>
              ) : (
                <h2>Novidades que entraram no seu fone</h2>
              )}

              {recap.discoveryRate !== null && (
                <div className="story-discovery-kpi">
                  <strong>{Math.round(recap.discoveryRate * 100)}%</strong>
                  <span>
                    das reproduções vieram de descobertas ({number(recap.newArtistsCount)} artistas e{' '}
                    {number(recap.newTracksCount)} faixas inéditas no histórico baixado).
                  </span>
                </div>
              )}

              {recap.topGenres.length > 0 ? (
                <div className="story-genre-bars">
                  {recap.topGenres.slice(0, 4).map(g => (
                    <div key={g.group} className="story-genre-row">
                      <span>{g.label}</span>
                      <div className="bar-track">
                        <i style={{ width: `${Math.max(8, Math.round(g.share * 100))}%` }} />
                      </div>
                      <strong>{Math.round(g.share * 100)}%</strong>
                    </div>
                  ))}
                </div>
              ) : recap.topDiscoveries.length > 0 ? (
                <ol className="story-top-list">
                  {recap.topDiscoveries.slice(0, 4).map(d => (
                    <li key={`${d.kind}-${d.item.id}`}>
                      <Cover item={d.item} round={d.kind === 'artists'} />
                      <div className="truncate">
                        <strong>{d.item.name}</strong>
                        <small>
                          {d.kind === 'artists' ? 'Artista descoberto' : d.item.artist} · {d.firstDate}
                        </small>
                      </div>
                      <span>{number(d.item.plays)}</span>
                    </li>
                  ))}
                </ol>
              ) : null}
            </section>
          )}

          {slide === 'poster' && (
            <section className="story-card story-poster-card">
              <span className="story-eyebrow">
                <Trophy size={14} /> PÔSTER OFICIAL DO SEU RECAP
              </span>
              <h2>Leve sua história com você</h2>
              <div className={`poster-preview theme-${posterTheme}`}>
                <div className="poster-preview-head">
                  <div>
                    <small>LASTCHART · RECAP</small>
                    <strong>{recap.period.label}</strong>
                    <span>@{owner} · {number(recap.totalPlays)} plays</span>
                  </div>
                  {topTrack && <Cover item={topTrack} />}
                </div>
                <div className="poster-preview-cols">
                  <div>
                    <em>TOP ARTISTAS</em>
                    <ol>
                      {recap.topArtists.slice(0, 5).map((a, i) => (
                        <li key={a.id}>
                          <span>{i + 1}.</span> {a.name}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <em>TOP MÚSICAS</em>
                    <ol>
                      {recap.topTracks.slice(0, 5).map((t, i) => (
                        <li key={t.id}>
                          <span>{i + 1}.</span> {t.name}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
                <div className="poster-preview-foot">
                  <span>{recap.persona ? recap.persona.name : `${number(recap.uniqueArtists)} artistas`}</span>
                  <span>{recap.activeDays} dias ativos</span>
                </div>
              </div>

              <div className="poster-theme-picker" role="group" aria-label="Estilo do pôster">
                {POSTER_THEMES.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    className={`year-pill ${posterTheme === t.id ? 'active' : ''}`}
                    onClick={() => setPosterTheme(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {exportError && <p className="alert error" role="alert">{exportError}</p>}

              <div className="story-poster-actions">
                <button
                  type="button"
                  className="button primary"
                  disabled={exporting}
                  onClick={() => void exportPoster(false)}
                >
                  {exporting ? <MusicLoader size="sm" tone="ink" /> : <Download size={16} />}
                  <span>{exporting ? 'Gerando…' : 'Baixar Pôster PNG'}</span>
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={exporting}
                  onClick={() => void exportPoster(true)}
                >
                  <Download size={16} />
                  <span>Baixar PDF</span>
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    onClose();
                    onOpenHall();
                  }}
                >
                  <Trophy size={16} />
                  <span>Ver Hall da Fama</span>
                </button>
              </div>
            </section>
          )}
        </div>

        <footer className="story-nav">
          <button type="button" className="button small" disabled={index === 0} onClick={prev}>
            <ChevronLeft size={16} />
            <span>Anterior</span>
          </button>
          <span className="story-counter">
            {index + 1} / {slides.length}
          </span>
          {index < slides.length - 1 ? (
            <button type="button" className="button small primary" onClick={next}>
              <span>Próximo</span>
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="button small"
              onClick={() => {
                setPaused(reduced);
                setIndex(0);
              }}
            >
              <RotateCcw size={15} />
              <span>Rever</span>
            </button>
          )}
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}
