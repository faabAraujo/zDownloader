import { useLayoutEffect, useRef, useState } from 'react';
import {
  Clock,
  FolderOpen,
  Layers,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  Sun,
  Zap,
} from './icons/solarIcons';
import type { AppSettings, EngineStatus, NavTab } from '../types';
import { useSlidingIndicator } from '../lib/useSlidingIndicator';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeCount: number;
  historyCount: number;
  hasUpdate?: boolean;
  engine: EngineStatus | null;
  settings: AppSettings | null;
  theme: 'monolito-noir' | 'monolito-claro';
  onToggleTheme: () => void;
  onOpenDownloadsDir: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  activeCount,
  historyCount,
  hasUpdate,
  engine,
  theme,
  onToggleTheme,
  onOpenDownloadsDir,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const prevFootRectsRef = useRef<Map<string, DOMRect>>(new Map());

  const indicatorRef = useSlidingIndicator({
    containerRef: navRef,
    activeSelector: '.z-nav-item.active',
    activeKey: activeTab,
    layoutKey: collapsed ? 'rail' : 'expanded',
  });

  const handleToggleCollapse = () => {
    const foot = footRef.current;
    if (foot) {
      const map = new Map<string, DOMRect>();
      foot.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((el) => {
        const id = el.dataset.flipId;
        if (id) map.set(id, el.getBoundingClientRect());
      });
      prevFootRectsRef.current = map;
    }
    setCollapsed((c) => !c);
  };

  useLayoutEffect(() => {
    const foot = footRef.current;
    const prevMap = prevFootRectsRef.current;
    if (!foot || prevMap.size === 0) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      foot.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((el) => {
        const id = el.dataset.flipId;
        if (!id) return;
        const prev = prevMap.get(id);
        if (!prev) return;
        const next = el.getBoundingClientRect();
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          el.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: 'translate3d(0, 0, 0)' },
            ],
            {
              duration: 280,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }
          );
        }
      });
    }
    prevFootRectsRef.current = new Map();
  }, [collapsed]);

  return (
    <aside className={`z-sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div>
        <div className="z-sidebar-top">
          <button
            type="button"
            className="z-brand"
            onClick={() => onSelectTab('capture')}
            title="zDownloader"
          >
            <div className="z-brand-icon" aria-hidden="true">
              <Zap size={17} weight="BoldDuotone" />
            </div>
            {!collapsed && <span className="z-brand-name">zDownloader</span>}
          </button>

          <button
            type="button"
            className="z-icon-btn"
            onClick={handleToggleCollapse}
            title={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {!collapsed && <div className="z-section-label">Menu</div>}

        <nav className="z-nav" ref={navRef} aria-label="Navegação principal">
          <span className="z-nav-indicator" ref={indicatorRef} aria-hidden="true" />

          <button
            type="button"
            className={`z-nav-item ${activeTab === 'capture' ? 'active' : ''}`}
            onClick={() => onSelectTab('capture')}
            title="Início"
          >
            <span className="z-nav-left">
              <Zap size={17} weight="BoldDuotone" />
              {!collapsed && 'Início'}
            </span>
          </button>

          <button
            type="button"
            className={`z-nav-item ${activeTab === 'queue' ? 'active' : ''}`}
            onClick={() => onSelectTab('queue')}
            title="Fila"
          >
            <span className="z-nav-left">
              <Layers size={17} weight="BoldDuotone" />
              {!collapsed && 'Fila'}
            </span>
            {!collapsed && activeCount > 0 && (
              <span className="z-nav-badge mono t-badge-pop">{activeCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`z-nav-item ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => onSelectTab('history')}
            title="Histórico"
          >
            <span className="z-nav-left">
              <Clock size={17} weight="BoldDuotone" />
              {!collapsed && 'Histórico'}
            </span>
            {!collapsed && historyCount > 0 && (
              <span className="z-nav-count mono">{historyCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`z-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => onSelectTab('settings')}
            title="Ajustes"
          >
            <span className="z-nav-left">
              <SlidersHorizontal size={17} weight="BoldDuotone" />
              {!collapsed && 'Ajustes'}
            </span>
            {!collapsed && hasUpdate && (
              <span className="z-nav-badge t-badge-pop">Nova</span>
            )}
          </button>
        </nav>
      </div>

      <div className="z-sidebar-foot" ref={footRef}>
        <button
          type="button"
          className="z-engine-btn"
          data-flip-id="engine"
          onClick={() => onSelectTab('settings')}
          title={engine?.ready ? `yt-dlp ${engine.ytDlpVersion ?? ''} · FFmpeg pronto` : 'Instalar motor'}
        >
          <Zap
            size={16}
            weight="BoldDuotone"
            style={{ color: engine?.ready ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }}
          />
          {!collapsed && (
            <span>{engine?.ready ? 'Motor pronto' : 'Instalar motor'}</span>
          )}
        </button>

        <div className="z-foot-actions">
          <button
            type="button"
            className="z-icon-btn"
            data-flip-id="folder"
            onClick={onOpenDownloadsDir}
            title="Abrir pasta de downloads"
            aria-label="Abrir pasta de downloads"
          >
            <FolderOpen size={17} weight="BoldDuotone" />
          </button>
          <button
            type="button"
            className="z-icon-btn"
            data-flip-id="theme"
            onClick={onToggleTheme}
            title={theme === 'monolito-noir' ? 'Monólito Claro' : 'Monólito Noir'}
            aria-label="Alternar tema"
          >
            {theme === 'monolito-noir' ? (
              <Sun size={18} weight="BoldDuotone" />
            ) : (
              <Moon size={18} weight="BoldDuotone" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
