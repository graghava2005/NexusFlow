import React from 'react';
import { AlertCircle, AlertTriangle, RefreshCw, X } from 'lucide-react';
import '../../styles/ErrorMessage.css';

export interface ErrorMessageProps {
  title?: string;
  message?: string | null;
  details?: string | string[] | null;
  variant?: 'error' | 'warning';
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
  compact?: boolean;
  className?: string;
}

function normalizeDetails(details?: string | string[] | null): string[] {
  if (!details) return [];
  if (Array.isArray(details)) {
    return details.map((d) => String(d).trim()).filter(Boolean);
  }
  const trimmed = String(details).trim();
  return trimmed ? [trimmed] : [];
}

/**
 * Reusable accessible error/warning banner for NexusFlow pipelines and telemetry views.
 */
export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  title,
  message,
  details,
  variant = 'error',
  onRetry,
  retryLabel = 'Retry',
  onDismiss,
  compact = false,
  className = '',
}) => {
  const cleanMessage = message ? String(message).trim() : '';
  const detailItems = normalizeDetails(details);

  if (!cleanMessage && detailItems.length === 0 && !title) {
    return null;
  }

  const resolvedTitle =
    title || (variant === 'warning' ? 'Pipeline Warning' : 'Operation Error');

  return (
    <div
      role="alert"
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      className={`nf-error-banner ${
        variant === 'warning' ? 'nf-error-banner--warning' : ''
      } ${compact ? 'nf-error-banner--compact' : ''} ${className}`.trim()}
    >
      <div className="nf-error-header">
        <div className="nf-error-main">
          {variant === 'warning' ? (
            <AlertTriangle className="nf-error-icon" aria-hidden="true" />
          ) : (
            <AlertCircle className="nf-error-icon" aria-hidden="true" />
          )}

          <div className="nf-error-content">
            <h4 className="nf-error-title">{resolvedTitle}</h4>
            {cleanMessage && <p className="nf-error-message">{cleanMessage}</p>}
            {detailItems.length > 0 && (
              <ul className="nf-error-details">
                {detailItems.map((item, idx) => (
                  <li key={`${idx}-${item.slice(0, 24)}`}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {(onRetry || onDismiss) && (
          <div className="nf-error-actions">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="nf-error-btn"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{retryLabel}</span>
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="nf-error-dismiss"
                aria-label="Dismiss error message"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ErrorMessage;
