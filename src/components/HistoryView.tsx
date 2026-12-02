import { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Copy,
  Film,
  FolderOpen,
  HardDrive,
  RotateCcw,
  Search,
  Trash2,
} from './icons/solarIcons';
import type { DownloadTask } from '../types';

interface HistoryViewProps {
  tasks: DownloadTask[];
  onOpenPath: (path: string) => void;
  onRemove: (id: string) => void;
  onReuseUrl: (url: string) => void;
  onCopyUrl: (url: string) => void;
}

export function HistoryView({
  tasks,
  onOpenPath,
  onRemove,
  onReuseUrl,
  onCopyUrl,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('Todos');

  const platforms = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => set.add(t.platform));
    return ['Todos', ...Array.from(set)];
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (platformFilter !== 'Todos' && t.platform !== platformFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.platform.toLowerCase().includes(q) ||
        t.formatLabel.toLowerCase().includes(q)
      );
    });
  }, [tasks, query, platformFilter]);

  if (tasks.length === 0) {
    return (
      <div className="empty-box t-view">
        <Clock size={30} weight="BoldDuotone" style={{ marginBottom: 10, color: 'var(--accent)', opacity: 0.75 }} />
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
          Nenhum download no histórico
        </div>
        <div style={{ fontSize: 13.5, marginTop: 6 }}>
          Todos os vídeos e áudios baixados aparecerão aqui com detalhes completos e acesso direto ao arquivo.
        </div>
      </div>
    );
  }

  return (
    <div className="t-view">
      <div className="z-toolbar">
        <div className="z-search-pill">
          <Search size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por título, formato ou site..."
          />
        </div>

        <div className="pill-group">
          {platforms.map((p) => (
            <button
              key={p}
              type="button"
              className={`pill-choice ${platformFilter === p ? 'selected' : ''}`}
              onClick={() => setPlatformFilter(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-box">
          Nenhum resultado para &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="z-card-stack">
          {filtered.map((task) => (
            <article key={task.id} className="z-media-card">
              <div className="z-media-thumb">
                {task.thumbnail ? (
                  <img src={task.thumbnail} alt="" />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
                    <Film size={24} />
                  </div>
                )}
                <span className="z-thumb-tag">{task.platform}</span>
              </div>

              <div className="z-media-body">
                <div>
                  <div className="z-media-title" title={task.title}>
                    {task.title}
                  </div>

                  <div className="z-detail-grid" style={{ marginTop: 10 }}>
                    <span className={`status-pill ${task.status}`}>
                      {task.status === 'completed'
                        ? 'Concluído'
                        : task.status === 'error'
                        ? 'Erro'
                        : 'Cancelado'}
                    </span>

                    <span className="z-detail-chip mono">
                      <Film size={13} />
                      {task.formatLabel}
                    </span>

                    {task.totalSize && task.totalSize !== 'N/A' && (
                      <span className="z-detail-chip mono">
                        <HardDrive size={13} />
                        {task.totalSize}
                      </span>
                    )}

                    <span className="z-detail-chip mono">
                      <Calendar size={13} />
                      {task.createdAt}
                    </span>
                  </div>

                  {task.outputPath && (
                    <div className="z-path-line mono" style={{ marginTop: 8 }} title={task.outputPath}>
                      {task.outputPath}
                    </div>
                  )}

                  {task.error && (
                    <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--danger)' }}>
                      {task.error}
                    </div>
                  )}
                </div>

                <div className="z-media-actions">
                  {task.outputPath && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onOpenPath(task.outputPath!)}
                    >
                      <FolderOpen size={14} />
                      Abrir pasta
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onReuseUrl(task.url)}
                  >
                    <RotateCcw size={14} />
                    Baixar novamente
                  </button>

                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onCopyUrl(task.url)}
                  >
                    <Copy size={14} />
                    Copiar link
                  </button>

                  <button
                    type="button"
                    className="btn btn-ghost danger"
                    onClick={() => onRemove(task.id)}
                  >
                    <Trash2 size={14} />
                    Remover
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
