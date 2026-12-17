import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  CalendarDays,
  Check,
  Compass,
  Crown,
  Film,
  Headphones,
  Heart,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Music2,
  Pause,
  Pin,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Users,
  Volume2,
  X,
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
import {
  APP_RESOURCES,
  COMPACT_PRESETS,
  COMPACT_WIDGETS,
  moveItem,
  RESOURCE_BY_ID,
  RESOURCE_CATEGORIES,
  type CompactWidgetId,
  type ResourceCategory,
  type ResourceId,
  type WorkspacePrefs,
} from '../lib/workspacePrefs';
import { ChartCanvas } from './ChartCanvas';
import { Duration } from './Duration';
import { ResourceIcon } from './ResourceIcon';
import { ScrollStrip } from './ScrollStrip';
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
  onChangePrefs,
  onSelectWeek,
  onDetail,
  onPreview,
  onFavorite,
  onOpenResource,
  onSendToStudio,
  onOpenMenu,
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
  onChangePrefs: (next: WorkspacePrefs) => void;
  onSelectWeek: (weekId: string) => void;
  onDetail: (item: Item) => void;
  onPreview: (item: Item) => void;
  onFavorite: (id: string) => void;
  onOpenResource: (id: ResourceId) => void;
  onSendToStudio: (ids: string[]) => void;
  onOpenMenu: () => void;
  onExitCompact: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editorTab, setEditorTab] = useState<'widgets' | 'shortcuts'>('widgets');
  const [shortcutCat, setShortcutCat] = useState<ResourceCategory>('recap');

  const pinnedResources = prefs.shortcuts
    .map(id => RESOURCE_BY_ID.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
  const legendPalette = palettes.neon;

  const toggleWidget = (id: CompactWidgetId) => {
    const exists = prefs.widgets.includes(id);
    if (exists && prefs.widgets.length <= 1) return;
    const widgets = exists ? prefs.widgets.filter(w => w !== id) : [...prefs.widgets, id];
    onChangePrefs({ ...prefs, widgets });
  };

  const toggleShortcut = (id: ResourceId) => {
    const exists = prefs.shortcuts.includes(id);
    const shortcuts = exists ? prefs.shortcuts.filter(s => s !== id) : [...prefs.shortcuts, id];
    onChangePrefs({ ...prefs, shortcuts });
  };

  const moveWidget = (idx: number, delta: -1 | 1) => {
    onChangePrefs({ ...prefs, widgets: moveItem(prefs.widgets, idx, delta) });
  };

  const renderEditControls = (widgetId: CompactWidgetId, idx: number) => {
    if (!editing) return null;
    const canRemove = prefs.widgets.length > 1;
    return (
      <div className="compact-live-controls" role="group" aria-label="Reordenar ou remover bloco">
        <button
          type="button"
          className="icon-button"
          disabled={idx === 0}
          aria-label="Mover bloco para cima"
          title="Mover para cima"
          onClick={() => moveWidget(idx, -1)}
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          className="icon-button"
          disabled={idx === prefs.widgets.length - 1}
          aria-label="Mover bloco para baixo"
          title="Mover para baixo"
          onClick={() => moveWidget(idx, 1)}
        >
          <ArrowDown size={14} />
        </button>
        <button
          type="button"
          className="icon-button danger"
          disabled={!canRemove}
          aria-label="Remover este bloco do Modo Compacto"
          title={canRemove ? 'Remover do Modo Compacto' : 'Mantenha ao menos 1 bloco'}
          onClick={() => toggleWidget(widgetId)}
        >
          <X size={14} />
        </button>
      </div>
    );
  };

  return (
    <div className={`compact-dashboard ${editing ? 'is-editing' : ''}`}>
      <section className="compact-header-bar" aria-label="Cabeçalho do Modo Compacto">
        <div className="compact-header-copy">
          <div className="compact-live-badge">
            <span className="compact-live-dot" aria-hidden="true" />
            <Minimize2 size={12} />
            <span>MODO COMPACTO ATIVO</span>
          </div>
          <h2>Seu painel sob medida · @{username}</h2>
          <p>
            Exibindo <strong>{prefs.widgets.length}</strong> {prefs.widgets.length === 1 ? 'bloco' : 'blocos'} e{' '}
            <strong>{pinnedResources.length}</strong> {pinnedResources.length === 1 ? 'atalho' : 'atalhos'}. Tudo atualiza na hora.
          </p>
        </div>

        <div className="compact-header-actions">
          <button
            type="button"
            className={`button small ${editing ? 'primary' : ''}`}
            aria-expanded={editing}
            onClick={() => setEditing(v => !v)}
          >
            {editing ? <Check size={14} /> : <SlidersHorizontal size={14} />}
            <span>{editing ? 'Concluir edição' : 'Adicionar / remover'}</span>
          </button>
          <button type="button" className="button small" onClick={onOpenMenu}>
            <Compass size={14} />
            <span>Onde fica tudo</span>
          </button>
          <button
            type="button"
            className="button small compact-exit-btn"
            onClick={onExitCompact}
          >
            <Maximize2 size={14} />
            <span>Sair do Compacto</span>
          </button>
        </div>
      </section>

      {editing && (
        <section className="panel compact-inline-editor" aria-label="Editor ao vivo do Modo Compacto">
          <div className="compact-editor-head">
            <div>
              <span className="eyebrow">
                <Sparkles size={13} /> EDIÇÃO AO VIVO · ATUALIZA NA HORA
              </span>
              <h3>Monte sua tela sem sair do Modo Compacto</h3>
            </div>
            <button type="button" className="button small primary" onClick={() => setEditing(false)}>
              <Check size={14} />
              <span>Concluir</span>
            </button>
          </div>

          <div className="compact-editor-presets">
            <span className="compact-editor-label">Modelos rápidos (1 toque)</span>
            <ScrollStrip trackClassName="compact-preset-strip" role="group" ariaLabel="Modelos prontos do Modo Compacto">
              {COMPACT_PRESETS.map(preset => (
                <button
                  type="button"
                  key={preset.id}
                  className="compact-preset-chip"
                  onClick={() =>
                    onChangePrefs({
                      compactMode: true,
                      widgets: [...preset.widgets],
                      shortcuts: [...preset.shortcuts],
                    })
                  }
                >
                  <strong>{preset.label}</strong>
                  <small>{preset.description}</small>
                </button>
              ))}
            </ScrollStrip>
          </div>

          <div className="segmented compact-seg compact-editor-tabs" role="tablist" aria-label="Tipo de item para adicionar ou remover">
            <button
              type="button"
              role="tab"
              aria-selected={editorTab === 'widgets'}
              className={editorTab === 'widgets' ? 'selected' : ''}
              onClick={() => setEditorTab('widgets')}
            >
              <LayoutGrid size={14} />
              <span>Blocos ({prefs.widgets.length}/{COMPACT_WIDGETS.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={editorTab === 'shortcuts'}
              className={editorTab === 'shortcuts' ? 'selected' : ''}
              onClick={() => setEditorTab('shortcuts')}
            >
              <Pin size={14} />
              <span>Atalhos ({prefs.shortcuts.length}/{APP_RESOURCES.length})</span>
            </button>
          </div>

          {editorTab === 'widgets' ? (
            <div className="compact-toggle-grid">
              {COMPACT_WIDGETS.map(w => {
                const active = prefs.widgets.includes(w.id);
                const locked = active && prefs.widgets.length <= 1;
                return (
                  <button
                    type="button"
                    key={w.id}
                    className={`compact-toggle-card ${active ? 'is-on' : ''}`}
                    aria-pressed={active}
                    disabled={locked}
                    onClick={() => toggleWidget(w.id)}
                  >
                    <span className="compact-toggle-state" aria-hidden="true">
                      {active ? <Check size={14} /> : <Plus size={14} />}
                    </span>
                    <span className="compact-toggle-copy">
                      <strong>{w.label}</strong>
                      <small>{w.description}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="compact-shortcuts-picker">
              <ScrollStrip trackClassName="compact-cat-strip" role="tablist" ariaLabel="Categorias de atalhos">
                {(Object.keys(RESOURCE_CATEGORIES) as ResourceCategory[]).map(cat => (
                  <button
                    type="button"
                    role="tab"
                    key={cat}
                    aria-selected={shortcutCat === cat}
                    className={`year-pill ${shortcutCat === cat ? 'active' : ''}`}
                    onClick={() => setShortcutCat(cat)}
                  >
                    {RESOURCE_CATEGORIES[cat].label}
                  </button>
                ))}
              </ScrollStrip>
              <div className="compact-toggle-grid">
                {APP_RESOURCES.filter(r => r.category === shortcutCat).map(r => {
                  const active = prefs.shortcuts.includes(r.id);
                  return (
                    <button
                      type="button"
                      key={r.id}
                      className={`compact-toggle-card ${active ? 'is-on' : ''}`}
                      aria-pressed={active}
                      onClick={() => toggleShortcut(r.id)}
                    >
                      <span className="compact-toggle-state" aria-hidden="true">
                        {active ? <Check size={14} /> : <Plus size={14} />}
                      </span>
                      <span className="compact-toggle-copy">
                        <strong className="compact-toggle-title-row">
                          <ResourceIcon id={r.id} size={14} />
                          <span>{r.label}</span>
                        </strong>
                        <small>{r.location}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="compact-widgets-stack">
        {prefs.widgets.map((widgetId, widgetIdx) => {
          if (widgetId === 'shortcuts') {
            return (
              <section key={widgetId} className="panel compact-panel" aria-label="Seus atalhos diretos">
                <div className="compact-panel-head">
                  <div>
                    <span className="eyebrow">ACESSO DIRETO</span>
                    <h3>Meus recursos escolhidos</h3>
                  </div>
                  <div className="compact-panel-head-right">
                    {!editing && (
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => {
                          setEditorTab('shortcuts');
                          setEditing(true);
                        }}
                      >
                        + Editar atalhos
                      </button>
                    )}
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
                </div>
                <div className="compact-shortcut-grid">
                  {pinnedResources.map(res => (
                    <div key={res.id} className={`compact-shortcut-wrap tone-${res.tone}`}>
                      <button
                        type="button"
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
                        {!editing && <ArrowUpRight size={14} className="compact-shortcut-arrow" />}
                      </button>
                      {editing && (
                        <button
                          type="button"
                          className="compact-shortcut-remove"
                          aria-label={`Remover atalho ${res.shortLabel}`}
                          title="Remover atalho"
                          onClick={() => toggleShortcut(res.id)}
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    className="compact-shortcut-tile is-add"
                    onClick={() => {
                      setEditorTab('shortcuts');
                      setEditing(true);
                    }}
                  >
                    <span className="compact-shortcut-icon">
                      <Plus size={19} />
                    </span>
                    <span className="compact-shortcut-copy">
                      <strong>Adicionar recurso</strong>
                      <small>Escolha e atualize na hora</small>
                    </span>
                  </button>
                </div>
              </section>
            );
          }

          if (widgetId === 'leader') {
            return (
              <section key={widgetId} className="panel compact-panel compact-leader-card" aria-label="Líder da semana">
                {editing && (
                  <div className="compact-panel-head compact-edit-strip">
                    <span className="eyebrow">BLOCO · LÍDER DA SEMANA (#1)</span>
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
                )}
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
                {editing && (
                  <div className="compact-panel-head compact-edit-strip full-width">
                    <span className="eyebrow">BLOCO · RECAP & HALL DA FAMA</span>
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
                )}
                <div className="compact-recap-copy">
                  <span className="eyebrow">
                    <Sparkles size={13} /> RECAP & HALL DA FAMA
                  </span>
                  <h3>Sua retrospectiva e suas lendas</h3>
                  <p>
                    {cachedCount > 0
                      ? `${number(totalScrobbles)} reproduções salvas${latestYear ? ` · Recap ${latestYear} pronto` : ''} · Stories, Top 100 e Hall da Fama.`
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
              <div key={widgetId} className="compact-stats-block">
                {editing && (
                  <div className="compact-panel-head compact-edit-strip">
                    <span className="eyebrow">BLOCO · RESUMO EM NÚMEROS</span>
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
                )}
                <div className="stat-grid compact-stat-grid">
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
                  <div className="compact-panel-head-right">
                    <button
                      type="button"
                      className="button small"
                      onClick={() => onOpenResource('charts-weekly')}
                    >
                      <span>Top 100</span>
                      <ArrowRight size={14} />
                    </button>
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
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
                  <div className="compact-panel-head-right">
                    {!editing && <Users size={17} />}
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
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
                  <div className="compact-panel-head-right">
                    {!editing && <span className="muted small-text">Toque em uma barra</span>}
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
                </div>
                <ScrollStrip
                  className="pulse-bars-wrap"
                  trackClassName="pulse-bars"
                  role="list"
                  ariaLabel="Atividade nas últimas semanas"
                  initialAlign="end"
                >
                  {pulseWeeks.map(w => {
                    const pct = w.status === 'loaded' ? Math.max(8, Math.round((w.plays / maxPulsePlays) * 100)) : 6;
                    const isSel = w.id === selected?.id;
                    return (
                      <button
                        type="button"
                        key={w.id}
                        className={`pulse-col ${isSel ? 'active' : ''} ${w.status === 'missing' ? 'missing' : ''}`}
                        onClick={() => onSelectWeek(w.id)}
                        title={`Sem. ${w.number} (${w.label}): ${w.status === 'loaded' ? `${w.plays} ${w.plays === 1 ? 'play' : 'plays'}` : 'não baixada'}`}
                      >
                        <span className="pulse-bar" style={{ height: `${pct}%` }} />
                        <small>{formatDateBR(w.id)}</small>
                      </button>
                    );
                  })}
                </ScrollStrip>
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
                  <div className="compact-panel-head-right">
                    <button
                      type="button"
                      className="button small"
                      onClick={() => onSendToStudio(chartItems.map(i => i.id))}
                    >
                      <Film size={14} />
                      <span>Animar</span>
                    </button>
                    {renderEditControls(widgetId, widgetIdx)}
                  </div>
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
