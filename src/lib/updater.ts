import { useCallback, useEffect, useRef, useState } from 'react';
import { isTauri } from './bridge';

export const APP_VERSION = '1.2.3';

function translateUpdaterError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('404') || lower.includes('not found')) {
    return 'Nenhuma atualização publicada no servidor no momento.';
  }
  if (
    lower.includes('network') ||
    lower.includes('dns') ||
    lower.includes('timed out') ||
    lower.includes('connection')
  ) {
    return 'Falha de conexão ao verificar atualizações. Verifique sua internet.';
  }
  if (lower.includes('signature') || lower.includes('pubkey') || lower.includes('minisign')) {
    return 'Falha ao validar a assinatura de segurança da atualização.';
  }
  return `Não foi possível verificar atualizações (${raw}).`;
}

export type UpdateStage =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'installing'
  | 'up-to-date'
  | 'error';

export interface UpdateInfo {
  version: string;
  currentVersion: string;
  date: string | null;
  body: string | null;
}

export interface UpdaterState {
  stage: UpdateStage;
  info: UpdateInfo | null;
  progressPercent: number;
  error: string | null;
}

export function useAppUpdater() {
  const [state, setState] = useState<UpdaterState>({
    stage: 'idle',
    info: null,
    progressPercent: 0,
    error: null,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pendingRef = useRef<any>(null);
  const checkingRef = useRef(false);
  const installingRef = useRef(false);
  const initialDoneRef = useRef(false);

  const checkForUpdates = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (checkingRef.current || installingRef.current) return false;

    if (!isTauri()) {
      if (!silent) {
        setState({
          stage: 'error',
          info: null,
          progressPercent: 0,
          error: 'As atualizações automáticas funcionam no aplicativo desktop (.exe) instalado.',
        });
      }
      return false;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (!silent) {
        setState({
          stage: 'error',
          info: null,
          progressPercent: 0,
          error: 'Sem conexão com a internet.',
        });
      }
      return false;
    }

    checkingRef.current = true;
    if (!silent) {
      setState((prev) => ({ ...prev, stage: 'checking', error: null }));
    }

    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();

      if (update) {
        pendingRef.current = update;
        setState({
          stage: 'available',
          info: {
            version: update.version,
            currentVersion: update.currentVersion || APP_VERSION,
            date: update.date ?? null,
            body: update.body ?? null,
          },
          progressPercent: 0,
          error: null,
        });
        return true;
      }

      pendingRef.current = null;
      setState({
        stage: silent ? 'idle' : 'up-to-date',
        info: null,
        progressPercent: 0,
        error: null,
      });
      return false;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!silent) {
        setState({
          stage: 'error',
          info: null,
          progressPercent: 0,
          error: translateUpdaterError(msg),
        });
      }
      return false;
    } finally {
      checkingRef.current = false;
    }
  }, []);

  // Silent auto-check 5s after startup on desktop
  useEffect(() => {
    if (initialDoneRef.current || !isTauri()) return;
    initialDoneRef.current = true;
    const timer = window.setTimeout(() => {
      void checkForUpdates({ silent: true });
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [checkForUpdates]);

  const installUpdate = useCallback(async () => {
    const update = pendingRef.current;
    if (!update || installingRef.current) return;

    installingRef.current = true;
    setState((prev) => ({ ...prev, stage: 'downloading', progressPercent: 0, error: null }));

    try {
      let downloaded = 0;
      let total = 0;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await update.downloadAndInstall((event: any) => {
        if (event.event === 'Started') {
          total = event.data?.contentLength ?? 0;
          downloaded = 0;
          setState((prev) => ({ ...prev, stage: 'downloading', progressPercent: 0 }));
        } else if (event.event === 'Progress') {
          downloaded += event.data?.chunkLength ?? 0;
          const pct = total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : 50;
          setState((prev) => ({ ...prev, stage: 'downloading', progressPercent: pct }));
        } else if (event.event === 'Finished') {
          setState((prev) => ({ ...prev, stage: 'installing', progressPercent: 100 }));
        }
      });

      setState((prev) => ({ ...prev, stage: 'installing', progressPercent: 100 }));
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      installingRef.current = false;
      setState((prev) => ({
        ...prev,
        stage: 'error',
        error: `Falha ao instalar atualização: ${msg}`,
      }));
    }
  }, []);

  return {
    updater: state,
    hasUpdate: Boolean(state.info && pendingRef.current),
    checkForUpdates,
    installUpdate,
  };
}
