import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export default function ErrorAlert({ message, variant = 'error', onRetry }) {
  if (!message) return null;
  const Icon = variant === 'success' ? CheckCircle2 : variant === 'info' ? Info : AlertCircle;

  return (
    <div className={`alert alert-${variant}`} role="alert">
      <Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>{message}</div>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
