import { useSyncExternalStore } from 'react';
import { CheckCircle2, Disc3, Music2, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  dismissUpdatedToast,
  getAppUpdateState,
  subscribeAppUpdate,
  triggerAppUpdateNow,
} from '../lib/appUpdater';

export function AppUpdateOverlay() {
  const update = useSyncExternalStore(subscribeAppUpdate, getAppUpdateState, getAppUpdateState);

  if (update.phase === 'idle') return null;

  if (update.phase === 'updating') {
    const showVersionArrow =
      update.targetVersion && update.targetVersion !== update.currentVersion;

    return (
      <div
        className="app-update-overlay"
        role="alertdialog"
        aria-modal="true"
        aria-live="assertive"
        aria-labelledby="app-update-heading"
      >
        <div className="app-update-card">
          <div className="app-update-visual" aria-hidden="true">
            <span className="app-update-halo" />
            <div className="loading-record">
              <Disc3 size={72} strokeWidth={1.15} />
              <Music2 className="loading-note" size={20} />
            </div>
          </div>

          <div className="app-update-pill">
            <Sparkles size={13} />
            <span>
              {showVersionArrow
                ? `v${update.currentVersion} → v${update.targetVersion}`
                : update.targetVersion
                  ? `Nova versão v${update.targetVersion}`
                  : 'Nova atualização disponível'}
            </span>
          </div>

          <h2 id="app-update-heading">Atualizando o LastChart…</h2>
          <p>
            Aplicando novidades e melhorias para seus charts e músicas. Sua conta e seu histórico
            continuam 100% salvos.
          </p>

          <div className="loading-equalizer" aria-hidden="true">
            {[0, 1, 2, 3, 4].map(i => (
              <i key={i} style={{ animationDelay: `${i * -0.13}s` }} />
            ))}
          </div>

          <div
            className="app-update-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={update.progress}
            aria-label="Progresso da atualização"
          >
            <span style={{ width: `${Math.max(12, Math.min(100, update.progress))}%` }} />
          </div>

          <small className="app-update-step">{update.step || 'Preparando o palco para a nova versão…'}</small>
        </div>
      </div>
    );
  }

  if (update.phase === 'deferred') {
    return (
      <div className="app-update-banner" role="status" aria-live="polite">
        <Sparkles size={16} className="app-update-banner-icon" />
        <div className="app-update-banner-text">
          <strong>
            {update.targetVersion
              ? `Atualização v${update.targetVersion} pronta`
              : 'Nova atualização pronta'}
          </strong>
          <small>Será aplicada automaticamente assim que você concluir a gravação.</small>
        </div>
        <button
          type="button"
          className="button small primary"
          onClick={() => void triggerAppUpdateNow()}
        >
          <RefreshCw size={13} />
          <span>Atualizar agora</span>
        </button>
      </div>
    );
  }

  return (
    <div className="app-update-toast" role="status" aria-live="polite">
      <CheckCircle2 size={16} />
      <span>
        LastChart atualizado para <strong>v{update.targetVersion ?? update.currentVersion}</strong>
      </span>
      <button
        type="button"
        className="icon-button app-update-toast-close"
        aria-label="Fechar aviso de atualização"
        onClick={dismissUpdatedToast}
      >
        <X size={14} />
      </button>
    </div>
  );
}
