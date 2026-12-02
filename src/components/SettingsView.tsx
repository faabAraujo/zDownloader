import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FolderOpen,
  Loader2,
  RefreshCw,
  Save,
  Upload,
} from './icons/solarIcons';
import type { AppSettings, EngineStatus } from '../types';
import { APP_VERSION, type UpdaterState } from '../lib/updater';
import { CustomSelect } from './CustomSelect';

const BROWSER_OPTIONS = [
  { value: 'firefox', label: 'Firefox', badge: 'Recomendado' },
  { value: 'chrome', label: 'Chrome (fechar antes no Windows)' },
  { value: 'edge', label: 'Edge (fechar antes no Windows)' },
  { value: 'brave', label: 'Brave (fechar antes no Windows)' },
];

interface SettingsViewProps {
  settings: AppSettings;
  engine: EngineStatus | null;
  engineUpdating: boolean;
  bootstrapMsg: string | null;
  updater: UpdaterState;
  hasUpdate: boolean;
  onCheckAppUpdate: () => void;
  onInstallAppUpdate: () => void;
  onSaveSettings: (s: AppSettings) => Promise<void>;
  onSaveCookiesText: (content: string) => Promise<void>;
  onUpdateEngine: () => Promise<void>;
  onOpenPath: (path: string) => void;
}

export function SettingsView({
  settings,
  engine,
  engineUpdating,
  bootstrapMsg,
  updater,
  hasUpdate,
  onCheckAppUpdate,
  onInstallAppUpdate,
  onSaveSettings,
  onSaveCookiesText,
  onUpdateEngine,
  onOpenPath,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [cookiesPaste, setCookiesPaste] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(draft);
    } finally {
      setSaving(false);
    }
  };

  const handleCookieFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await onSaveCookiesText(text);
    setDraft((d) => ({ ...d, cookieMode: 'file' }));
  };

  return (
    <div className="t-view">
      {/* App Auto-Updater */}
      <section className="z-settings-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 className="z-settings-title" style={{ marginBottom: 2 }}>
              Atualizações do zDownloader
            </h2>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Versão atual <span className="mono">v{APP_VERSION}</span> · verificação automática ao iniciar
            </div>
          </div>

          {hasUpdate ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onInstallAppUpdate}
              disabled={updater.stage === 'downloading' || updater.stage === 'installing'}
            >
              {updater.stage === 'downloading' || updater.stage === 'installing' ? (
                <Loader2 size={14} className="spin" />
              ) : (
                <Download size={14} />
              )}
              {updater.stage === 'downloading'
                ? `Baixando ${updater.progressPercent}%`
                : updater.stage === 'installing'
                ? 'Instalando...'
                : `Instalar v${updater.info?.version}`}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm"
              onClick={onCheckAppUpdate}
              disabled={updater.stage === 'checking'}
            >
              {updater.stage === 'checking' ? (
                <Loader2 size={14} className="spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              {updater.stage === 'checking' ? 'Verificando...' : 'Verificar atualizações'}
            </button>
          )}
        </div>

        {updater.stage === 'up-to-date' && (
          <div style={{ fontSize: 13, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 7 }}>
            <CheckCircle2 size={16} />
            Você já está na versão mais recente.
          </div>
        )}

        {updater.stage === 'downloading' && (
          <div className="progress-track" style={{ marginTop: 10 }}>
            <div className="progress-fill" style={{ width: `${Math.max(4, updater.progressPercent)}%` }} />
          </div>
        )}

        {updater.info?.body && hasUpdate && (
          <div style={{ marginTop: 10, padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel)', fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
            {updater.info.body}
          </div>
        )}

        {updater.error && (
          <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
            {updater.error}
          </div>
        )}
      </section>

      {/* Engine Status */}
      <section className="z-settings-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 className="z-settings-title" style={{ marginBottom: 0 }}>Motor de extração</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onUpdateEngine}
            disabled={engineUpdating}
          >
            {engineUpdating ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
            {engine?.ready ? 'Atualizar yt-dlp' : 'Instalar yt-dlp'}
          </button>
        </div>

        {bootstrapMsg && (
          <div style={{ marginBottom: 12, fontSize: 12.5, color: 'var(--accent)' }} className="mono">
            {bootstrapMsg}
          </div>
        )}

        <div className="z-setting-row">
          <div>
            <div style={{ fontWeight: 600 }}>yt-dlp</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Suporte a 1.500+ plataformas</div>
          </div>
          <span className="mono" style={{ fontSize: 12.5, color: engine?.ytDlpPath ? 'var(--success)' : 'var(--warning)' }}>
            {engine?.ytDlpPath ? `v${engine.ytDlpVersion ?? 'ok'}` : 'Pendente'}
          </span>
        </div>

        <div className="z-setting-row">
          <div>
            <div style={{ fontWeight: 600 }}>FFmpeg</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Muxing 4K/1080p e conversão de áudio</div>
          </div>
          <span className="mono" style={{ fontSize: 12.5, color: engine?.ffmpegPath ? 'var(--success)' : 'var(--warning)' }}>
            {engine?.ffmpegPath ? 'Ativo' : 'Não encontrado'}
          </span>
        </div>
      </section>

      <form onSubmit={handleSave}>
        {/* Destination & Toggles */}
        <section className="z-settings-card">
          <h2 className="z-settings-title">Downloads e arquivos</h2>

          <div className="field">
            <label htmlFor="outputDir">Pasta de destino</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                id="outputDir"
                className="text-input mono"
                value={draft.outputDir}
                onChange={(e) => setDraft({ ...draft, outputDir: e.target.value })}
              />
              <button
                type="button"
                className="btn"
                onClick={() => onOpenPath(draft.outputDir)}
                title="Abrir pasta no Explorer"
              >
                <FolderOpen size={16} />
                Abrir
              </button>
            </div>
          </div>

          <div className="z-setting-row">
            <div>
              <div style={{ fontWeight: 500 }}>Embutir capa no arquivo (vídeos avulsos)</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Opcional (desativado por padrão e ignorado em playlists para maior velocidade)
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.embedThumbnail}
              className="q-toggle"
              onClick={() => setDraft({ ...draft, embedThumbnail: !draft.embedThumbnail })}
            >
              <span className="q-toggle-thumb" />
            </button>
          </div>

          <div className="z-setting-row">
            <div>
              <div style={{ fontWeight: 500 }}>Embutir metadados</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Salva título, canal e data nas propriedades do arquivo
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.embedMetadata}
              className="q-toggle"
              onClick={() => setDraft({ ...draft, embedMetadata: !draft.embedMetadata })}
            >
              <span className="q-toggle-thumb" />
            </button>
          </div>
        </section>

        {/* Cookies */}
        <section className="z-settings-card">
          <h2 className="z-settings-title">Cookies (Instagram, Facebook e vídeos restritos)</h2>

          <div className="pill-group" style={{ marginBottom: 16 }}>
            {(
              [
                ['none', 'Desativado'],
                ['browser', 'Navegador'],
                ['file', 'cookies.txt'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`pill-choice ${draft.cookieMode === val ? 'selected' : ''}`}
                onClick={() => setDraft({ ...draft, cookieMode: val })}
              >
                {label}
              </button>
            ))}
          </div>

          {draft.cookieMode === 'browser' && (
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="browserSelect">Navegador instalado</label>
              <CustomSelect
                id="browserSelect"
                value={draft.cookieBrowser}
                options={BROWSER_OPTIONS}
                onChange={(val) =>
                  setDraft({
                    ...draft,
                    cookieBrowser: val as AppSettings['cookieBrowser'],
                  })
                }
              />
              <p style={{ marginTop: 10, fontSize: 12.5, color: 'var(--text-muted)' }}>
                Para vídeos públicos do YouTube o zDownloader faz fallback automático sem cookies. Para Instagram/Facebook no Windows, prefira Firefox ou cookies.txt.
              </p>
            </div>
          )}

          {draft.cookieMode === 'file' && (
            <div>
              <div className="field">
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <label className="btn btn-sm" style={{ cursor: 'pointer', marginBottom: 0 }}>
                    <Upload size={14} />
                    Selecionar cookies.txt
                    <input
                      type="file"
                      accept=".txt"
                      style={{ display: 'none' }}
                      onChange={handleCookieFileUpload}
                    />
                  </label>
                  {settings.cookieFilePath && (
                    <span className="mono" style={{ fontSize: 12.5, color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 size={14} /> Ativo
                    </span>
                  )}
                </div>
              </div>

              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="cookiesPaste">Ou cole o conteúdo do cookies.txt</label>
                <textarea
                  id="cookiesPaste"
                  rows={3}
                  className="textarea-input mono"
                  placeholder="# Netscape HTTP Cookie File..."
                  value={cookiesPaste}
                  onChange={(e) => setCookiesPaste(e.target.value)}
                />
                {cookiesPaste.trim() && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ marginTop: 10 }}
                    onClick={async () => {
                      await onSaveCookiesText(cookiesPaste);
                      setCookiesPaste('');
                    }}
                  >
                    Salvar cookies colados
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            Salvar ajustes
          </button>
        </div>
      </form>
    </div>
  );
}
