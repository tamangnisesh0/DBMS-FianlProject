import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, RotateCcw, Search } from 'lucide-react';
import api from '../services/api';
import { extractAuthorKeyword, formatNumber } from '../utils/format';
import {
  DoiAnchor,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from '../components/StateViews';

const DATASET_MODES = [
  { id: 'all', label: 'All Sources' },
  { id: 'estimates', label: 'With Estimates' },
  { id: 'creatures', label: 'With Marine Life' },
];

export default function ResearchPage() {
  const searchInputRef = useRef(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [datasetFilter, setDatasetFilter] = useState('all');

  const [references, setReferences] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedQuery(searchInput.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadReferences = useCallback(
    async (signal, bypassCache = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getReferences(
          {
            q: appliedQuery,
            type: datasetFilter,
          },
          { signal, bypassCache }
        );
        setReferences(res.data || []);
        setSummary(res.summary || null);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [appliedQuery, datasetFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadReferences(controller.signal, false);
    return () => controller.abort();
  }, [loadReferences]);

  const handleCopyCitation = async (ref) => {
    const text = `${ref.citation}${ref.doi ? ` — ${ref.doi}` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(ref.reference_id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === ref.reference_id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const handleReset = () => {
    setSearchInput('');
    setAppliedQuery('');
    setDatasetFilter('all');
  };

  const hasFilters = Boolean(appliedQuery || datasetFilter !== 'all');

  return (
    <>
      {/* Editorial Masthead */}
      <section className="ow-page-masthead">
        <img
          src={`${import.meta.env.BASE_URL}images/cta-ocean.jpg`}
          alt=""
          className="ow-masthead-bg"
          width="1920"
          height="1080"
          decoding="async"
          aria-hidden="true"
        />
        <div className="ow-masthead-scrim" aria-hidden="true" />
        <div className="ow-container">
          <div className="ow-masthead-grid">
            <div>
              <div className="ow-eyebrow">
                <span>FUNCTION F5</span>
                <span className="ow-eyebrow-rule" aria-hidden="true" />
                <span>Reference ⟕ Estimate ⟕ Deep_sea_finding</span>
              </div>
              <h1 className="ow-display-title">RESEARCH LIBRARY</h1>
            </div>

            <p className="ow-lead">
              The complete deduplicated bibliography backing Ocean Watch. Every estimate and
              deep-sea biological finding traces by foreign key to its primary peer-reviewed paper
              or institutional report, with live SQL record counts and resolvable DOI links.
            </p>
          </div>

          <div className="ow-masthead-meta">
            <span>TABLE: Reference (18 deduplicated scientific sources)</span>
            <span>AGGREGATION: COUNT(DISTINCT e.estimate_id) &amp; COUNT(DISTINCT d.finding_id)</span>
            <span>OPEN ACCESS: Direct DOI &amp; UNEP report links</span>
          </div>
        </div>
      </section>

      {/* Main Bibliography Workspace */}
      <section className="ow-section ow-section-paper" style={{ paddingTop: '24px' }}>
        <div className="ow-container">
          {/* Summary Strip */}
          {!loading && !error && summary && (
            <div className="ow-kpi-strip">
              <div className="ow-kpi-cell">
                <div className="ow-kpi-label">Matching Publications</div>
                <div className="ow-kpi-num">{formatNumber(references.length)}</div>
                <div className="ow-kpi-note">Deduplicated studies &amp; reports in Reference</div>
              </div>
              <div className="ow-kpi-cell">
                <div className="ow-kpi-label">Direct DOI URLs</div>
                <div className="ow-kpi-num">{formatNumber(summary.with_valid_doi)}</div>
                <div className="ow-kpi-note">Plus UNEP global assessment report link (#14)</div>
              </div>
              <div className="ow-kpi-cell">
                <div className="ow-kpi-label">Linked Estimate Records</div>
                <div className="ow-kpi-num">{formatNumber(summary.estimate_records)}</div>
                <div className="ow-kpi-note">Foreign-key references from Estimate (F1)</div>
              </div>
              <div className="ow-kpi-cell">
                <div className="ow-kpi-label">Linked Creature Findings</div>
                <div className="ow-kpi-num">{formatNumber(summary.creature_records)}</div>
                <div className="ow-kpi-note">Foreign-key references from Deep_sea_finding (F4)</div>
              </div>
            </div>
          )}

          {/* Bibliography Search & Dataset Segmented Filter */}
          <div className="ow-filter-panel" role="search" aria-label="Search scientific references">
            <div className="ow-filter-grid cols-3">
              <div className="ow-field">
                <label htmlFor="f5-search" className="ow-field-label">
                  <span>Search by Author, Journal, Keyword, or DOI</span>
                  <kbd className="ow-kbd" title="Press / to search">
                    /
                  </kbd>
                </label>
                <div className="ow-input-wrap">
                  <Search size={15} className="ow-input-icon" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    id="f5-search"
                    type="search"
                    className="ow-input has-icon"
                    placeholder="Jambeck, Science, OECD, Lebreton, Weston, UNEP..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>
              </div>

              <div className="ow-field">
                <span className="ow-field-label">Linked Dataset</span>
                <div className="ow-segmented" role="tablist" aria-label="Filter references by linked table">
                  {DATASET_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={datasetFilter === mode.id}
                      className={`ow-seg-btn${datasetFilter === mode.id ? ' is-active' : ''}`}
                      onClick={() => setDatasetFilter(mode.id)}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                {hasFilters && (
                  <button type="button" className="ow-btn ow-btn-ghost" onClick={handleReset}>
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {loading && <TableSkeleton rows={6} />}
          {!loading && error && (
            <ErrorState message={error} onRetry={() => loadReferences(undefined, true)} />
          )}
          {!loading && !error && references.length === 0 && (
            <EmptyState
              title="No References Matched"
              message="Try a different author name, journal title, or clear active filters to view all 18 scientific publications."
              actionLabel="Show All References"
              onAction={handleReset}
            />
          )}

          {/* Academic Editorial Bibliography */}
          {!loading && !error && references.length > 0 && (
            <div className="ow-bib-list" role="list" aria-label="Scientific bibliography">
              {references.map((ref) => {
                const authorParam = encodeURIComponent(extractAuthorKeyword(ref.citation));
                const isCopied = copiedId === ref.reference_id;

                return (
                  <article key={ref.reference_id} className="ow-bib-row" role="listitem">
                    <span className="ow-bib-num">
                      [{String(ref.reference_id).padStart(2, '0')}]
                    </span>

                    <div>
                      <p className="ow-bib-citation">{ref.citation}</p>
                      <p
                        className="ow-mono"
                        style={{
                          fontSize: '0.72rem',
                          color: 'var(--ink-muted)',
                          marginTop: '6px',
                        }}
                      >
                        Total linked database records: {ref.total_records}
                      </p>
                    </div>

                    <div className="ow-bib-links">
                      {ref.estimate_records > 0 ? (
                        <Link
                          to={`/ocean-issues?q=${authorParam}`}
                          className="ow-bib-count-pill"
                          title={`Browse ${ref.estimate_records} linked estimate records`}
                        >
                          {ref.estimate_records}{' '}
                          {ref.estimate_records === 1 ? 'estimate' : 'estimates'}
                        </Link>
                      ) : (
                        <span className="ow-bib-count-pill is-zero">0 estimates</span>
                      )}

                      {ref.creature_records > 0 ? (
                        <Link
                          to={`/marine-life?q=${authorParam}`}
                          className="ow-bib-count-pill"
                          title={`Inspect ${ref.creature_records} linked creature finding`}
                        >
                          {ref.creature_records}{' '}
                          {ref.creature_records === 1 ? 'creature finding' : 'creature findings'}
                        </Link>
                      ) : (
                        <span className="ow-bib-count-pill is-zero">0 findings</span>
                      )}
                    </div>

                    <div className="ow-bib-actions">
                      <DoiAnchor doi={ref.doi} />
                      <button
                        type="button"
                        className={`ow-copy-btn${isCopied ? ' is-copied' : ''}`}
                        onClick={() => handleCopyCitation(ref)}
                      >
                        {isCopied ? (
                          <>
                            <Check size={12} aria-hidden="true" />
                            <span>Copied citation</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} aria-hidden="true" />
                            <span>Copy citation</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
