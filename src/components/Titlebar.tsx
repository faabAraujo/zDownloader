import { useEffect, useState } from 'react';
import { Copy, Download, Minus, Square, X } from './icons/solarIcons';
import { isTauri } from '../lib/bridge';

interface TitlebarProps {
  hasUpdate?: boolean;
  updateVersion?: string | null;
  onOpenUpdate?: () => void;
}

export function Titlebar({ hasUpdate, updateVersion, onOpenUpdate }: TitlebarProps) {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    let alive = true;

    (async () => {
      try {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        const win = getCurrentWindow();
        const isMax = await win.isMaximized();
        if (alive) setMaximized(isMax);

        unlisten = await win.onResized(async () => {
          try {
            const next = await win.isMaximized();
            if (alive) setMaximized(next);
          } catch {
            // ignore
          }
        });
      } catch {
        // ignore in web preview
      }
    })();

    return () => {
      alive = false;
      unlisten?.();
    };
  }, []);

  const handleDrag = async (e: React.MouseEvent) => {
    if (!isTauri() || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().startDragging();
    } catch {
      // ignore
    }
  };

  const handleDoubleClick = async (e: React.MouseEvent) => {
    if (!isTauri()) return;
    if ((e.target as HTMLElement).closest('button')) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().toggleMaximize();
    } catch {
      // ignore
    }
  };

  const handleMinimize = async () => {
    if (!isTauri()) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().minimize();
    } catch {
      // ignore
    }
  };

  const handleMaximize = async () => {
    if (!isTauri()) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().toggleMaximize();
    } catch {
      // ignore
    }
  };

  const handleClose = async () => {
    if (!isTauri()) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().close();
    } catch {
      // ignore
    }
  };

  return (
    <header
      className="z-titlebar"
      onMouseDown={handleDrag}
      onDoubleClick={handleDoubleClick}
    >
      <div className="z-titlebar-drag" />

      <div className="z-titlebar-controls">
        {hasUpdate && updateVersion && onOpenUpdate && (
          <button
            type="button"
            className="z-titlebar-update-pill"
            onClick={onOpenUpdate}
            title={`Nova versão v${updateVersion} disponível — clique para atualizar`}
          >
            <span className="z-titlebar-update-dot" />
            <Download size={12} />
            <span>v{updateVersion}</span>
          </button>
        )}

        <button
          type="button"
          className="z-win-btn"
          onClick={handleMinimize}
          title="Minimizar"
          aria-label="Minimizar"
        >
          <Minus size={16} />
        </button>

        <button
          type="button"
          className="z-win-btn"
          onClick={handleMaximize}
          title={maximized ? 'Restaurar' : 'Maximizar'}
          aria-label={maximized ? 'Restaurar' : 'Maximizar'}
        >
          {maximized ? <Copy size={14} /> : <Square size={14} />}
        </button>

        <button
          type="button"
          className="z-win-btn close"
          onClick={handleClose}
          title="Fechar"
          aria-label="Fechar"
        >
          <X size={16} />
        </button>
      </div>
    </header>
  );
}
