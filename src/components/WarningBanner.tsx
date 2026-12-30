import { AlertTriangle } from 'lucide-react';

interface WarningBannerProps {
  text: string;
  tone?: 'light' | 'dark';
  compact?: boolean;
}

export function WarningBanner({ text, tone = 'light', compact = false }: WarningBannerProps) {
  return (
    <div
      className={`warning-banner warning-${tone}${compact ? ' warning-compact' : ''}`}
      role="note"
      aria-label="Cảnh báo thực tế"
    >
      <span className="warning-icon" aria-hidden="true">
        <AlertTriangle size={compact ? 15 : 18} strokeWidth={2.2} />
      </span>
      <span className="warning-copy">
        <span className="warning-kicker">Cảnh báo thực tế</span>
        <strong>{text}</strong>
      </span>
    </div>
  );
}
