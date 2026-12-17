import { Compass, Maximize2, Minimize2, SlidersHorizontal } from 'lucide-react';
import { RESOURCE_BY_ID, type ResourceId, type WorkspacePrefs } from '../lib/workspacePrefs';
import { ResourceIcon } from './ResourceIcon';
import { ScrollStrip } from './ScrollStrip';

export type QuickTarget = ResourceId;

export function QuickAccess({
  prefs,
  onOpen,
  onOpenMenu,
  onOpenCustomizer,
  onToggleCompact,
}: {
  prefs: WorkspacePrefs;
  onOpen: (target: ResourceId) => void;
  onOpenMenu: () => void;
  onOpenCustomizer: () => void;
  onToggleCompact: () => void;
}) {
  const pinned = prefs.shortcuts
    .map(id => RESOURCE_BY_ID.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  return (
    <div className={`quick-access ${prefs.compactMode ? 'is-compact-active' : ''}`} aria-label="Barra de acesso rápido e Modo Compacto">
      <ScrollStrip className="qa-strip" trackClassName="qa-track" ariaLabel="Atalhos rápidos">
        <button
          type="button"
          className="qa-finder"
          onClick={onOpenMenu}
          title="Abrir menu de recursos (Onde fica cada coisa · Ctrl/⌘+K)"
        >
          <Compass size={15} />
          <span>Onde fica tudo</span>
        </button>

        <button
          type="button"
          className={`qa-compact-toggle ${prefs.compactMode ? 'is-active' : ''}`}
          aria-pressed={prefs.compactMode}
          onClick={onToggleCompact}
          title={prefs.compactMode ? 'Desativar Modo Compacto e voltar ao completo' : 'Ativar Modo Compacto agora'}
        >
          {prefs.compactMode ? (
            <>
              <span className="qa-live-dot" aria-hidden="true" />
              <Maximize2 size={13} />
              <span>Sair do Compacto</span>
            </>
          ) : (
            <>
              <Minimize2 size={14} />
              <span>Modo compacto</span>
            </>
          )}
        </button>

        <span className="qa-divider" aria-hidden="true" />

        {pinned.map(res => (
          <button
            type="button"
            key={res.id}
            className={`qa-pin tone-${res.tone}`}
            onClick={() => onOpen(res.id)}
            title={`${res.label} (${res.location})`}
          >
            <ResourceIcon id={res.id} size={15} />
            <span>{res.shortLabel}</span>
          </button>
        ))}

        <button
          type="button"
          className="qa-edit"
          aria-label="Personalizar atalhos e Modo Compacto"
          title="Personalizar atalhos e Modo Compacto"
          onClick={onOpenCustomizer}
        >
          <SlidersHorizontal size={14} />
          <span>Editar</span>
        </button>
      </ScrollStrip>
    </div>
  );
}
