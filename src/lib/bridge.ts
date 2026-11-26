import type {
  AppEvent,
  AppSettings,
  DownloadRequest,
  DownloadTask,
  EngineStatus,
  MediaInfo,
} from '../types';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export const isTauri = (): boolean =>
  typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Erro HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const bridge = {
  async getEngineStatus(): Promise<EngineStatus> {
    if (isTauri()) return tauriInvoke<EngineStatus>('cmd_engine_status');
    return apiJson<EngineStatus>('/api/engine/status');
  },

  async installOrUpdateEngine(): Promise<EngineStatus> {
    if (isTauri()) return tauriInvoke<EngineStatus>('cmd_install_or_update_engine');
    return apiJson<EngineStatus>('/api/engine/update', { method: 'POST' });
  },

  async inspectUrl(url: string): Promise<MediaInfo> {
    if (isTauri()) return tauriInvoke<MediaInfo>('cmd_inspect_url', { url });
    return apiJson<MediaInfo>('/api/inspect', {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  },

  async startDownload(request: DownloadRequest): Promise<DownloadTask> {
    if (isTauri()) return tauriInvoke<DownloadTask>('cmd_start_download', { request });
    return apiJson<DownloadTask>('/api/download', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  async getTasks(): Promise<DownloadTask[]> {
    if (isTauri()) return tauriInvoke<DownloadTask[]>('cmd_get_tasks');
    return apiJson<DownloadTask[]>('/api/tasks');
  },

  async cancelTask(id: string): Promise<void> {
    if (isTauri()) return tauriInvoke<void>('cmd_cancel_task', { id });
    await apiJson<void>(`/api/tasks/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
  },

  async removeTask(id: string): Promise<void> {
    if (isTauri()) return tauriInvoke<void>('cmd_remove_task', { id });
    await apiJson<void>(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async clearCompleted(): Promise<void> {
    if (isTauri()) return tauriInvoke<void>('cmd_clear_completed');
    await apiJson<void>('/api/tasks/clear', { method: 'POST' });
  },

  async getSettings(): Promise<AppSettings> {
    if (isTauri()) return tauriInvoke<AppSettings>('cmd_get_settings');
    return apiJson<AppSettings>('/api/settings');
  },

  async saveSettings(settings: AppSettings): Promise<AppSettings> {
    if (isTauri()) return tauriInvoke<AppSettings>('cmd_save_settings', { settings });
    return apiJson<AppSettings>('/api/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
  },

  async saveCookiesText(content: string): Promise<string> {
    if (isTauri()) return tauriInvoke<string>('cmd_save_cookies_text', { content });
    const res = await apiJson<{ path: string }>('/api/cookies', {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    return res.path;
  },

  async openPath(path: string): Promise<void> {
    if (isTauri()) return tauriInvoke<void>('cmd_open_path', { path });
    await apiJson<void>('/api/open-path', {
      method: 'POST',
      body: JSON.stringify({ path }),
    });
  },

  subscribeEvents(onEvent: (evt: AppEvent) => void): () => void {
    if (isTauri()) {
      let unlisten: (() => void) | null = null;
      let cancelled = false;
      import('@tauri-apps/api/event').then(({ listen }) => {
        listen<AppEvent>('zdownloader-event', (e) => {
          if (!cancelled) onEvent(e.payload);
        }).then((fn) => {
          if (cancelled) fn();
          else unlisten = fn;
        });
      });
      return () => {
        cancelled = true;
        if (unlisten) unlisten();
      };
    }

    const es = new EventSource('/api/events');
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as AppEvent;
        onEvent(parsed);
      } catch {
        // ignore malformed heartbeat
      }
    };
    return () => es.close();
  },
};
