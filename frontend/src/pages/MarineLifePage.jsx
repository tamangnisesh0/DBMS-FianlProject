import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Copy, RotateCcw, Search } from 'lucide-react';
import api from '../services/api';
import { getCreatureEditorialContext } from '../utils/format';
import { Reveal } from '../components/Reveal';
import {
  ConfidenceBadge,
  DoiAnchor,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from '../components/StateViews';

export default function MarineLifePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [yearFilter, setYearFilter] = useState('all');
  const [confidenceFilter, setConfidenceFilter] = useState('all');

  const [creatures, setCreatures] = useState([]);
  const [filterMeta, setFilterMeta] = useState({ years: [], confidences: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    if (paramQ !== searchInput) {
      setSearchInput(paramQ);
      setAppliedQuery(paramQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedQuery(searchInput.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCreatures = useCallback(
    async (signal, bypassCache = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getCreatures(
          {
            q: appliedQuery,
            year: yearFilter,
            confidence: confidenceFilter,
          },
          { signal, bypassCache }
        );
        setCreatures(res.data || []);
        if (res.filters) setFilterMeta(res.filters);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [appliedQuery, yearFilter, confidenceFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadCreatures(controller.signal, false);
    return () => controller.abort();
  }, [loadCreatures]);

  const hasFilters = Boolean(appliedQuery || yearFilter !== 'all' || confidenceFilter !== 'all');

  const handleReset = () => {
    setSearchInput('');
    setAppliedQuery('');
    setYearFilter('all');
    setConfidenceFilter('all');
    if (searchParams.get('q')) setSearchParams({});
  };

  const handleCopyCitation = async (item) => {
    const text = `${item.citation}${item.doi ? ` — ${item.doi}` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.finding_id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === item.finding_id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const jumpToFinding = (findingId) => {
    const el = document.getElementById(`finding-${findingId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {/* Editorial Masthead */}
      <section className="ow-page-masthead">
        <img
          src={`${import.meta.env.BASE_URL}images/hero-ocean.jpg`}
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
                <span>FUNCTION F4</span>
                <span className="ow-eyebrow-rule" aria-hidden="true" />
                <span>Deep_sea_finding ⋈ Reference</span>
              </div>
              <h1 className="ow-display-title">MARINE LIFE</h1>
            </div>

            <p className="ow-lead">
              Verified peer-reviewed records documenting plastic ingestion, synthetic PET fibres,
              and microplastic seafloor hotspots affecting deep-water crustaceans, hadal amphipods,
              and benthic animal communities.
            </p>
          </div>

          <div className="ow-masthead-meta">
            <span>VERIFIED RECORDS: {creatures.length} (Deep_sea_finding)</span>
            <span>COLUMNS: creature · effect · year · confidence · citation · doi</span>
            <span>SCHEMA NOTE: Location &amp; depth are not database columns</span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="ow-section ow-section-paper" style={{ paddingTop: '24px' }}>
        <div className="ow-container">
          {/* Schema Transparency Banner */}
          <div className="ow-schema-note-banner" role="note">
            <div>
              <div className="ow-eyebrow" style={{ color: 'var(--cyan-glow)', marginBottom: '8px' }}>
                <span>SCHEMA TRANSPARENCY</span>
              </div>
              <p style={{ fontSize: '0.94rem', lineHeight: 1.62, color: 'var(--ink-on-dark)' }}>
                The <span className="ow-mono">Deep_sea_finding</span> table in{' '}
                <span className="ow-mono">ocean_plastic_db</span> records species or community,
                documented plastic effect, publication year, confidence level, and linked scientific
                reference.{' '}
                <strong>It does not store geographic location or water depth columns.</strong>
              </p>
            </div>
            <p
              className="ow-mono"
              style={{
                fontSize: '0.75rem',
                lineHeight: 1.65,
                color: 'var(--ink-on-dark-muted)',
                borderLeft: '1px solid var(--border-dark-strong)',
                paddingLeft: '18px',
              }}
            >
              Any geographic or trench-depth context appearing on this page is explicitly labeled as
              secondary context from the cited peer-reviewed literature—never presented as a
              queried database attribute.
            </p>
          </div>

          {/* Interactive Cited-Literature Depth Navigator */}
          {!loading && !error && creatures.length > 1 && (
            <div className="ow-depth-strip" aria-label="Jump to deep-sea biological finding">
              <div className="ow-detail-label" style={{ marginBottom: 0 }}>
                Specimen Quick-Jump · Cited Literature Depth Context (Not DB Columns)
              </div>
              <div className="ow-depth-strip-grid">
                {creatures.map((item) => {
                  const ctx = getCreatureEditorialContext(item.finding_id);
                  return (
                    <button
                      key={item.finding_id}
                      type="button"
                      className="ow-depth-jump"
                      onClick={() => jumpToFinding(item.finding_id)}
                    >
                      <span className="ow-depth-jump-zone">
                        #0{item.finding_id} · {ctx.citedDepthContext}
                      </span>
                      <span className="ow-depth-jump-name">{item.creature}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Search & Filter Controls */}
          <div className="ow-filter-panel" role="search" aria-label="Filter deep-sea findings">
            <div className="ow-filter-grid cols-4">
              <div className="ow-field">
                <label htmlFor="f4-search" className="ow-field-label">
                  Search Species, Effect, or Citation
                </label>
                <div className="ow-input-wrap">
                  <Search size={15} className="ow-input-icon" aria-hidden="true" />
                  <input
                    id="f4-search"
                    type="search"
                    className="ow-input has-icon"
                    placeholder="amphipod, Eurythenes, PET, lobster, microplastic..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>
              </div>

              <div className="ow-field">
                <label htmlFor="f4-year" className="ow-field-label">
                  Publication Year
                </label>
                <select
                  id="f4-year"
                  className="ow-select"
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

              <div className="ow-field">
                <label htmlFor="f4-confidence" className="ow-field-label">
                  Confidence
                </label>
                <select
                  id="f4-confidence"
                  className="ow-select"
                  value={confidenceFilter}
                  onChange={(e) => setConfidenceFilter(e.target.value)}
                >
                  <option value="all">All Confidence Levels</option>
                  {filterMeta.confidences.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                {hasFilters && (
                  <button type="button" className="ow-btn ow-btn-ghost" onClick={handleReset}>
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {loading && <TableSkeleton rows={4} />}
          {!loading && error && (
            <ErrorState message={error} onRetry={() => loadCreatures(undefined, true)} />
          )}
          {!loading && !error && creatures.length === 0 && (
            <EmptyState
              title="No Deep-Sea Findings Matched"
              message="Reset your active search or filters to view all four verified deep-sea biological records."
              actionLabel="Show All 4 Findings"
              onAction={handleReset}
            />
          )}

          {/* Four Image-Led Scientific Editorial Spreads */}
          {!loading && !error && creatures.length > 0 && (
            <div className="ow-marine-spreads">
              {creatures.map((item, idx) => {
                const editorial = getCreatureEditorialContext(item.finding_id);
                const isCopied = copiedId === item.finding_id;
                return (
                  <Reveal key={item.finding_id}>
                    <article
                      id={`finding-${item.finding_id}`}
                      className={`ow-marine-spread${idx % 2 === 1 ? ' is-reversed' : ''}`}
                    >
                      {/* Authentic Deep-Sea ROV Photography */}
                      <div className="ow-marine-media">
                        <img
                          src={editorial.image}
                          alt={editorial.alt}
                          width="1200"
                          height="900"
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                        />
                        <div className="ow-marine-media-bar">
                          <span>FINDING #{String(item.finding_id).padStart(2, '0')}</span>
                          <span>PUBLISHED {item.year}</span>
                        </div>
                      </div>

                      {/* Database Record & Attributed Literature Context */}
                      <div className="ow-marine-content">
                        <div>
                          <div className="ow-eyebrow" style={{ marginBottom: '8px' }}>
                            <span>RECORD 0{item.finding_id}</span>
                            <span className="ow-eyebrow-rule" aria-hidden="true" />
                            <span>{editorial.discoveryTitle}</span>
                          </div>
                          <h2 className="ow-marine-species">{item.creature}</h2>
                        </div>

                        {/* Exact Database Effect Field */}
                        <div className="ow-marine-effect-block">
                          <div className="ow-detail-label">
                            Documented Plastic Effect (Deep_sea_finding.effect)
                          </div>
                          <p className="ow-marine-effect-text">{item.effect}</p>
                        </div>

                        {/* Exact Database Metadata */}
                        <div className="ow-marine-db-meta">
                          <ConfidenceBadge value={item.confidence} />
                          <span className="ow-ocean-tag">Publication Year: {item.year}</span>
                          <span
                            className="ow-mono"
                            style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}
                          >
                            reference_id: #{item.reference_id}
                          </span>
                        </div>

                        {/* Scientific Citation & Clickable DOI */}
                        <div className="ow-marine-citation">
                          <div className="ow-detail-label">Scientific Citation (Reference table)</div>
                          <p style={{ fontSize: '0.92rem', color: 'var(--ink-primary)', fontWeight: 500 }}>
                            {item.citation}
                          </p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px' }}>
                            <DoiAnchor doi={item.doi} />
                            <button
                              type="button"
                              className={`ow-copy-btn${isCopied ? ' is-copied' : ''}`}
                              onClick={() => handleCopyCitation(item)}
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
                        </div>

                        {/* Clearly Separated Secondary Literature Context */}
                        {editorial.literatureContext && (
                          <aside className="ow-literature-note">
                            <span className="ow-literature-note-label">
                              Cited Literature Context (Not Stored as Database Columns)
                            </span>
                            <p>{editorial.literatureContext}</p>
                            <p
                              className="ow-mono"
                              style={{
                                fontSize: '0.7rem',
                                color: 'var(--ink-muted)',
                                marginTop: '6px',
                              }}
                            >
                              — {editorial.literatureSource}
                            </p>
                          </aside>
                        )}
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}

          {/* Contextual Literature Feature: Plastic Debris in the Mariana Trench */}
          <Reveal>
            <aside className="ow-trench-feature" aria-labelledby="trench-context-heading">
              <div>
                <div className="ow-eyebrow" style={{ marginBottom: '10px' }}>
                  <span>CITED LITERATURE SYNTHESIS</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Hadal Trench Context</span>
                </div>
                <h2
                  id="trench-context-heading"
                  className="ow-section-heading"
                  style={{ fontSize: 'clamp(1.15rem, 1.8vw, 1.48rem)', marginBottom: '10px' }}
                >
                  PLASTIC DEBRIS RECORDED IN THE MARIANA TRENCH
                </h2>
                <p style={{ fontSize: '0.86rem', lineHeight: 1.62, color: 'var(--ink-body)' }}>
                  Across the cited deep-sea literature synthesized in our DBSN-F2026 report, the
                  Mariana Trench illustrates how surface polymers reach the planet&apos;s deepest
                  hadal zones. Both <strong>Weston et al. (2020)</strong> (PET microfibre inside{' '}
                  <em>Eurythenes plasticus</em>) and <strong>Jamieson et al. (2019)</strong>{' '}
                  (synthetic fibre ingestion across six Pacific Rim trenches, including Challenger
                  Deep) confirm that plastic pollution is no longer confined to coastal waters or
                  surface gyres—complementing seafloor reservoir estimates of{' '}
                  <strong>3–11 million metric tonnes</strong> (Zhu et al., 2024).
                </p>
              </div>

              <div
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '20px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div className="ow-detail-label">Four Key Documented Discoveries</div>
                <ul
                  style={{
                    listStyle: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    fontSize: '0.88rem',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <li style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                    <strong>01.</strong> Hadal amphipods with ingested microplastics (72% of 90
                    sampled animals — Jamieson et al., 2019)
                  </li>
                  <li style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                    <strong>02.</strong> <em>Eurythenes plasticus</em> and PET fibres (Weston et
                    al., 2020)
                  </li>
                  <li style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                    <strong>03.</strong> Plastic debris &amp; synthetic fibres recorded in the Mariana
                    Trench (literature context: Weston et al., 2020; Jamieson et al., 2019)
                  </li>
                  <li>
                    <strong>04.</strong> Microplastics documented in deep-water crustaceans — Norway
                    lobster &amp; blue-and-red shrimp (Cau et al., 2019)
                  </li>
                </ul>
              </div>
            </aside>
          </Reveal>
        </div>
      </section>
    </>
  );
}
