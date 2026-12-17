import { Compass, Minimize2, SlidersHorizontal } from 'lucide-react';
import { RESOURCE_BY_ID, type ResourceId, type WorkspacePrefs } from '../lib/workspacePrefs';
import { ResourceIcon } from './ResourceIcon';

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
    <div className="quick-access" aria-label="Barra de acesso rápido e Modo Compacto">
      <button
        type="button"
        className="qa-finder"
        onClick={onOpenMenu}
        title="Abrir menu de recursos (Onde fica cada coisa · Ctrl/⌘+K)"
      >
        <Compass size={15} />
        <span>Onde fica tudo</span>
      </button>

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

      <div className="qa-right">
        <button
          type="button"
          className={`qa-compact-toggle ${prefs.compactMode ? 'is-active' : ''}`}
          aria-pressed={prefs.compactMode}
          onClick={onToggleCompact}
          title={prefs.compactMode ? 'Sair do Modo Compacto' : 'Ativar Modo Compacto'}
        >
          <Minimize2 size={14} />
          <span>{prefs.compactMode ? 'Compacto ativo' : 'Modo compacto'}</span>
        </button>
        <button
          type="button"
          className="qa-edit"
          aria-label="Personalizar atalhos e Modo Compacto"
          title="Personalizar atalhos e Modo Compacto"
          onClick={onOpenCustomizer}
        >
          <SlidersHorizontal size={15} />
          <span>Editar</span>
        </button>
      </div>
    </div>
  );
}
