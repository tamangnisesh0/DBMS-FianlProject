import React, { useEffect, useState, useCallback } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import api from '../services/api';
import { formatNumber } from '../utils/format';
import { EditorialReveal, PageTransition } from '../components/MotionPrimitives';
import {
  DoiLink,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/StateViews';

export default function ReferencesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [references, setReferences] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadReferences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getReferences({
        q: appliedQuery,
        type: typeFilter,
      });
      setReferences(response.data || []);
      setSummary(response.summary || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, typeFilter]);

  useEffect(() => {
    loadReferences();
  }, [loadReferences]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedQuery(searchInput.trim());
    }, 240);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleReset = () => {
    setSearchInput('');
    setAppliedQuery('');
    setTypeFilter('all');
  };

  return (
    <PageTransition>
      {/* Cinematic Subpage Hero */}
      <section className="subpage-hero">
        <div
          className="subpage-hero-bg"
          style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/cta-ocean.jpg')` }}
          aria-hidden="true"
        />
        <div className="subpage-hero-scrim" aria-hidden="true" />
        <div className="container subpage-hero-inner">
          <div>
            <div className="section-index-row">
              <span className="section-num">F5</span>
              <span className="section-rule" />
              <span className="section-kicker">Scientific Bibliography &amp; Provenance</span>
            </div>
            <h1 className="editorial-heading-wide">
              RESEARCH &amp; REFERENCES
            </h1>
          </div>
          <p className="editorial-lead">
            Every estimate and deep-sea discovery inside{' '}
            <span className="mono" style={{ color: 'var(--text-pure)' }}>
              ocean_plastic_db
            </span>{' '}
            links via foreign key to its primary study in <span className="mono">Reference</span>,
            complete with live record counts and resolvable DOI links.
          </p>
        </div>
      </section>

      <section className="editorial-section obsidian">
        <div className="container">
          {!loading && !error && summary && (
            <EditorialReveal>
              <div className="monumental-metrics" style={{ marginBottom: '56px' }}>
                <div className="monumental-metric">
                  <span className="metric-tag">Matching Sources</span>
                  <div className="metric-figure">{formatNumber(references.length)}</div>
                  <p className="metric-caption">Deduplicated peer-reviewed studies &amp; reports.</p>
                </div>

                <div className="monumental-metric">
                  <span className="metric-tag">Direct DOI URLs</span>
                  <div className="metric-figure">{formatNumber(summary.with_valid_doi)}</div>
                  <p className="metric-caption">External digital object identifiers linked live.</p>
                </div>

                <div className="monumental-metric">
                  <span className="metric-tag">Linked Estimates</span>
                  <div className="metric-figure">{formatNumber(summary.estimate_records)}</div>
                  <p className="metric-caption">
                    Counted via <span className="mono">COUNT(DISTINCT e.estimate_id)</span>.
                  </p>
                </div>

                <div className="monumental-metric">
                  <span className="metric-tag">Linked Deep-Sea Findings</span>
                  <div className="metric-figure">{formatNumber(summary.creature_records)}</div>
                  <p className="metric-caption">
                    Counted via <span className="mono">COUNT(DISTINCT d.finding_id)</span>.
                  </p>
                </div>
              </div>
            </EditorialReveal>
          )}

          {/* Minimal Search & Dataset Filter */}
          <div className="minimal-filter-row cols-3" style={{ marginBottom: '44px' }}>
            <div className="field-group">
              <label htmlFor="refs-search" className="field-label">
                Search by Citation or DOI
              </label>
              <div className="field-input-wrap">
                <Search size={14} className="field-icon" />
                <input
                  id="refs-search"
                  type="text"
                  className="minimal-input has-icon"
                  placeholder="Jambeck, Science, OECD, Lebreton, Weston..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="refs-type" className="field-label">
                Linked Dataset
              </label>
              <select
                id="refs-type"
                className="minimal-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Publications</option>
                <option value="estimates">With Pollution Estimates</option>
                <option value="creatures">With Deep-Sea Findings</option>
              </select>
            </div>

            <div>
              {(searchInput || typeFilter !== 'all') && (
                <button type="button" className="btn-ghost-minimal" onClick={handleReset}>
                  <RotateCcw size={13} /> Reset
                </button>
              )}
            </div>
          </div>

          {loading && <LoadingState message="Executing F5 reference aggregation query..." />}
          {!loading && error && <ErrorState message={error} onRetry={loadReferences} />}
          {!loading && !error && references.length === 0 && (
            <EmptyState
              title="No Citations Matched"
              message="Clear your search text or filter to inspect the complete bibliography."
              actionLabel="Show All References"
              onAction={handleReset}
            />
          )}

          {!loading && !error && references.length > 0 && (
            <div className="editorial-index-list">
              {references.map((ref) => (
                <div
                  key={ref.reference_id}
                  className="editorial-index-row"
                  style={{ gridTemplateColumns: '64px minmax(0, 1.8fr) auto minmax(200px, 0.85fr)' }}
                >
                  <span className="index-num">
                    #{String(ref.reference_id).padStart(2, '0')}
                  </span>

                  <div className="index-citation">{ref.citation}</div>

                  <div className="index-counts">
                    <span className="tag-hairline">
                      {ref.estimate_records} est.
                    </span>
                    <span className={`tag-hairline${ref.creature_records > 0 ? ' medium' : ''}`}>
                      {ref.creature_records} deep-sea
                    </span>
                  </div>

                  <div style={{ justifySelf: 'end' }}>
                    <DoiLink doi={ref.doi} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
