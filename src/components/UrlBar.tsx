import { useRef, useState } from 'react';
import { Clipboard, Link2, Loader2, Search, X } from './icons/solarIcons';
import { detectPlatformFromUrl } from '../lib/platform';

interface UrlBarProps {
  url: string;
  onChangeUrl: (v: string) => void;
  onInspect: (targetUrl?: string) => void;
  onClear?: () => void;
  hasResult?: boolean;
  loading: boolean;
  error: string | null;
}

export function UrlBar({
  url,
  onChangeUrl,
  onInspect,
  onClear,
  hasResult,
  loading,
  error,
}: UrlBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [shaking, setShaking] = useState(false);
  const platform = detectPlatformFromUrl(url);

  const triggerShake = () => {
    setShaking(false);
    requestAnimationFrame(() => {
      setShaking(true);
      setTimeout(() => setShaking(false), 380);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || (!url.trim().startsWith('http://') && !url.trim().startsWith('https://'))) {
      triggerShake();
      onInspect();
      return;
    }
    onInspect();
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) {
        onChangeUrl(text.trim());
        onInspect(text.trim());
      } else {
        inputRef.current?.focus();
      }
    } catch {
      inputRef.current?.focus();
    }
  };

  return (
    <form className="url-form" onSubmit={handleSubmit}>
      <div className={`url-capsule ${error ? 'has-error' : ''} ${shaking ? 't-shake' : ''}`}>
        <Link2 size={17} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />

        <input
          ref={inputRef}
          className="url-input"
          type="text"
          inputMode="url"
          value={url}
          onChange={(e) => onChangeUrl(e.target.value)}
          placeholder="Cole o link do vídeo ou playlist..."
          autoFocus
        />

        {platform && (
          <span className="platform-chip t-badge-pop">
            <span className="platform-dot" style={{ background: platform.color }} />
            {platform.name}
          </span>
        )}

        {(url || hasResult) && !loading && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              onChangeUrl('');
              onClear?.();
              inputRef.current?.focus();
            }}
            title="Limpar e voltar à tela inicial"
          >
            <X size={15} />
            {hasResult ? 'Limpar' : ''}
          </button>
        )}

        {!url && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handlePasteClipboard}
            title="Colar da área de transferência"
          >
            <Clipboard size={14} />
            Colar
          </button>
        )}

        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
          {loading ? <Loader2 size={15} className="spin" /> : <Search size={15} />}
          {loading ? 'Analisando' : 'Analisar'}
        </button>
      </div>
    </form>
  );
}
