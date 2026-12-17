import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Compass,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pin,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  APP_RESOURCES,
  COMPACT_PRESETS,
  COMPACT_WIDGETS,
  moveItem,
  RESOURCE_BY_ID,
  RESOURCE_CATEGORIES,
  searchResources,
  type CompactWidgetId,
  type ResourceCategory,
  type ResourceId,
  type WorkspacePrefs,
} from '../lib/workspacePrefs';
import { ResourceIcon } from './ResourceIcon';
import { ScrollStrip } from './ScrollStrip';
import { Modal } from './UI';

export interface PageNavEntry {
  id: string;
  label: string;
  shortLabel: string;
}

export function ResourceMenuModal({
  currentPage,
  pages,
  prefs,
  onNavigatePage,
  onOpenResource,
  onToggleCompact,
  onToggleShortcut,
  onOpenCustomizer,
  onClose,
}: {
  currentPage: string;
  pages: ReadonlyArray<PageNavEntry>;
  prefs: WorkspacePrefs;
  onNavigatePage: (pageId: string) => void;
  onOpenResource: (id: ResourceId) => void;
  onToggleCompact: (next: boolean) => void;
  onToggleShortcut: (id: ResourceId) => void;
  onOpenCustomizer: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ResourceCategory | 'all'>('all');

  const results = useMemo(() => searchResources(query, category), [query, category]);
  const grouped = useMemo(() => {
    const order: ResourceCategory[] = ['recap', 'charts', 'creative', 'library'];
    return order
      .map(cat => ({ cat, items: results.filter(r => r.category === cat) }))
      .filter(g => g.items.length > 0);
  }, [results]);

  return (
    <Modal
      title="Menu & Onde fica cada coisa"
      subtitle="Encontre qualquer recurso em segundos, veja exatamente onde ele fica e fixe no seu Modo Compacto."
      onClose={onClose}
      wide
      className="resource-menu-dialog"
    >
      <div className="resource-menu">
        <div className={`resource-menu-compact-bar ${prefs.compactMode ? 'is-active' : ''}`}>
          <div className="resource-compact-info">
            <Minimize2 size={18} />
            <div>
              <strong>
                {prefs.compactMode ? 'Modo Compacto ativo' : 'Modo Compacto (Foco)'}
              </strong>
              <small>
                {prefs.compactMode
                  ? 'Sua tela inicial está limpa só com seus blocos e atalhos escolhidos.'
                  : 'Ativa na hora sem recarregar e abre seu painel limpo só com o que você usa.'}
              </small>
            </div>
          </div>
          <div className="resource-compact-controls">
            <button
              type="button"
              className={`button small ${prefs.compactMode ? 'compact-exit-btn' : 'primary'}`}
              onClick={() => onToggleCompact(!prefs.compactMode)}
            >
              {prefs.compactMode ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
              <span>{prefs.compactMode ? 'Sair do Compacto' : 'Ativar agora'}</span>
            </button>
            <button
              type="button"
              className="button small"
              onClick={() => {
                onClose();
                onOpenCustomizer();
              }}
            >
              <SlidersHorizontal size={14} />
              <span>Personalizar</span>
            </button>
          </div>
        </div>

        <ScrollStrip className="resource-pages-strip-wrap" trackClassName="resource-pages-strip" ariaLabel="Páginas principais do aplicativo">
          {pages.map(p => (
            <button
              type="button"
              key={p.id}
              className={`resource-page-pill ${currentPage === p.id ? 'active' : ''}`}
              onClick={() => {
                onClose();
                onNavigatePage(p.id);
              }}
            >
              <span>{p.label}</span>
              <ArrowUpRight size={13} />
            </button>
          ))}
        </ScrollStrip>

        <div className="resource-search-row">
          <div className="search-field">
            <Search size={17} />
            <input
              aria-label="Buscar recurso no aplicativo"
              placeholder="Buscar recurso (Recap, Grammy…)"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="icon-button" aria-label="Limpar busca" onClick={() => setQuery('')}>
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <ScrollStrip className="resource-cat-strip-wrap" trackClassName="resource-cat-pills" role="group" ariaLabel="Filtrar por categoria">
          <button
            type="button"
            className={`year-pill ${category === 'all' ? 'active' : ''}`}
            onClick={() => setCategory('all')}
          >
            Todos ({APP_RESOURCES.length})
          </button>
          {(Object.keys(RESOURCE_CATEGORIES) as ResourceCategory[]).map(cat => (
            <button
              type="button"
              key={cat}
              className={`year-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {RESOURCE_CATEGORIES[cat].label}
            </button>
          ))}
        </ScrollStrip>

        {grouped.length ? (
          <div className="resource-groups">
            {grouped.map(({ cat, items }) => (
              <section key={cat} className="resource-group">
                <header>
                  <h3>{RESOURCE_CATEGORIES[cat].label}</h3>
                  <small>{RESOURCE_CATEGORIES[cat].subtitle}</small>
                </header>
                <div className="resource-grid">
                  {items.map(res => {
                    const pinned = prefs.shortcuts.includes(res.id);
                    return (
                      <div key={res.id} className={`resource-item tone-${res.tone}`}>
                        <button
                          type="button"
                          className="resource-item-open"
                          onClick={() => {
                            onClose();
                            onOpenResource(res.id);
                          }}
                        >
                          <span className="resource-item-icon">
                            <ResourceIcon id={res.id} size={18} />
                          </span>
                          <div className="resource-item-copy">
                            <div className="resource-item-top">
                              <strong>{res.label}</strong>
                              <span className="resource-location">{res.location}</span>
                            </div>
                            <p>{res.description}</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          className={`resource-pin-btn ${pinned ? 'is-pinned' : ''}`}
                          aria-pressed={pinned}
                          aria-label={pinned ? `Remover ${res.label} do Modo Compacto` : `Fixar ${res.label} no Modo Compacto`}
                          title={pinned ? 'Fixado no Modo Compacto e barra rápida' : 'Fixar no Modo Compacto'}
                          onClick={() => onToggleShortcut(res.id)}
                        >
                          <Pin size={14} />
                          <span>{pinned ? 'Fixado' : 'Fixar'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="resource-empty">
            <Compass size={32} />
            <p>Nenhum recurso encontrado para “{query}”.</p>
            <button
              type="button"
              className="button small"
              onClick={() => {
                setQuery('');
                setCategory('all');
              }}
            >
              Mostrar todos os recursos
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function CompactCustomizerModal({
  prefs,
  onChange,
  onClose,
}: {
  prefs: WorkspacePrefs;
  onChange: (next: WorkspacePrefs) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'widgets' | 'shortcuts'>('shortcuts');

  const toggleWidget = (id: CompactWidgetId) => {
    const exists = prefs.widgets.includes(id);
    if (exists && prefs.widgets.length <= 1) return; // keep at least one block visible
    const widgets = exists ? prefs.widgets.filter(w => w !== id) : [...prefs.widgets, id];
    onChange({ ...prefs, widgets });
  };

  const toggleShortcut = (id: ResourceId) => {
    const exists = prefs.shortcuts.includes(id);
    const shortcuts = exists ? prefs.shortcuts.filter(s => s !== id) : [...prefs.shortcuts, id];
    onChange({ ...prefs, shortcuts });
  };

  return (
    <Modal
      title="Personalizar Modo Compacto"
      subtitle="Escolha exatamente quais blocos e atalhos aparecem no seu painel focado e na barra rápida."
      onClose={onClose}
      wide
      className="customizer-dialog"
    >
      <div className="compact-customizer">
        <label className="switch-row customizer-master">
          <span>
            <strong>Usar Modo Compacto</strong>
            <small>Deixa o início enxuto com seus itens escolhidos e reduz banners decorativos nas demais telas.</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs.compactMode}
            onChange={e => onChange({ ...prefs, compactMode: e.target.checked })}
          />
        </label>

        <section className="customizer-presets" aria-label="Modelos prontos">
          <span className="eyebrow">
            <Sparkles size={13} /> MODELOS PRONTOS (1 CLIQUE)
          </span>
          <ScrollStrip trackClassName="compact-preset-strip" role="group" ariaLabel="Modelos prontos do Modo Compacto">
            {COMPACT_PRESETS.map(preset => (
              <button
                type="button"
                key={preset.id}
                className="compact-preset-chip"
                onClick={() =>
                  onChange({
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
        </section>

        <div className="segmented compact-seg customizer-tabs" role="tablist" aria-label="O que personalizar">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'shortcuts'}
            className={tab === 'shortcuts' ? 'selected' : ''}
            onClick={() => setTab('shortcuts')}
          >
            <Pin size={14} />
            <span>Atalhos diretos ({prefs.shortcuts.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'widgets'}
            className={tab === 'widgets' ? 'selected' : ''}
            onClick={() => setTab('widgets')}
          >
            <LayoutGrid size={14} />
            <span>Blocos do painel ({prefs.widgets.length})</span>
          </button>
        </div>

        {tab === 'shortcuts' ? (
          <div className="customizer-section">
            {prefs.shortcuts.length > 0 && (
              <div className="customizer-order-box">
                <span className="eyebrow">ORDEM DOS SEUS ATALHOS FIXADOS</span>
                <ul className="order-list">
                  {prefs.shortcuts.map((id, idx) => {
                    const meta = RESOURCE_BY_ID.get(id);
                    if (!meta) return null;
                    return (
                      <li key={id}>
                        <span className="order-item-label">
                          <ResourceIcon id={id} size={15} />
                          <strong>{meta.label}</strong>
                          <small>{meta.location}</small>
                        </span>
                        <div className="order-actions">
                          <button
                            type="button"
                            className="icon-button"
                            disabled={idx === 0}
                            aria-label={`Mover ${meta.label} para cima`}
                            onClick={() => onChange({ ...prefs, shortcuts: moveItem(prefs.shortcuts, idx, -1) })}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            disabled={idx === prefs.shortcuts.length - 1}
                            aria-label={`Mover ${meta.label} para baixo`}
                            onClick={() => onChange({ ...prefs, shortcuts: moveItem(prefs.shortcuts, idx, 1) })}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`Remover ${meta.label}`}
                            onClick={() => toggleShortcut(id)}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="customizer-catalog">
              {(Object.keys(RESOURCE_CATEGORIES) as ResourceCategory[]).map(cat => (
                <div key={cat} className="customizer-cat-group">
                  <h4>{RESOURCE_CATEGORIES[cat].label}</h4>
                  <div className="customizer-switches">
                    {APP_RESOURCES.filter(r => r.category === cat).map(r => {
                      const active = prefs.shortcuts.includes(r.id);
                      return (
                        <label key={r.id} className={`switch-row ${active ? 'is-on' : ''}`}>
                          <span>
                            <span className="switch-title-inline">
                              <ResourceIcon id={r.id} size={16} /> {r.label}
                            </span>
                            <small>{r.location} · {r.description}</small>
                          </span>
                          <input
                            type="checkbox"
                            role="switch"
                            checked={active}
                            onChange={() => toggleShortcut(r.id)}
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="customizer-section">
            <p className="note">
              Escolha quais seções aparecem na sua tela inicial do Modo Compacto e ajuste a ordem em que prefere vê-las.
            </p>
            <div className="customizer-order-box">
              <span className="eyebrow">ORDEM ATIVA NO PAINEL COMPACTO</span>
              <ul className="order-list">
                {prefs.widgets.map((id, idx) => {
                  const meta = COMPACT_WIDGETS.find(w => w.id === id);
                  if (!meta) return null;
                  return (
                    <li key={id}>
                      <span className="order-item-label">
                        <strong>{meta.label}</strong>
                        <small>{meta.description}</small>
                      </span>
                      <div className="order-actions">
                        <button
                          type="button"
                          className="icon-button"
                          disabled={idx === 0}
                          aria-label={`Mover ${meta.label} para cima`}
                          onClick={() => onChange({ ...prefs, widgets: moveItem(prefs.widgets, idx, -1) })}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          disabled={idx === prefs.widgets.length - 1}
                          aria-label={`Mover ${meta.label} para baixo`}
                          onClick={() => onChange({ ...prefs, widgets: moveItem(prefs.widgets, idx, 1) })}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="customizer-switches">
              {COMPACT_WIDGETS.map(w => {
                const active = prefs.widgets.includes(w.id);
                const onlyOneLeft = active && prefs.widgets.length <= 1;
                return (
                  <label key={w.id} className={`switch-row ${active ? 'is-on' : ''}`}>
                    <span>
                      <strong>{w.label}</strong>
                      <small>{w.description}</small>
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      disabled={onlyOneLeft}
                      checked={active}
                      onChange={() => toggleWidget(w.id)}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="customizer-footer">
          <button type="button" className="button primary" onClick={onClose}>
            <Check size={16} />
            <span>Pronto, aplicar</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
