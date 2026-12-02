import { ArrowUpRight, Film } from './icons/solarIcons';
import type { DownloadTask } from '../types';

interface ActiveTransferPillProps {
  task: DownloadTask;
  totalActive: number;
  onOpenQueue: () => void;
}

export function ActiveTransferPill({
  task,
  totalActive,
  onOpenQueue,
}: ActiveTransferPillProps) {
  return (
    <div className="floating-transfer-wrap t-toast">
      <button
        type="button"
        className="floating-transfer-pill"
        onClick={onOpenQueue}
        title="Abrir fila de downloads"
      >
        <div className="floating-thumb">
          {task.thumbnail ? (
            <img src={task.thumbnail} alt="" />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
              <Film size={16} />
            </div>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {task.playlistTotal && task.playlistTotal > 1 && task.currentItemTitle
              ? task.currentItemTitle
              : task.title}
          </div>
          <div
            className="mono"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11,
              color: 'var(--text-secondary)',
              marginTop: 2,
            }}
          >
            {task.playlistTotal && task.playlistTotal > 1 && task.playlistIndex ? (
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                Faixa {task.playlistIndex}/{task.playlistTotal}
              </span>
            ) : (
              <span>{task.formatLabel}</span>
            )}
            <span>·</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              {Math.round(task.progress)}%
            </span>
            {task.speed && <span>{task.speed}</span>}
            {totalActive > 1 && <span>+{totalActive - 1} na fila</span>}
          </div>
          <div className="progress-track" style={{ marginTop: 6, height: 3 }}>
            <div
              className="progress-fill"
              style={{ width: `${Math.max(4, task.progress)}%` }}
            />
          </div>
        </div>

        <div className="floating-action-circle" aria-hidden="true">
          <ArrowUpRight size={17} strokeWidth={2.4} />
        </div>
      </button>
    </div>
  );
}
