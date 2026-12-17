import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  CalendarDays,
  Compass,
  Crown,
  Film,
  Headphones,
  Heart,
  Maximize2,
  Music2,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import { formatDateBR } from '../lib/calendar';
import { palettes } from '../lib/canvas';
import {
  type ChartEntry,
  type ChartWeek,
  type Item,
  type Kind,
  studioDefaults,
} from '../lib/types';
import { RESOURCE_BY_ID, type ResourceId, type WorkspacePrefs } from '../lib/workspacePrefs';
import { ChartCanvas } from './ChartCanvas';
import { Duration } from './Duration';
import { ResourceIcon } from './ResourceIcon';
import { Change, Cover, Empty, MusicLoader, number, previewKnownMissing, type PreviewPlayerState } from './UI';

const kindLabels: Record<Kind, string> = { tracks: 'Músicas', albums: 'Álbuns', artists: 'Artistas' };

export function CompactDashboard({
  prefs,
  username,
  kind,
  selected,
  known,
  leader,
  entries,
  recent,
  chartItems,
  pulseWeeks,
  maxPulsePlays,
  artistCounts,
  newEntries,
  cachedCount,
  totalWeeks,
  totalScrobbles,
  latestYear,
  player,
  favorites,
  dark,
  reduced,
  onSelectWeek,
  onDetail,
  onPreview,
  onFavorite,
  onOpenResource,
  onSendToStudio,
  onOpenMenu,
  onOpenCustomizer,
  onExitCompact,
}: {
  prefs: WorkspacePrefs;
  username: string;
  kind: Kind;
  selected?: ChartWeek;
  known: boolean;
  leader?: ChartEntry;
  entries: ChartEntry[];
  recent: ChartWeek[];
  chartItems: ChartEntry[];
  pulseWeeks: ChartWeek[];
  maxPulsePlays: number;
  artistCounts: Array<[string, number]>;
  newEntries: number;
  cachedCount: number;
  totalWeeks: number;
  totalScrobbles: number;
  latestYear?: number;
  player: PreviewPlayerState | null;
  favorites: string[];
  dark: boolean;
  reduced: boolean;
  onSelectWeek: (weekId: string) => void;
  onDetail: (item: Item) => void;
  onPreview: (item: Item) => void;
  onFavorite: (id: string) => void;
  onOpenResource: (id: ResourceId) => void;
  onSendToStudio: (ids: string[]) => void;
  onOpenMenu: () => void;
  onOpenCustomizer: () => void;
  onExitCompact: () => void;
}) {
  const pinnedResources = prefs.shortcuts
    .map(id => RESOURCE_BY_ID.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
  const legendPalette = palettes.neon;

  return (
    <div className="compact-dashboard">
      <section className="compact-header-bar" aria-label="Cabeçalho do Modo Compacto">
        <div>
          <span className="eyebrow">MODO COMPACTO · @{username}</span>
          <h2>Seu painel sob medida</h2>
        </div>
        <div className="compact-header-actions">
          <button type="button" className="button small primary" onClick={onOpenCustomizer}>
            <SlidersHorizontal size={14} />
            <span>Escolher recursos</span>
          </button>
          <button type="button" className="button small" onClick={onOpenMenu}>
            <Compass size={14} />
            <span>Onde fica tudo</span>
          </button>
          <button type="button" className="button small ghost" onClick={onExitCompact}>
            <Maximize2 size={14} />
            <span>Modo completo</span>
          </button>
        </div>
      </section>

      <div className="compact-widgets-stack">
        {prefs.widgets.map(widgetId => {
          if (widgetId === 'shortcuts') {
            return (
              <section key={widgetId} className="panel compact-panel" aria-label="Seus atalhos diretos">
                <div className="compact-panel-head">
                  <div>
                    <span className="eyebrow">ACESSO DIRETO</span>
                    <h3>Meus recursos escolhidos</h3>
                  </div>
                  <button type="button" className="text-button" onClick={onOpenCustomizer}>
                    Editar seleção
                  </button>
                </div>
                <div className="compact-shortcut-grid">
                  {pinnedResources.map(res => (
                    <button
                      type="button"
                      key={res.id}
                      className={`compact-shortcut-tile tone-${res.tone}`}
                      onClick={() => onOpenResource(res.id)}
                    >
                      <span className="compact-shortcut-icon">
                        <ResourceIcon id={res.id} size={19} />
                      </span>
                      <span className="compact-shortcut-copy">
                        <strong>{res.shortLabel}</strong>
                        <small>{res.location}</small>
                      </span>
                      <ArrowUpRight size={14} className="compact-shortcut-arrow" />
                    </button>
                  ))}
                  <button type="button" className="compact-shortcut-tile is-add" onClick={onOpenCustomizer}>
                    <span className="compact-shortcut-icon">
                      <Plus size={19} />
                    </span>
                    <span className="compact-shortcut-copy">
                      <strong>Personalizar</strong>
                      <small>Adicionar ou remover</small>
                    </span>
                  </button>
                </div>
              </section>
            );
          }

          if (widgetId === 'leader') {
            return (
              <section key={widgetId} className="panel compact-panel compact-leader-card" aria-label="Líder da semana">
                <div className="compact-leader-inner">
                  {leader ? (
                    <Cover item={leader} size="large" />
                  ) : (
                    <div className="compact-leader-placeholder">
                      <AudioLines size={28} />
                    </div>
                  )}
                  <div className="compact-leader-copy">
                    <span className="eyebrow gold-eyebrow">
                      <Crown size={13} /> LÍDER #1 · SEM. {selected?.number ?? '—'}
                    </span>
                    <h3>{leader?.name ?? 'Pronto para estrear'}</h3>
                    <p>{leader?.artist ?? 'Sincronize as semanas recentes para revelar seu #1.'}</p>
                    {leader && (
                      <div className="spotlight-pills">
                        <span>{number(leader.plays)} plays</span>
                        <span>Pico #{leader.peak}</span>
                        <span>
                          <Duration weeks={leader.weeks} />
                        </span>
                      </div>
                    )}
                  </div>
                  {leader && (
                    <div className="compact-leader-btns">
                      {!previewKnownMissing(leader) && (
                        <button
                          type="button"
                          className="button small"
                          aria-label={`Ouvir prévia de ${leader.name}`}
                          onClick={() => onPreview(leader)}
                        >
                          {player?.loading && player.item.id === leader.id ? (
                            <MusicLoader size="sm" />
                          ) : player?.item.id === leader.id && player.playing ? (
                            <Pause size={15} fill="currentColor" />
                          ) : (
                            <Play size={15} fill="currentColor" />
                          )}
                          <span>Prévia</span>
                        </button>
                      )}
                      <button type="button" className="button small primary" onClick={() => onDetail(leader)}>
                        <span>Histórico</span>
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (widgetId === 'recap') {
            return (
              <section key={widgetId} className="panel compact-panel compact-recap-card" aria-label="Recap e Hall da Fama">
                <div className="compact-recap-copy">
                  <span className="eyebrow">
                    <Sparkles size={13} /> RECAP & HALL DA FAMA
                  </span>
                  <h3>Sua retrospectiva e suas lendas</h3>
                  <p>
                    {cachedCount > 0
                      ? `${number(totalScrobbles)} reproduções salvas${latestYear ? ` · Recap ${latestYear} pronto` : ''} · Stories, Eras e Hall da Fama.`
                      : 'Sincronize seu histórico para abrir o Recap interativo e o Hall da Fama.'}
                  </p>
                </div>
                <div className="compact-recap-actions">
                  <button
                    type="button"
                    className="button small primary"
                    onClick={() => onOpenResource('recap-stories')}
                  >
                    <Play size={14} fill="currentColor" />
                    <span>Recap Stories</span>
                  </button>
                  <button
                    type="button"
                    className="button small"
                    onClick={() => onOpenResource('hall-of-fame')}
                  >
                    <Crown size={14} />
                    <span>Hall da Fama</span>
                  </button>
                </div>
              </section>
            );
          }

          if (widgetId === 'stats') {
            return (
              <div key={widgetId} className="stat-grid compact-stat-grid">
                <article className="stat-card">
                  <div className="stat-top">
                    <span>Plays na semana</span>
                    <span className="stat-icon"><Headphones size={15} /></span>
                  </div>
                  <strong>{known && selected ? number(selected.plays) : '—'}</strong>
                  <small>Sem. {selected?.number ?? '—'}</small>
                </article>
                <article className="stat-card">
                  <div className="stat-top">
                    <span>{kindLabels[kind]}</span>
                    <span className="stat-icon"><Music2 size={15} /></span>
                  </div>
                  <strong>{known && selected ? number(selected.unique) : '—'}</strong>
                  <small>Distintos na semana</small>
                </article>
                <article className="stat-card">
                  <div className="stat-top">
                    <span>Estreias (NEW)</span>
                    <span className="stat-icon"><Sparkles size={15} /></span>
                  </div>
                  <strong>{known && selected && !selected.provisional ? String(newEntries) : '—'}</strong>
                  <small>No Top 100</small>
                </article>
                <article className="stat-card">
                  <div className="stat-top">
                    <span>Arquivo</span>
                    <span className="stat-icon"><CalendarDays size={15} /></span>
                  </div>
                  <strong>
                    {number(cachedCount)}/{totalWeeks}
                  </strong>
                  <small>{number(totalScrobbles)} plays</small>
                </article>
              </div>
            );
          }

          if (widgetId === 'top5') {
            return (
              <section key={widgetId} className="panel compact-panel" aria-label="Top 5 da semana">
                <div className="compact-panel-head">
                  <div>
                    <span className="eyebrow">TOP 5 · {kindLabels[kind].toUpperCase()}</span>
                    <h3>Destaques da semana</h3>
                  </div>
                  <button
                    type="button"
                    className="button small"
                    onClick={() => onOpenResource('charts-weekly')}
                  >
                    <span>Top 100</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
                {entries.length ? (
                  <ol className="compact-top5-list">
                    {entries.slice(0, 5).map(e => {
                      const isPlaying = player?.playing && player.item.id === e.id;
                      const isLoadingAudio = player?.loading && player.item.id === e.id;
                      const fav = favorites.includes(e.id);
                      return (
                        <li key={e.id}>
                          <span className={`rank-num ${e.rank === 1 ? 'gold' : 'top10'}`}>
                            {String(e.rank).padStart(2, '0')}
                          </span>
                          <Change value={e.change} />
                          <button type="button" className="compact-top5-main" onClick={() => onDetail(e)}>
                            <Cover item={e} />
                            <span className="truncate">
                              <strong>{e.name}</strong>
                              <small>{e.artist}</small>
                            </span>
                          </button>
                          <span className="compact-top5-plays">{number(e.plays)}p</span>
                          {!previewKnownMissing(e) && (
                            <button
                              type="button"
                              className={`icon-button mini-action ${isPlaying ? 'playing' : ''}`}
                              aria-label={`Ouvir prévia de ${e.name}`}
                              onClick={() => onPreview(e)}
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
                          <button
                            type="button"
                            className={`icon-button mini-action favorite-button ${fav ? 'is-favorite' : ''}`}
                            aria-label={`${fav ? 'Remover dos' : 'Adicionar aos'} favoritos: ${e.name}`}
                            onClick={() => onFavorite(e.id)}
                          >
                            <Heart size={14} fill={fav ? 'currentColor' : 'none'} />
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <Empty
                    title="Sem reproduções nesta semana"
                    description="Escolha outra semana no seletor ou sincronize seu perfil."
                  />
                )}
              </section>
            );
          }

          if (widgetId === 'artists') {
            return (
              <section key={widgetId} className="panel compact-panel" aria-label="Artistas dominantes">
                <div className="compact-panel-head">
                  <div>
                    <span className="eyebrow">ROTAÇÃO SEMANAL</span>
                    <h3>Artistas dominantes</h3>
                  </div>
                  <Users size={17} />
                </div>
                {artistCounts.length ? (
                  <div className="artist-bars">
                    {artistCounts.map(([artist, plays], i) => (
                      <div key={artist} className="artist-bar-row">
                        <div className="artist-bar-label">
                          <span>
                            <b>{String(i + 1).padStart(2, '0')}</b>
                            {artist}
                          </span>
                          <strong>{number(plays)} plays</strong>
                        </div>
                        <div className="bar-track">
                          <i style={{ width: `${(plays / artistCounts[0][1]) * 100}%`, opacity: 1 - i * 0.12 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="note">Sincronize uma semana para ver os artistas mais tocados.</p>
                )}
              </section>
            );
          }

          if (widgetId === 'pulse') {
            return (
              <section key={widgetId} className="panel compact-panel pulse-panel" aria-label="Pulso semanal">
                <div className="compact-panel-head">
                  <div>
                    <span className="eyebrow">PULSO DE AUDIÇÃO</span>
                    <h3>Atividade semanal</h3>
                  </div>
                  <span className="muted small-text">Toque em uma barra</span>
                </div>
                <div className="pulse-bars" role="list" aria-label="Atividade nas últimas semanas">
                  {pulseWeeks.map(w => {
                    const pct = w.status === 'loaded' ? Math.max(8, Math.round((w.plays / maxPulsePlays) * 100)) : 6;
                    const isSel = w.id === selected?.id;
                    return (
                      <button
                        type="button"
                        key={w.id}
                        className={`pulse-col ${isSel ? 'active' : ''} ${w.status === 'missing' ? 'missing' : ''}`}
                        onClick={() => onSelectWeek(w.id)}
                        title={`Sem. ${w.number} (${w.label}): ${w.status === 'loaded' ? `${w.plays} plays` : 'não baixada'}`}
                      >
                        <span className="pulse-bar" style={{ height: `${pct}%` }} />
                        <small>{formatDateBR(w.id)}</small>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          }

          if (widgetId === 'trajectory') {
            return (
              <section key={widgetId} className="panel compact-panel trajectory" aria-label="Disputa pelo topo">
                <div className="compact-panel-head">
                  <div>
                    <span className="eyebrow">TRAJETÓRIA EM TEMPO REAL</span>
                    <h3>Disputa pelo topo</h3>
                  </div>
                  <button
                    type="button"
                    className="button small"
                    onClick={() => onSendToStudio(chartItems.map(i => i.id))}
                  >
                    <Film size={14} />
                    <span>Animar</span>
                  </button>
                </div>
                <div className="trajectory-stage">
                  <ChartCanvas
                    options={{
                      charts: recent,
                      items: chartItems,
                      settings: { ...studioDefaults, top: 20, spacing: 84, canvasTheme: dark ? 'dark' : 'light' },
                      position: Math.max(0, recent.length - 1),
                      dark,
                      reduced,
                    }}
                    height={250}
                  />
                </div>
                <div className="chart-legend">
                  {chartItems.map((item, i) => (
                    <button type="button" key={item.id} onClick={() => onDetail(item)}>
                      <i style={{ background: legendPalette[i % legendPalette.length] }} />
                      <span>
                        #{i + 1} {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
}
