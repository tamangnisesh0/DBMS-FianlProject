import React, { useEffect, useState, useCallback } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import api from '../services/api';
import { getCreatureMedia } from '../utils/format';
import { EditorialReveal, PageTransition } from '../components/MotionPrimitives';
import {
  ConfidenceTag,
  DoiLink,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/StateViews';

export default function DeepSeaCreaturesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [confidenceFilter, setConfidenceFilter] = useState('all');

  const [creatures, setCreatures] = useState([]);
  const [filterMeta, setFilterMeta] = useState({ years: [], confidences: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCreatures = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getCreatures({
        q: searchInput.trim(),
        year: yearFilter,
        confidence: confidenceFilter,
      });
      setCreatures(response.data || []);
      if (response.filters) setFilterMeta(response.filters);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [searchInput, yearFilter, confidenceFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCreatures();
    }, 220);
    return () => clearTimeout(timer);
  }, [loadCreatures]);

  const handleReset = () => {
    setSearchInput('');
    setYearFilter('all');
    setConfidenceFilter('all');
  };

  return (
    <PageTransition>
      {/* Cinematic Deep-Sea Hero */}
      <section className="subpage-hero">
        <div
          className="subpage-hero-bg"
          style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/creature-1.jpg')` }}
          aria-hidden="true"
        />
        <div className="subpage-hero-scrim" aria-hidden="true" />
        <div className="container subpage-hero-inner">
          <div>
            <div className="section-index-row">
              <span className="section-num">F4</span>
              <span className="section-rule" />
              <span className="section-kicker">Ocean Impact · Deep-Sea Creatures</span>
            </div>
            <h1 className="editorial-heading-wide">
              LIFE BENEATH THE SURFACE
            </h1>
          </div>
          <p className="editorial-lead">
            Documented deep-sea creature findings queried directly from{' '}
            <span className="mono" style={{ color: 'var(--text-pure)' }}>
              Deep_sea_finding ⋈ Reference
            </span>{' '}
            — revealing microplastic ingestion and synthetic fibre accumulation from bathyal slopes
            to hadal trenches.
          </p>
        </div>
      </section>

      <section className="editorial-section abyss">
        <div className="container">
          {/* Minimal Search & Filter Row */}
          <div className="minimal-filter-row cols-4" style={{ marginBottom: '64px' }}>
            <div className="field-group">
              <label htmlFor="ds-search" className="field-label">
                Search Species, Effect, or Citation
              </label>
              <div className="field-input-wrap">
                <Search size={14} className="field-icon" />
                <input
                  id="ds-search"
                  type="text"
                  className="minimal-input has-icon"
                  placeholder="amphipod, PET, lobster, seafloor..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="ds-year" className="field-label">
                Finding Year
              </label>
              <select
                id="ds-year"
                className="minimal-select"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
              >
                <option value="all">All Years</option>
                {filterMeta.years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="ds-confidence" className="field-label">
                Confidence
              </label>
              <select
                id="ds-confidence"
                className="minimal-select"
                value={confidenceFilter}
                onChange={(e) => setConfidenceFilter(e.target.value)}
              >
                <option value="all">All Levels</option>
                {filterMeta.confidences.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              {(searchInput || yearFilter !== 'all' || confidenceFilter !== 'all') && (
                <button type="button" className="btn-ghost-minimal" onClick={handleReset}>
                  <RotateCcw size={13} /> Reset
                </button>
              )}
            </div>
          </div>

          {loading && <LoadingState message="Executing F4 query on Deep_sea_finding..." />}
          {!loading && error && <ErrorState message={error} onRetry={loadCreatures} />}
          {!loading && !error && creatures.length === 0 && (
            <EmptyState
              title="No Deep-Sea Records Matched"
              message="Clear active search filters to display all deep-sea findings from MySQL."
              actionLabel="Show All Findings"
              onAction={handleReset}
            />
          )}

          {!loading && !error && creatures.length > 0 && (
            <div className="creature-spread-list">
              {creatures.map((item, idx) => {
                const media = getCreatureMedia(item.finding_id);
                return (
                  <EditorialReveal key={item.finding_id} delay={0.06}>
                    <article className={`creature-spread${idx % 2 === 1 ? ' reversed' : ''}`}>
                      <div className="creature-spread-media">
                        <img src={media.image} alt={media.alt} loading="lazy" />
                        <span className="creature-spread-year">
                          RECORD #{item.finding_id} · {item.year}
                        </span>
                      </div>

                      <div className="creature-spread-content">
                        <div className="creature-meta-line">
                          <span>{media.taxon}</span>
                          <span>·</span>
                          <span>{media.zone}</span>
                        </div>

                        <h2 className="creature-spread-title">{item.creature}</h2>

                        <div
                          style={{
                            borderLeft: '2px solid rgba(142, 212, 230, 0.45)',
                            paddingLeft: '20px',
                          }}
                        >
                          <div
                            className="mono"
                            style={{
                              fontSize: '0.68rem',
                              letterSpacing: '0.16em',
                              textTransform: 'uppercase',
                              color: 'var(--text-muted)',
                              marginBottom: '8px',
                            }}
                          >
                            Documented Plastic Impact
                          </div>
                          <p className="creature-spread-effect">{item.effect}</p>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                          <ConfidenceTag value={item.confidence} />
                          <span className="tag-hairline">Research Year: {item.year}</span>
                        </div>

                        <div className="creature-spread-citation">
                          <span style={{ color: 'var(--text-secondary)' }}>{item.citation}</span>
                          <DoiLink doi={item.doi} />
                        </div>
                      </div>
                    </article>
                  </EditorialReveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
