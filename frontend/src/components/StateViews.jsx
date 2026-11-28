import React from 'react';
import { AlertCircle, ArrowUpRight, RefreshCw, SearchX } from 'lucide-react';
import { getConfidenceTone, resolveDoi } from '../utils/format';

export function LoadingState({ message = 'Querying ocean_plastic_db...' }) {
  return (
    <div className="ow-state-box" role="status" aria-live="polite">
      <span className="ow-spinner" aria-hidden="true" />
      <p className="ow-state-kicker">Retrieving Live Database Records</p>
      <p className="ow-state-text">{message}</p>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="ow-chart-card" role="status" aria-label="Loading records">
      <div className="ow-skeleton-stack">
        <div className="ow-skeleton" style={{ height: '34px', width: '100%' }} />
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="ow-skeleton"
            style={{ height: '54px', width: '100%', opacity: 1 - i * 0.1 }}
          />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ title = 'Unable to Load Database Records', message, onRetry }) {
  return (
    <div className="ow-state-box is-error" role="alert">
      <AlertCircle size={22} strokeWidth={1.6} className="ow-state-icon-error" />
      <h3 className="ow-state-title">{title}</h3>
      <p className="ow-state-text">
        {message ||
          'Verify that MySQL 8.0 is running with ocean_plastic_db loaded and the Express backend is reachable on port 5000.'}
      </p>
      {onRetry && (
        <button type="button" className="ow-btn ow-btn-secondary" onClick={onRetry}>
          <RefreshCw size={14} strokeWidth={1.75} />
          <span>Retry Query</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title = 'No Matching Records',
  message = 'Try clearing or widening one of your active filters.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="ow-state-box">
      <SearchX size={22} strokeWidth={1.6} className="ow-state-icon-muted" />
      <h3 className="ow-state-title">{title}</h3>
      <p className="ow-state-text">{message}</p>
      {actionLabel && onAction && (
        <button type="button" className="ow-btn ow-btn-secondary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ConfidenceBadge({ value }) {
  const tone = getConfidenceTone(value);
  return <span className={`ow-badge is-${tone}`}>{value}</span>;
}

export function DoiAnchor({ doi, label, compact = false }) {
  const resolved = resolveDoi(doi);
  if (!resolved.href) {
    return <span className="ow-doi-muted">{resolved.label}</span>;
  }
  return (
    <a
      href={resolved.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`ow-doi-link${compact ? ' is-compact' : ''}`}
      title={`Open source: ${resolved.href}`}
    >
      <span>{label || resolved.label}</span>
      <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden="true" />
    </a>
  );
}

// Backward-compatible named aliases for preserved legacy modules
export const ConfidenceTag = ConfidenceBadge;
export function DoiLink({ doi, labelOverride }) {
  return <DoiAnchor doi={doi} label={labelOverride} />;
}
export function MinimalChartTooltip() {
  return null;
}
