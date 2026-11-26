import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ToastItem } from '../types';

export function ToastStack({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast-item t-toast">
          {t.tone === 'success' && <CheckCircle2 size={16} style={{ color: 'var(--ok)' }} />}
          {t.tone === 'error' && <AlertCircle size={16} style={{ color: 'var(--err)' }} />}
          {t.tone === 'info' && <Info size={16} style={{ color: 'var(--accent)' }} />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
