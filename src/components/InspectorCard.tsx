import { useLayoutEffect, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  Cookie,
  Download,
  Film,
  ListVideo,
  Music,
  Square,
  Subtitles,
} from './icons/solarIcons';
import {
  MAX_PLAYLIST_SELECTION,
  type AppSettings,
  type DownloadRequest,
  type MediaInfo,
} from '../types';
import { formatBytes, formatDuration } from '../lib/platform';

function compactPlaylistIndices(indices: number[]): string {
  if (indices.length === 0) return '';
  const sorted = [...new Set(indices)].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let end = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`);
  return ranges.join(',');
}

interface InspectorCardProps {
  media: MediaInfo;
  settings: AppSettings | null;
  onStartDownload: (req: DownloadRequest) => void;
  onOpenSettings: () => void;
}

type ModeTab = 'video' | 'audio' | 'subtitles';

const AUDIO_FORMATS: { id: 'mp3' | 'm4a' | 'flac' | 'opus'; label: string; desc: string }[] = [
  { id: 'mp3', label: 'MP3 · 320 kbps', desc: 'Compatibilidade universal' },
  { id: 'm4a', label: 'M4A · AAC', desc: 'Leve e nativo Apple/Win' },
  { id: 'flac', label: 'FLAC · Lossless', desc: 'Áudio sem compressão' },
  { id: 'opus', label: 'OPUS · Original', desc: 'Máxima eficiência' },
];

export function InspectorCard({
  media,
  settings,
  onStartDownload,
  onOpenSettings,
}: InspectorCardProps) {
  const [tab, setTab] = useState<ModeTab>('video');
  const [selectedHeight, setSelectedHeight] = useState<number | undefined>(
    media.formats[0]?.height
  );
  const [container, setContainer] = useState<'mp4' | 'mkv' | 'webm'>('mp4');
  const [audioFormat, setAudioFormat] = useState<'mp3' | 'm4a' | 'flac' | 'opus'>('mp3');
  const [selectedSubs, setSelectedSubs] = useState<string[]>([]);
  const [embedSubs, setEmbedSubs] = useState(true);
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    media.playlistEntries.slice(0, MAX_PLAYLIST_SELECTION).map((e) => e.index)
  );

  // Sliding pill refs (transitions-dev tabs pattern)
  const tabsRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  useLayoutEffect(() => {
    const bar = tabsRef.current;
    const pill = pillRef.current;
    if (!bar || !pill) return;
    const active = bar.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!active) return;
    if (!initializedRef.current) {
      pill.style.transition = 'none';
    }
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.transform = `translateX(${active.offsetLeft}px)`;
    if (!initializedRef.current) {
      void pill.offsetWidth;
      pill.style.transition = '';
      initializedRef.current = true;
    }
  }, [tab, media.subtitles.length]);

  const toggleSub = (lang: string) => {
    setSelectedSubs((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  const limitReached = selectedIndices.length >= MAX_PLAYLIST_SELECTION;
  const exceedsLimit = media.playlistEntries.length > MAX_PLAYLIST_SELECTION;

  const toggleEntry = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        return prev.filter((i) => i !== idx);
      }
      if (prev.length >= MAX_PLAYLIST_SELECTION) {
        return prev;
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const handleDownload = () => {
    const isAudioMode = tab === 'audio';
    const clampedIndices = selectedIndices.slice(0, MAX_PLAYLIST_SELECTION);
    const playlistItems =
      media.isPlaylist && clampedIndices.length > 0
        ? compactPlaylistIndices(clampedIndices)
        : undefined;

    onStartDownload({
      url: media.url,
      title: media.title,
      thumbnail: media.thumbnail,
      platform: media.platform,
      mode: isAudioMode ? 'audio' : 'video',
      maxHeight: isAudioMode ? undefined : selectedHeight,
      container,
      audioFormat,
      subtitleLangs: selectedSubs,
      embedSubtitles: embedSubs,
      playlistItems,
      playlistTotal: media.isPlaylist ? clampedIndices.length : undefined,
      skipThumbnail: media.isPlaylist,
    });
  };

  const cookieLabel =
    settings?.cookieMode === 'browser'
      ? `Cookies: ${settings.cookieBrowser}`
      : settings?.cookieMode === 'file'
      ? 'Cookies: cookies.txt'
      : 'Sem cookies';

  const ctaLabel = media.isPlaylist
    ? tab === 'audio'
      ? `Baixar ${selectedIndices.length} ${selectedIndices.length === 1 ? 'faixa' : 'faixas'}`
      : `Baixar ${selectedIndices.length} ${selectedIndices.length === 1 ? 'vídeo' : 'vídeos'}`
    : tab === 'audio'
    ? `Baixar ${audioFormat.toUpperCase()}`
    : `Baixar ${selectedHeight ? `${selectedHeight}p ` : ''}${container.toUpperCase()}`;

  return (
    <section className="z-panel t-view" aria-label="Detalhes da mídia">
      <div className="inspector-hero">
        <div className="thumb-frame">
          {media.thumbnail ? (
            <img src={media.thumbnail} alt={media.title} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
              <Film size={28} />
            </div>
          )}
          {media.isPlaylist ? (
            <span className="thumb-badge mono">
              {media.playlistCount ?? media.playlistEntries.length} itens
            </span>
          ) : (
            media.duration && (
              <span className="thumb-badge mono">{formatDuration(media.duration)}</span>
            )
          )}
        </div>

        <div className="media-meta">
          <div>
            <h2 className="media-title">{media.title}</h2>
            <div className="media-sub">
              <span>{media.uploader}</span>
              <span>·</span>
              <span>{media.platform}</span>
              {media.subtitles.length > 0 && (
                <>
                  <span>·</span>
                  <span>{media.subtitles.length} legendas</span>
                </>
              )}
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <div className="t-tabs" ref={tabsRef} role="tablist">
              <div className="t-tabs-pill" ref={pillRef} aria-hidden="true" />
              <button
                type="button"
                role="tab"
                className="t-tab-btn"
                aria-selected={tab === 'video'}
                onClick={() => setTab('video')}
              >
                <Film size={14} />
                Vídeo
              </button>
              <button
                type="button"
                role="tab"
                className="t-tab-btn"
                aria-selected={tab === 'audio'}
                onClick={() => setTab('audio')}
              >
                <Music size={14} />
                Áudio
              </button>
              <button
                type="button"
                role="tab"
                className="t-tab-btn"
                aria-selected={tab === 'subtitles'}
                onClick={() => setTab('subtitles')}
              >
                <Subtitles size={14} />
                Legendas
                {selectedSubs.length > 0 && (
                  <span className="mono" style={{ color: 'var(--accent)', fontSize: 11 }}>
                    ({selectedSubs.length})
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="inspector-body">
        {tab === 'video' && (
          <div>
            <div className="quality-grid">
              {media.formats.map((fmt) => {
                const isSelected = selectedHeight === fmt.height;
                return (
                  <button
                    key={fmt.formatId}
                    type="button"
                    className={`quality-tile ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedHeight(fmt.height)}
                  >
                    <span className="quality-main mono">{fmt.label}</span>
                    <span className="quality-sub mono">
                      {[
                        fmt.fps ? `${Math.round(fmt.fps)}fps` : null,
                        fmt.filesize ? formatBytes(fmt.filesize) : null,
                        fmt.ext.toUpperCase(),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="option-row">
              <span style={{ fontSize: 'var(--text-md)', color: 'var(--text-secondary)' }}>
                Formato final (muxing automático via FFmpeg)
              </span>
              <div className="pill-group">
                {(['mp4', 'mkv', 'webm'] as const).map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    className={`pill-choice mono ${container === ext ? 'selected' : ''}`}
                    onClick={() => setContainer(ext)}
                  >
                    .{ext}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <div className="quality-grid">
            {AUDIO_FORMATS.map((af) => (
              <button
                key={af.id}
                type="button"
                className={`quality-tile ${audioFormat === af.id ? 'selected' : ''}`}
                onClick={() => setAudioFormat(af.id)}
              >
                <span className="quality-main mono">{af.label}</span>
                <span className="quality-sub">{af.desc}</span>
              </button>
            ))}
          </div>
        )}

        {tab === 'subtitles' && (
          <div>
            {media.subtitles.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 'var(--text-md)' }}>
                Nenhuma legenda disponível para este vídeo.
              </p>
            ) : (
              <>
                <div className="pill-group">
                  {media.subtitles.map((sub) => {
                    const active = selectedSubs.includes(sub.lang);
                    return (
                      <button
                        key={sub.lang}
                        type="button"
                        className={`pill-choice ${active ? 'selected' : ''}`}
                        onClick={() => toggleSub(sub.lang)}
                      >
                        {sub.label}
                      </button>
                    );
                  })}
                </div>
                <div className="option-row">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 2px', color: 'var(--text-primary)' }}
                    onClick={() => setEmbedSubs((v) => !v)}
                  >
                    <span className={`z-checkbox ${embedSubs ? 'checked' : ''}`} aria-hidden="true">
                      {embedSubs && <Check size={12} strokeWidth={3} />}
                    </span>
                    Embutir legendas no arquivo de vídeo (.mp4 / .mkv)
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {media.isPlaylist && media.playlistEntries.length > 0 && (
          <div className="playlist-box">
            <div className="playlist-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <ListVideo size={15} />
                  Itens da playlist ({selectedIndices.length}/{media.playlistEntries.length})
                </span>
                {(exceedsLimit || limitReached) && (
                  <span className="playlist-limit-badge">
                    Máx. {MAX_PLAYLIST_SELECTION} por download{limitReached ? ' · limite atingido' : ''}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setSelectedIndices(
                      media.playlistEntries.slice(0, MAX_PLAYLIST_SELECTION).map((e) => e.index)
                    )
                  }
                >
                  <CheckSquare size={13} /> {exceedsLimit ? `Primeiros ${MAX_PLAYLIST_SELECTION}` : 'Todos'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedIndices([])}
                >
                  <Square size={13} /> Nenhum
                </button>
              </div>
            </div>
            <div className="playlist-list">
              {media.playlistEntries.map((entry) => {
                const checked = selectedIndices.includes(entry.index);
                const disabled = !checked && limitReached;
                return (
                  <div
                    key={entry.index}
                    className={`playlist-row ${disabled ? 'disabled' : ''}`}
                    role="checkbox"
                    aria-checked={checked}
                    aria-disabled={disabled}
                    title={
                      disabled
                        ? `Limite máximo de ${MAX_PLAYLIST_SELECTION} itens por download atingido. Desmarque algum item para selecionar este.`
                        : undefined
                    }
                    tabIndex={disabled ? -1 : 0}
                    onClick={() => {
                      if (!disabled) toggleEntry(entry.index);
                    }}
                    onKeyDown={(e) => {
                      if (!disabled && (e.key === ' ' || e.key === 'Enter')) {
                        e.preventDefault();
                        toggleEntry(entry.index);
                      }
                    }}
                  >
                    <span className={`z-checkbox ${checked ? 'checked' : ''}`} aria-hidden="true">
                      {checked && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', width: 26 }}>
                      #{entry.index}
                    </span>
                    <span className="playlist-row-title">{entry.title}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {formatDuration(entry.duration)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="inspector-footer">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
          <Cookie size={14} />
          {cookieLabel}
        </button>

        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={handleDownload}
          disabled={media.isPlaylist && selectedIndices.length === 0}
        >
          <Download size={15} />
          {ctaLabel}
        </button>
      </div>
    </section>
  );
}
