import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../services/api';
import { formatNumber } from '../utils/format';
import { EditorialReveal, PageTransition } from '../components/MotionPrimitives';
import {
  ConfidenceTag,
  DoiLink,
  ErrorState,
  LoadingState,
} from '../components/StateViews';

export default function OceanInformationPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadInfo = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getDashboard();
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInfo();
  }, [loadInfo]);

  const counts = data?.counts;
  const oceans = data?.oceans || [];
  const sources = data?.estimatesBySource || [];
  const keyEstimates = data?.keyEstimates || [];
  const totalEstimates = counts?.total_estimates || 0;

  return (
    <PageTransition>
      {/* Cinematic Subpage Hero */}
      <section className="subpage-hero">
        <div
          className="subpage-hero-bg"
          style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/ocean-surface.jpg')` }}
          aria-hidden="true"
        />
        <div className="subpage-hero-scrim" aria-hidden="true" />
        <div className="container subpage-hero-inner">
          <div>
            <div className="section-index-row">
              <span className="section-num">INFO</span>
              <span className="section-rule" />
              <span className="section-kicker">Ocean Information &amp; Pathways</span>
            </div>
            <h1 className="editorial-heading-wide">
              HOW PLASTIC REACHES THE ABYSS
            </h1>
          </div>
          <p className="editorial-lead">
            From coastal waste streams and major river corridors to ocean surface gyres and deep
            benthic currents — explore the marine basins and pollution pathways catalogued inside{' '}
            <span className="mono" style={{ color: 'var(--text-pure)' }}>
              ocean_plastic_db
            </span>
            .
          </p>
        </div>
      </section>

      <section className="editorial-section abyss">
        <div className="container">
          {loading && <LoadingState message="Loading ocean basins and pollution pathways..." />}
          {!loading && error && <ErrorState message={error} onRetry={loadInfo} />}

          {!loading && !error && data && (
            <>
              {/* Section 01: Ocean Basin Catalog */}
              <EditorialReveal>
                <div className="section-index-row">
                  <span className="section-num">01</span>
                  <span className="section-rule" />
                  <span className="section-kicker">Catalogued Marine Basins (Ocean Table)</span>
                </div>

                <div className="asymmetric-intro" style={{ marginBottom: '48px' }}>
                  <h2 className="editorial-heading">
                    Six interconnected ocean basins under continuous plastic load.
                  </h2>
                  <p className="editorial-lead">
                    While the majority of scientific models estimate global or multi-basin fluxes,
                    targeted sampling surveys directly track the Pacific Ocean (Great Pacific
                    Garbage Patch) and upper Atlantic water columns.
                  </p>
                </div>

                <div className="split-3" style={{ marginBottom: '96px' }}>
                  {oceans.map((ocean, index) => (
                    <div
                      key={ocean.ocean_id}
                      style={{
                        borderTop: '1px solid var(--border-medium)',
                        paddingTop: '24px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          BASIN 0{index + 1}
                        </span>
                        <span className="tag-hairline">
                          {ocean.linked_estimates > 0
                            ? `${ocean.linked_estimates} basin-specific estimates`
                            : 'Global scope'}
                        </span>
                      </div>
                      <h3
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.35rem',
                          fontWeight: 500,
                          color: 'var(--text-pure)',
                        }}
                      >
                        {ocean.ocean_name}
                      </h3>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 300 }}>
                        Registered in <span className="mono">Ocean</span> (ID #{ocean.ocean_id}) and
                        linked via foreign key to <span className="mono">Estimate</span>.
                      </p>
                    </div>
                  ))}
                </div>
              </EditorialReveal>

              {/* Section 02: Pollution Source Pathways */}
              <EditorialReveal>
                <div className="section-index-row">
                  <span className="section-num">02</span>
                  <span className="section-rule" />
                  <span className="section-kicker">Recorded Pollution Pathways</span>
                </div>

                <div className="split-2" style={{ alignItems: 'start', marginBottom: '96px' }}>
                  <div>
                    <h2 className="editorial-heading" style={{ marginBottom: '20px' }}>
                      Land-based coastal leakage dominates the scientific record.
                    </h2>
                    <p className="editorial-lead" style={{ marginBottom: '28px' }}>
                      Across all {formatNumber(totalEstimates)} records in{' '}
                      <span className="mono">Estimate</span>, mismanaged coastal plastic waste,
                      riverine transport, sea-based fishing gear, and primary microplastics represent
                      the principal entry vectors into marine environments.
                    </p>
                    <Link to="/explorer" className="btn-outline-luxury">
                      Filter Estimates by Source Type <ArrowRight size={14} />
                    </Link>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                    {sources.slice(0, 8).map((src) => {
                      const pct =
                        totalEstimates > 0
                          ? ((src.record_count / totalEstimates) * 100).toFixed(1)
                          : 0;
                      return (
                        <div
                          key={src.source_type}
                          style={{
                            borderBottom: '1px solid var(--border-hairline)',
                            paddingBottom: '14px',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '16px',
                              fontSize: '0.86rem',
                              marginBottom: '8px',
                            }}
                          >
                            <span style={{ color: 'var(--text-primary)' }}>{src.source_type}</span>
                            <span className="mono" style={{ color: 'var(--accent-ice)', whiteSpace: 'nowrap' }}>
                              {src.record_count} ({pct}%)
                            </span>
                          </div>
                          <div
                            style={{
                              width: '100%',
                              height: '2px',
                              background: 'rgba(255,255,255,0.08)',
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: '#ffffff',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </EditorialReveal>

              {/* Section 03: Landmark Marine Estimates */}
              <EditorialReveal>
                <div className="section-index-row">
                  <span className="section-num">03</span>
                  <span className="section-rule" />
                  <span className="section-kicker">Key Scientific Findings</span>
                </div>

                <div className="asymmetric-intro" style={{ marginBottom: '44px' }}>
                  <h2 className="editorial-heading">
                    Headline evidence from global surveys and transport models.
                  </h2>
                  <div style={{ justifySelf: 'start' }}>
                    <Link to="/research" className="btn-outline-luxury">
                      Inspect Production &amp; Regional Trends <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>

                <div className="editorial-index-list">
                  {keyEstimates.map((est) => (
                    <div
                      key={est.estimate_id}
                      className="editorial-index-row"
                      style={{ gridTemplateColumns: '130px minmax(0, 1.4fr) minmax(180px, 0.7fr) auto' }}
                    >
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-ice)' }}>
                        {est.period}
                      </span>
                      <div>
                        <div style={{ fontSize: '0.94rem', color: 'var(--text-pure)', marginBottom: '4px' }}>
                          {est.measure}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {est.citation}
                        </div>
                      </div>
                      <div className="mono">
                        <div style={{ color: 'var(--text-pure)', fontSize: '0.92rem' }}>
                          {est.value}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                          {est.unit}
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                        <ConfidenceTag value={est.confidence} />
                        <DoiLink doi={est.doi} labelOverride="Source DOI" />
                      </div>
                    </div>
                  ))}
                </div>
              </EditorialReveal>
            </>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
