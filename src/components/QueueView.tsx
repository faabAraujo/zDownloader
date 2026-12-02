import { Film, FolderOpen, Layers, Loader2, Trash2, X } from './icons/solarIcons';
import type { DownloadTask } from '../types';

interface QueueViewProps {
  tasks: DownloadTask[];
  onCancel: (id: string) => void;
  onRemove: (id: string) => void;
  onOpenPath: (path: string) => void;
}

function statusText(task: DownloadTask) {
  switch (task.status) {
    case 'queued':
      return 'Na fila';
    case 'preparing':
      return 'Preparando';
    case 'downloading':
      return 'Baixando';
    case 'merging':
      return 'Convertendo';
    case 'completed':
      return 'Concluído';
    case 'error':
      return 'Falhou';
    case 'cancelled':
      return 'Cancelado';
  }
}

export function QueueView({ tasks, onCancel, onRemove, onOpenPath }: QueueViewProps) {
  if (tasks.length === 0) {
    return (
      <div className="empty-box t-view">
        <Layers size={30} weight="BoldDuotone" style={{ marginBottom: 10, color: 'var(--accent)', opacity: 0.75 }} />
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
          Fila vazia
        </div>
        <div style={{ fontSize: 13.5, marginTop: 6 }}>
          Cole um link em Início para acompanhar velocidade, progresso e conversão em tempo real.
        </div>
      </div>
    );
  }

  return (
    <div className="z-card-stack t-view">
      {tasks.map((task) => {
        const isActive =
          task.status === 'queued' ||
          task.status === 'preparing' ||
          task.status === 'downloading' ||
          task.status === 'merging';
        const isPlaylist = Boolean(task.playlistTotal && task.playlistTotal > 1);
        const isIndeterminate =
          task.status === 'preparing' || (task.status === 'merging' && !isPlaylist);

        return (
          <article key={task.id} className="z-media-card">
            <div className="z-media-thumb">
              {task.thumbnail ? (
                <img src={task.thumbnail} alt="" />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
                  <Film size={22} />
                </div>
              )}
              <span className="z-thumb-tag">{task.platform}</span>
            </div>

            <div className="z-media-body">
              <div>
                <div className="z-media-title" title={task.title}>
                  {task.title}
                </div>

                <div className="z-detail-grid" style={{ marginTop: 8 }}>
                  <span className={`status-pill ${task.status}`}>
                    {(isIndeterminate || task.status === 'merging') && <Loader2 size={12} className="spin" />}
                    {task.status === 'completed' && (
                      <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                        <path
                          className="t-check-path"
                          d="M3 8.5L6.5 12L13 4.5"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                    {statusText(task)}
                  </span>

                  {isPlaylist && task.playlistIndex && task.playlistTotal && (
                    <span className="playlist-track-pill mono">
                      Faixa {task.playlistIndex}/{task.playlistTotal}
                    </span>
                  )}

                  <span className="mono">{task.formatLabel}</span>
                  {task.totalSize && task.totalSize !== 'N/A' && (
                    <span className="mono">{task.totalSize}</span>
                  )}
                  {task.status === 'downloading' && task.speed && (
                    <span className="mono">{task.speed}</span>
                  )}
                  {task.status === 'downloading' && task.eta && (
                    <span className="mono">ETA {task.eta}</span>
                  )}
                  {(task.status === 'downloading' || (task.status === 'merging' && isPlaylist)) && (
                    <span className="mono" style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                      {Math.round(task.progress)}%
                    </span>
                  )}
                </div>

                {(isActive || task.status === 'completed') && task.stageDetail && (
                  <div
                    className={isIndeterminate ? 't-shimmer' : ''}
                    style={{
                      marginTop: 8,
                      fontSize: 12.5,
                      color: isPlaylist && isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={task.stageDetail}
                  >
                    {task.stageDetail}
                  </div>
                )}

                <div className="progress-track" style={{ marginTop: 10 }}>
                  <div
                    className={`progress-fill ${
                      task.status === 'completed'
                        ? 'done'
                        : task.status === 'error'
                        ? 'err'
                        : task.status === 'preparing'
                        ? 'indeterminate'
                        : task.status === 'merging' && !isPlaylist
                        ? 'converting'
                        : ''
                    }`}
                    style={isIndeterminate ? undefined : { width: `${Math.max(2, task.progress)}%` }}
                  />
                </div>

                {task.error && (
                  <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--danger)' }}>
                    {task.error}
                  </div>
                )}
              </div>

              <div className="z-media-actions">
                {isActive && (
                  <button
                    type="button"
                    className="btn btn-ghost danger"
                    onClick={() => onCancel(task.id)}
                  >
                    <X size={15} />
                    Cancelar
                  </button>
                )}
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
                {!isActive && (
                  <button
                    type="button"
                    className="btn btn-ghost danger"
                    onClick={() => onRemove(task.id)}
                  >
                    <Trash2 size={14} />
                    Remover
                  </button>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
