import { AlertCircle, CheckCircle2, Info } from './icons/solarIcons';
import type { ToastItem } from '../types';

export function ToastStack({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast-item t-toast">
          {t.tone === 'success' && <CheckCircle2 size={16} weight="BoldDuotone" style={{ color: 'var(--success)', flexShrink: 0 }} />}
          {t.tone === 'error' && <AlertCircle size={16} weight="BoldDuotone" style={{ color: 'var(--danger)', flexShrink: 0 }} />}
          {t.tone === 'info' && <Info size={16} weight="BoldDuotone" style={{ color: 'var(--accent)', flexShrink: 0 }} />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
