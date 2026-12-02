export interface FormatOption {
  formatId: string;
  label: string;
  height?: number;
  ext: string;
  vcodec?: string;
  acodec?: string;
  fps?: number;
  filesize?: number;
  kind: 'video' | 'audio' | string;
}

export interface SubtitleOption {
  lang: string;
  label: string;
  isAuto: boolean;
}

export interface PlaylistEntry {
  id: string;
  index: number;
  title: string;
  url: string;
  duration?: number;
  thumbnail?: string;
  uploader?: string;
}

export interface MediaInfo {
  id: string;
  url: string;
  title: string;
  uploader: string;
  duration?: number;
  thumbnail?: string;
  platform: string;
  isPlaylist: boolean;
  playlistCount?: number;
  formats: FormatOption[];
  subtitles: SubtitleOption[];
  playlistEntries: PlaylistEntry[];
}

export const MAX_PLAYLIST_SELECTION = 50;

export interface DownloadRequest {
  url: string;
  title: string;
  thumbnail?: string;
  platform: string;
  mode: 'video' | 'audio';
  maxHeight?: number;
  container: 'mp4' | 'mkv' | 'webm';
  audioFormat: 'mp3' | 'm4a' | 'flac' | 'opus';
  subtitleLangs: string[];
  embedSubtitles: boolean;
  playlistItems?: string;
  playlistTotal?: number;
  skipThumbnail?: boolean;
  outputDir?: string;
}

export type TaskStatus =
  | 'queued'
  | 'preparing'
  | 'downloading'
  | 'merging'
  | 'completed'
  | 'error'
  | 'cancelled';

export interface DownloadTask {
  id: string;
  url: string;
  title: string;
  thumbnail?: string;
  platform: string;
  formatLabel: string;
  status: TaskStatus;
  stageDetail?: string;
  progress: number;
  speed: string;
  eta: string;
  totalSize: string;
  outputPath?: string;
  error?: string;
  createdAt: string;
  playlistIndex?: number;
  playlistTotal?: number;
  currentItemTitle?: string;
  itemProgress?: number;
}

export interface AppSettings {
  outputDir: string;
  cookieMode: 'none' | 'browser' | 'file';
  cookieBrowser: 'chrome' | 'edge' | 'firefox' | 'brave';
  cookieFilePath: string;
  maxConcurrent: number;
  embedThumbnail: boolean;
  embedMetadata: boolean;
}

export interface EngineStatus {
  ytDlpPath?: string;
  ytDlpVersion?: string;
  ffmpegPath?: string;
  denoPath?: string;
  ready: boolean;
  binDir: string;
}

export type AppEvent =
  | { type: 'taskUpdated'; payload: DownloadTask }
  | { type: 'taskRemoved'; payload: { id: string } }
  | { type: 'engineBootstrap'; payload: { step: string; progress: number } };

export type NavTab = 'capture' | 'queue' | 'history' | 'settings';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}
