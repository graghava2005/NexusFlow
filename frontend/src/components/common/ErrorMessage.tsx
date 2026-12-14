import React, { useId, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  RefreshCw,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import '../../styles/ErrorMessage.css';

export type ErrorSeverity = 'critical' | 'error' | 'warning' | 'info';

export interface ErrorRecoveryAction {
  label: string;
  onClick: () => void;
}

export interface ErrorMessageProps {
  title?: string;
  message?: string | null;
  details?: string | string[] | null;
  variant?: ErrorSeverity;
  severity?: ErrorSeverity;
  errorCode?: string;
  timestamp?: string;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: ErrorRecoveryAction;
  onDismiss?: () => void;
  collapsibleDetails?: boolean;
  defaultExpanded?: boolean;
  compact?: boolean;
  className?: string;
}

function normalizeDetails(
  details: string | string[] | null | undefined,
  primaryMessage: string
): string[] {
  if (!details) return [];
  const rawList = Array.isArray(details)
    ? details.map((d) => String(d).trim()).filter(Boolean)
    : String(details).trim()
    ? [String(details).trim()]
    : [];

  // Deduplicate identical entries and avoid echoing the primary message verbatim
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const entry of rawList) {
    if (entry === primaryMessage || seen.has(entry)) continue;
    seen.add(entry);
    unique.push(entry);
  }
  return unique;
}

const DEFAULT_TITLES: Record<ErrorSeverity, string> = {
  critical: 'Critical Pipeline Failure',
  error: 'Operation Error',
  warning: 'Pipeline Warning',
  info: 'Pipeline Notice',
};

/**
 * Reusable accessible error/warning banner for NexusFlow pipelines and telemetry views.
 */
export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  title,
  message,
  details,
  variant,
  severity,
  errorCode,
  timestamp,
  onRetry,
  retryLabel = 'Retry',
  secondaryAction,
  onDismiss,
  collapsibleDetails = false,
  defaultExpanded = true,
  compact = false,
  className = '',
}) => {
  const [detailsExpanded, setDetailsExpanded] = useState<boolean>(defaultExpanded);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const messageId = `${baseId}-msg`;
  const detailsId = `${baseId}-details`;

  const cleanMessage = message ? String(message).trim() : '';
  const detailItems = normalizeDetails(details, cleanMessage);

  if (!cleanMessage && detailItems.length === 0 && !title) {
    return null;
  }

  const resolvedSeverity: ErrorSeverity = severity ?? variant ?? 'error';
  const resolvedTitle = title || DEFAULT_TITLES[resolvedSeverity];
  const shouldCollapse = collapsibleDetails && detailItems.length > 0;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && onDismiss) {
      event.stopPropagation();
      onDismiss();
    }
  };

  const renderIcon = () => {
    switch (resolvedSeverity) {
      case 'warning':
        return <AlertTriangle className="nf-error-icon" aria-hidden="true" />;
      case 'info':
        return <Info className="nf-error-icon" aria-hidden="true" />;
      case 'critical':
      case 'error':
      default:
        return <AlertCircle className="nf-error-icon" aria-hidden="true" />;
    }
  };

  return (
    <div
      role={resolvedSeverity === 'info' ? 'status' : 'alert'}
      aria-live={
        resolvedSeverity === 'critical' || resolvedSeverity === 'error'
          ? 'assertive'
          : 'polite'
      }
      aria-labelledby={titleId}
      aria-describedby={cleanMessage ? messageId : undefined}
      onKeyDown={handleKeyDown}
      className={`nf-error-banner nf-error-banner--${resolvedSeverity} ${
        compact ? 'nf-error-banner--compact' : ''
      } ${className}`.trim()}
    >
      <div className="nf-error-header">
        <div className="nf-error-main">
          {renderIcon()}

          <div className="nf-error-content">
            <div className="nf-error-title-row">
              <h4 id={titleId} className="nf-error-title">
                {resolvedTitle}
              </h4>
              {errorCode && <span className="nf-error-code">{errorCode}</span>}
              {timestamp && (
                <span className="nf-error-time">
                  {new Date(timestamp).toLocaleTimeString()}
                </span>
              )}
            </div>

            {cleanMessage && (
              <p id={messageId} className="nf-error-message">
                {cleanMessage}
              </p>
            )}

            {shouldCollapse && (
              <button
                type="button"
                aria-expanded={detailsExpanded}
                aria-controls={detailsId}
                onClick={() => setDetailsExpanded((prev) => !prev)}
                className="nf-error-toggle"
              >
                {detailsExpanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide technical details ({detailItems.length})</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Show technical details ({detailItems.length})</span>
                  </>
                )}
              </button>
            )}

            {detailItems.length > 0 && (!shouldCollapse || detailsExpanded) && (
              <ul id={detailsId} className="nf-error-details">
                {detailItems.map((item, idx) => (
                  <li key={`${idx}-${item.slice(0, 24)}`}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {(onRetry || secondaryAction || onDismiss) && (
          <div className="nf-error-actions">
            {secondaryAction && (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="nf-error-btn nf-error-btn--secondary"
              >
                <span>{secondaryAction.label}</span>
              </button>
            )}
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
