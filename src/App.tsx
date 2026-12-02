import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Clock,
  Layers,
  Plus,
  SlidersHorizontal,
  Trash2,
  Zap,
} from './components/icons/solarIcons';
import type {
  AppSettings,
  DownloadRequest,
  DownloadTask,
  EngineStatus,
  MediaInfo,
  NavTab,
  ToastItem,
} from './types';
import { bridge } from './lib/bridge';
import { useAppUpdater } from './lib/updater';
import { Sidebar } from './components/Sidebar';
import { Titlebar } from './components/Titlebar';
import { ActiveTransferPill } from './components/ActiveTransferPill';
import { UrlBar } from './components/UrlBar';
import { InspectorCard } from './components/InspectorCard';
import { QueueView } from './components/QueueView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { ToastStack } from './components/ToastStack';

type FamilyTheme = 'monolito-noir' | 'monolito-claro';
const THEME_STORAGE_KEY = 'zdownloader:theme';

function loadInitialTheme(): FamilyTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'monolito-claro' || saved === 'light') return 'monolito-claro';
  } catch {
    // ignore storage errors
  }
  return 'monolito-noir';
}

export function App() {
  const [theme, setTheme] = useState<FamilyTheme>(loadInitialTheme);
  const [tab, setTab] = useState<NavTab>('capture');
  const [url, setUrl] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [media, setMedia] = useState<MediaInfo | null>(null);

  const [tasks, setTasks] = useState<DownloadTask[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [engine, setEngine] = useState<EngineStatus | null>(null);
  const [engineUpdating, setEngineUpdating] = useState(false);
  const [bootstrapMsg, setBootstrapMsg] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const { updater, hasUpdate, checkForUpdates, installUpdate } = useAppUpdater();
  const workspaceRef = useRef<HTMLElement>(null);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const checkScroll = useCallback(() => {
    const el = workspaceRef.current;
    if (!el) return;
    const hasMore = el.scrollHeight - el.clientHeight > 20 && el.scrollTop + el.clientHeight < el.scrollHeight - 20;
    setCanScrollDown(hasMore);
  }, []);

  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;
    checkScroll();
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    const id = window.setTimeout(checkScroll, 120);
    return () => {
      ro.disconnect();
      window.clearTimeout(id);
    };
  }, [tab, media, inspecting, tasks.length, checkScroll]);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    let alive = true;
    Promise.all([
      bridge.getEngineStatus().catch(() => null),
      bridge.getSettings().catch(() => null),
      bridge.getTasks().catch(() => []),
    ]).then(([eng, set, tks]) => {
      if (!alive) return;
      if (eng) setEngine(eng);
      if (set) setSettings(set);
      if (tks) setTasks(tks);
    });

    const unsub = bridge.subscribeEvents((evt) => {
      if (evt.type === 'taskUpdated') {
        setTasks((prev) => {
          const exists = prev.some((t) => t.id === evt.payload.id);
          if (exists) {
            return prev.map((t) => (t.id === evt.payload.id ? evt.payload : t));
          }
          return [evt.payload, ...prev];
        });
      } else if (evt.type === 'taskRemoved') {
        setTasks((prev) => prev.filter((t) => t.id !== evt.payload.id));
      } else if (evt.type === 'engineBootstrap') {
        setBootstrapMsg(evt.payload.step);
      }
    });

    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const activeTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === 'queued' ||
          t.status === 'preparing' ||
          t.status === 'downloading' ||
          t.status === 'merging'
      ),
    [tasks]
  );

  const historyTasks = useMemo(
    () =>
      tasks.filter(
        (t) => t.status === 'completed' || t.status === 'error' || t.status === 'cancelled'
      ),
    [tasks]
  );

  const completedCount = useMemo(
    () => historyTasks.filter((t) => t.status === 'completed').length,
    [historyTasks]
  );

  const errorCount = useMemo(
    () => historyTasks.filter((t) => t.status === 'error').length,
    [historyTasks]
  );

  const handleInspect = async (overrideUrl?: string) => {
    const target = (overrideUrl ?? url).trim();
    if (!target) {
      setInspectError('Cole uma URL para analisar.');
      return;
    }
    setInspecting(true);
    setInspectError(null);
    setMedia(null);
    try {
      const info = await bridge.inspectUrl(target);
      setMedia(info);
      const updatedEngine = await bridge.getEngineStatus().catch(() => null);
      if (updatedEngine) setEngine(updatedEngine);
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : String(err));
    } finally {
      setInspecting(false);
    }
  };

  const handleStartDownload = async (req: DownloadRequest) => {
    try {
      await bridge.startDownload(req);
      pushToast(`Adicionado à fila: ${req.title}`, 'success');
      setTab('queue');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Erro ao iniciar download', 'error');
    }
  };

  const handleUpdateEngine = async () => {
    setEngineUpdating(true);
    setBootstrapMsg('Conectando ao GitHub Releases...');
    try {
      const status = await bridge.installOrUpdateEngine();
      setEngine(status);
      pushToast(`yt-dlp ${status.ytDlpVersion ?? ''} pronto!`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Falha ao atualizar yt-dlp', 'error');
    } finally {
      setEngineUpdating(false);
      setTimeout(() => setBootstrapMsg(null), 2500);
    }
  };

  return (
    <div className="z-app-frame">
      <Titlebar
        hasUpdate={hasUpdate}
        updateVersion={updater.info?.version ?? null}
        onOpenUpdate={() => setTab('settings')}
      />
      <div className="z-shell">
      <Sidebar
        activeTab={tab}
        onSelectTab={setTab}
        activeCount={activeTasks.length}
        historyCount={historyTasks.length}
        hasUpdate={hasUpdate}
        engine={engine}
        settings={settings}
        theme={theme}
        onToggleTheme={() =>
          setTheme((t) => (t === 'monolito-noir' ? 'monolito-claro' : 'monolito-noir'))
        }
        onOpenDownloadsDir={() => {
          if (settings?.outputDir) bridge.openPath(settings.outputDir);
        }}
      />

      <main className="z-workspace" ref={workspaceRef} onScroll={checkScroll}>
        {/* Top-to-Bottom Solar Horizon Glow on Home */}
        {tab === 'capture' && (
          <div className={`horizon-glow ${media || inspecting ? 'dimmed' : ''}`} aria-hidden="true">
            <div className="horizon-arc" />
            <div className="horizon-rim" />
          </div>
        )}

        {tab === 'capture' && (
          <div className={`home-stage ${media || inspecting ? 'has-media' : ''} t-view`}>
            <div className="home-center">
              {!media && !inspecting && (
                <div className="home-lockup">
                  <div className="home-bolt" aria-hidden="true">
                    <Zap size={26} weight="BoldDuotone" />
                  </div>
                  <h1 className="home-wordmark">zDownloader</h1>
                </div>
              )}

              <UrlBar
                url={url}
                onChangeUrl={setUrl}
                onInspect={handleInspect}
                onClear={() => {
                  setMedia(null);
                  setInspectError(null);
                }}
                hasResult={Boolean(media || inspectError)}
                loading={inspecting}
                error={inspectError}
              />

              {inspectError && (
                <div className="error-line t-view" role="alert">
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{inspectError}</span>
                </div>
              )}

              {!media && !inspecting && (
                <p className="home-hint">
                  YouTube · TikTok · Instagram · Facebook · X · Twitch · Playlists · +1.500 sites
                </p>
              )}
            </div>

            {inspecting && (
              <div className="z-panel t-view">
                <div className="inspector-hero">
                  <div className="t-skel-block" style={{ aspectRatio: '16 / 9', borderRadius: 16 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div className="t-skel-block" style={{ height: 24, width: '82%' }} />
                      <div className="t-skel-block" style={{ height: 16, width: '46%' }} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="t-skel-block" style={{ height: 38, width: 220, borderRadius: 999 }} />
                      <span style={{ fontSize: 13 }} className="t-shimmer">
                        {bootstrapMsg ?? 'Extraindo formatos, resoluções e legendas...'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="inspector-body">
                  <div className="quality-grid">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="t-skel-block"
                        style={{ height: 68, borderRadius: 16 }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {media && !inspecting && (
              <InspectorCard
                media={media}
                settings={settings}
                onStartDownload={handleStartDownload}
                onOpenSettings={() => setTab('settings')}
              />
            )}
          </div>
        )}

        {tab === 'queue' && (
          <div className="z-page t-view">
            <header className="view-header">
              <div className="view-header-lead">
                <div className="view-header-icon" aria-hidden="true">
                  <Layers size={24} weight="BoldDuotone" />
                </div>
                <div>
                  <h1 className="view-title">Fila de downloads</h1>
                  <p className="view-subtitle">
                    Acompanhe velocidade, faixa atual, progresso e mesclagem FFmpeg em tempo real.
                  </p>
                </div>
              </div>
              <div className="view-header-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setTab('capture')}
                >
                  <Plus size={14} />
                  Novo download
                </button>
              </div>
            </header>

            <QueueView
              tasks={tasks}
              onCancel={(id) => bridge.cancelTask(id)}
              onRemove={(id) => bridge.removeTask(id)}
              onOpenPath={(p) => bridge.openPath(p)}
            />
          </div>
        )}

        {tab === 'history' && (
          <div className="z-page t-view">
            <header className="view-header">
              <div className="view-header-lead">
                <div className="view-header-icon" aria-hidden="true">
                  <Clock size={24} weight="BoldDuotone" />
                </div>
                <div>
                  <h1 className="view-title">Histórico</h1>
                  <p className="view-subtitle">
                    Seus vídeos e áudios baixados com detalhes completos e acesso rápido à pasta.
                  </p>
                </div>
              </div>

              <div className="view-header-actions">
                <div className="z-stat-cluster">
                  <div className="z-stat-item">
                    <span className="z-stat-num mono">{historyTasks.length}</span>
                    <span className="z-stat-lbl">Total</span>
                  </div>
                  <div className="z-stat-item">
                    <span className="z-stat-num mono" style={{ color: 'var(--success)' }}>
                      {completedCount}
                    </span>
                    <span className="z-stat-lbl">Concluídos</span>
                  </div>
                  <div className="z-stat-item">
                    <span className="z-stat-num mono" style={{ color: errorCount > 0 ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {errorCount}
                    </span>
                    <span className="z-stat-lbl">Erros</span>
                  </div>
                </div>

                {historyTasks.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={async () => {
                      await bridge.clearCompleted();
                      setTasks(activeTasks);
                      pushToast('Histórico limpo', 'info');
                    }}
                  >
                    <Trash2 size={14} />
                    Limpar histórico
                  </button>
                )}
              </div>
            </header>

            <HistoryView
              tasks={historyTasks}
              onOpenPath={(p) => bridge.openPath(p)}
              onRemove={(id) => bridge.removeTask(id)}
              onReuseUrl={(u) => {
                setUrl(u);
                setTab('capture');
                handleInspect(u);
              }}
              onCopyUrl={async (u) => {
                try {
                  await navigator.clipboard.writeText(u);
                  pushToast('Link copiado', 'success');
                } catch {
                  pushToast('Não foi possível copiar o link', 'error');
                }
              }}
            />
          </div>
        )}

        {tab === 'settings' && settings && (
          <div className="z-page t-view">
            <header className="view-header">
              <div className="view-header-lead">
                <div className="view-header-icon" aria-hidden="true">
                  <SlidersHorizontal size={24} weight="BoldDuotone" />
                </div>
                <div>
                  <h1 className="view-title">Ajustes</h1>
                  <p className="view-subtitle">
                    Motor local de extração, pasta de destino e autenticação por cookies.
                  </p>
                </div>
              </div>
            </header>

            <SettingsView
              settings={settings}
              engine={engine}
              engineUpdating={engineUpdating}
              bootstrapMsg={bootstrapMsg}
              updater={updater}
              hasUpdate={hasUpdate}
              onCheckAppUpdate={() => void checkForUpdates({ silent: false })}
              onInstallAppUpdate={() => void installUpdate()}
              onSaveSettings={async (next) => {
                const saved = await bridge.saveSettings(next);
                setSettings(saved);
                pushToast('Ajustes salvos', 'success');
              }}
              onSaveCookiesText={async (content) => {
                const path = await bridge.saveCookiesText(content);
                setSettings((prev) =>
                  prev ? { ...prev, cookieMode: 'file', cookieFilePath: path } : prev
                );
                pushToast('cookies.txt salvo e ativado', 'success');
              }}
              onUpdateEngine={handleUpdateEngine}
              onOpenPath={(p) => bridge.openPath(p)}
            />
          </div>
        )}

        <div className={`scroll-hint-fade ${canScrollDown ? 'visible' : ''}`} aria-hidden={!canScrollDown}>
          <button
            type="button"
            className="scroll-hint-pill"
            onClick={() => workspaceRef.current?.scrollBy({ top: 320, behavior: 'smooth' })}
            title="Rolar para baixo"
            aria-label="Rolar para baixo"
            tabIndex={canScrollDown ? 0 : -1}
          >
            <ChevronDown size={16} />
          </button>
        </div>
      </main>

      {tab !== 'queue' && activeTasks.length > 0 && (
        <ActiveTransferPill
          task={activeTasks[0]}
          totalActive={activeTasks.length}
          onOpenQueue={() => setTab('queue')}
        />
      )}

      <ToastStack toasts={toasts} />
      </div>
    </div>
  );
}

export default App;
