import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  Fish,
  Globe2,
  Pause,
  Play,
  TrendingUp,
} from 'lucide-react';
import api from '../services/api';
import {
  extractAuthorKeyword,
  formatNumber,
  formatSignedNumber,
  getCreatureEditorialContext,
} from '../utils/format';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { Reveal } from '../components/Reveal';
import {
  ConfidenceBadge,
  DoiAnchor,
  ErrorState,
  LoadingState,
} from '../components/StateViews';
import {
  GlobalProductionChart,
  RegionalComparisonChart,
} from '../components/ProductionCharts';

const CHART_TABS = [
  { id: 'annual', label: 'Global Output (Mt)' },
  { id: 'yoy', label: 'YoY Change' },
  { id: 'cumulative', label: 'Cumulative' },
  { id: 'regional', label: 'Regional Share (F3)' },
];

const HERO_BUBBLES = [
  { left: '14%', size: 6, dur: '13s', delay: '0s', drift: '14px' },
  { left: '38%', size: 8, dur: '16s', delay: '-4s', drift: '-18px' },
  { left: '51%', size: 5, dur: '11s', delay: '-7s', drift: '12px' },
  { left: '63%', size: 9, dur: '18s', delay: '-2s', drift: '-12px' },
  { left: '78%', size: 6, dur: '14s', delay: '-9s', drift: '16px' },
  { left: '89%', size: 7, dur: '15s', delay: '-5s', drift: '-14px' },
];

const PATHWAY_STAGES = [
  {
    step: '01 · PRODUCTION',
    title: 'Industrial Output',
    text: 'Annual polymer manufacturing expanded from 265 Mt (2010) to 367 Mt (2020).',
    to: '/production',
  },
  {
    step: '02 · COASTAL & RIVERS',
    title: 'Land-to-Sea Leakage',
    text: 'Mismanaged coastal plastic waste and river networks carry millions of tonnes seaward.',
    to: '/ocean-issues',
  },
  {
    step: '03 · PELAGIC GYRES',
    title: 'Surface Fragmentation',
    text: 'UV exposure and swells fracture floating debris into persistent microplastic plumes.',
    to: '/ocean-issues',
  },
  {
    step: '04 · HADAL FLOOR',
    title: 'Deep-Sea Accumulation',
    text: 'Bottom currents funnel synthetic fibres into trench habitats & benthic organisms.',
    to: '/marine-life',
  },
];

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [spotIndex, setSpotIndex] = useState(0);
  const [spotPaused, setSpotPaused] = useState(false);
  const [depthIndex, setDepthIndex] = useState(0);
  const [chartTab, setChartTab] = useState('annual');
  const [selectedYear, setSelectedYear] = useState(2020);
  const [isPlayingTimeline, setIsPlayingTimeline] = useState(false);

  const loadDashboard = useCallback(async (signal, bypassCache = false) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getDashboard({ signal, bypassCache });
      setData(response.data);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal, false);
    return () => controller.abort();
  }, [loadDashboard]);

  const counts = data?.counts;
  const prodSummary = data?.productionSummary;
  const prodSeries = data?.productionYearly || [];
  const regionalRows = data?.regionalComparison || [];
  const creatures = data?.creatures || [];
  const keyEstimates = data?.keyEstimates || [];
  const references = data?.references || [];

  // Auto-advance the hero ROV spotlight every 6s (pauses on hover/focus or reduced motion)
  useEffect(() => {
    if (creatures.length <= 1 || spotPaused) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const timer = setInterval(() => {
      setSpotIndex((prev) => (prev + 1) % creatures.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [creatures.length, spotPaused]);

  // Interactive 2010–2020 timeline playback on the Data Pulse chart
  useEffect(() => {
    if (!isPlayingTimeline || prodSeries.length === 0 || chartTab === 'regional') {
      return undefined;
    }

    const timer = setInterval(() => {
      setSelectedYear((curr) => {
        const idx = prodSeries.findIndex((r) => r.year === curr);
        const nextIdx = idx < 0 || idx >= prodSeries.length - 1 ? 0 : idx + 1;
        return prodSeries[nextIdx].year;
      });
    }, 850);

    return () => clearInterval(timer);
  }, [isPlayingTimeline, prodSeries, chartTab]);

  const togglePlayback = () => {
    if (chartTab === 'regional') setChartTab('annual');
    setIsPlayingTimeline((prev) => {
      const next = !prev;
      if (next && prodSeries.length > 0 && selectedYear === prodSeries[prodSeries.length - 1].year) {
        setSelectedYear(prodSeries[0].year);
      }
      return next;
    });
  };

  const activeYearRow = useMemo(
    () => prodSeries.find((r) => r.year === selectedYear) || prodSeries[prodSeries.length - 1] || null,
    [prodSeries, selectedYear]
  );

  const oceanEntryEstimate = useMemo(
    () => keyEstimates.find((e) => e.estimate_id === 1) || keyEstimates[0] || null,
    [keyEstimates]
  );

  const featuredSpot = creatures[spotIndex] || null;
  const featuredSpotCtx = featuredSpot
    ? getCreatureEditorialContext(featuredSpot.finding_id)
    : null;

  const activeDepthFinding = creatures[depthIndex] || creatures[0] || null;
  const activeDepthCtx = activeDepthFinding
    ? getCreatureEditorialContext(activeDepthFinding.finding_id)
    : null;

  const stepSpotlight = (delta) => {
    if (creatures.length === 0) return;
    setSpotIndex((prev) => (prev + delta + creatures.length) % creatures.length);
  };

  const scaleLedgerRows = useMemo(() => {
    if (!data) return [];
    const rows = [];

    if (prodSummary) {
      rows.push({
        id: 'prod-2020',
        index: '01',
        figure: formatNumber(prodSummary.latest_production_mt, 0),
        unit: `Million Tonnes · ${prodSummary.end_year}`,
        copy: (
          <>
            <strong>Annual global plastic production</strong> climbed{' '}
            {formatSignedNumber(prodSummary.overall_growth_pct, 1, '%')} over the decade from{' '}
            {formatNumber(prodSummary.start_production_mt, 0)} Mt in {prodSummary.start_year},
            peaking at {formatNumber(prodSummary.peak_production_mt, 0)} Mt in{' '}
            {prodSummary.peak_year}.
          </>
        ),
        tag: 'Function F2 · Plastic_production',
        source: `Cumulative 2010–2020: ${formatNumber(prodSummary.cumulative_mt, 0)} Mt`,
        to: '/production',
      });
    }

    keyEstimates.slice(0, 3).forEach((est, idx) => {
      rows.push({
        id: `est-${est.estimate_id}`,
        index: String(idx + 2).padStart(2, '0'),
        figure: est.value,
        unit: `${est.unit} · ${est.period}`,
        copy: (
          <>
            <strong>{est.measure}</strong> — Pathway: {est.source_type}. Preserved verbatim from{' '}
            <span className="ow-mono">Estimate #{est.estimate_id}</span>.
          </>
        ),
        tag: `Function F1 · ${est.confidence}`,
        source: est.citation,
        to: '/ocean-issues',
      });
    });

    return rows;
  }, [data, prodSummary, keyEstimates]);

  const researchModules = [
    {
      code: 'F1',
      icon: Database,
      title: 'Ocean Issues',
      desc: 'Search & filter 45 verbatim scientific plastic leakage, floating stock, and projection estimates.',
      meta: counts ? `${counts.total_estimates} records` : '45 records',
      to: '/ocean-issues',
    },
    {
      code: 'F2',
      icon: TrendingUp,
      title: 'Global Output',
      desc: 'MySQL 8.0 window analytics (LAG & SUM OVER) tracking annual and cumulative polymer output.',
      meta: counts ? `${counts.production_years} years` : '2010–2020',
      to: '/production',
    },
    {
      code: 'F3',
      icon: Globe2,
      title: 'Regional Share',
      desc: 'Verified Europe, China, and North America production volumes and global output shares.',
      meta: counts ? `${counts.total_regional_records} benchmarks` : '3 regions',
      to: '/production',
    },
    {
      code: 'F4',
      icon: Fish,
      title: 'Marine Life',
      desc: 'Peer-reviewed ROV biological records documenting PET fibres and microplastics in deep-sea taxa.',
      meta: counts ? `${counts.total_creatures} findings` : '4 findings',
      to: '/marine-life',
    },
    {
      code: 'F5',
      icon: BookOpen,
      title: 'Research Library',
      desc: 'Deduplicated scientific bibliography with live SQL record counts, copy citations, and DOI links.',
      meta: counts ? `${counts.total_references} papers` : '18 sources',
      to: '/research',
    },
  ];

  return (
    <>
      {/* ====================================================================
          HERO — LIVING FULL-BLEED UNDERWATER BATHYMETRIC CANVAS
         ==================================================================== */}
      <section className="ow-hero" aria-label="Ocean Watch Introduction">
        <div className="ow-hero-media-bg" aria-hidden="true">
          <img
            src={`${import.meta.env.BASE_URL}images/hero-diver.jpg`}
            alt=""
            width="1920"
            height="1080"
            decoding="sync"
          />
        </div>
        <div className="ow-hero-caustics" aria-hidden="true" />
        <div className="ow-bubbles" aria-hidden="true">
          {HERO_BUBBLES.map((b, i) => (
            <span
              key={i}
              className="ow-bubble"
              style={{
                left: b.left,
                width: `${b.size}px`,
                height: `${b.size}px`,
                '--dur': b.dur,
                '--delay': b.delay,
                '--drift': b.drift,
              }}
            />
          ))}
        </div>
        <div className="ow-hero-scrim" aria-hidden="true" />
        <div className="ow-hero-gridlines" aria-hidden="true" />

        <div className="ow-container ow-hero-inner">
          <div>
            <div className="ow-hero-kicker">
              <Compass size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>DBSN-F2026 · MARINE RESEARCH ARCHIVE · 2010–2020</span>
            </div>

            <h1 className="ow-hero-title">
              UNDERSTANDING
              <br />
              WHAT LIES{' '}
              <span className="ow-hero-title-accent">BENEATH.</span>
            </h1>

            <p className="ow-hero-desc">
              A high-precision oceanographic research atlas uniting ten years of global plastic
              production, coastal-to-abyssal leakage estimates, and peer-reviewed deep-sea
              biological evidence—queried live from MySQL 8.0.
            </p>

            <div className="ow-hero-actions">
              <Link to="/ocean-issues" className="ow-btn ow-btn-cyan">
                <span>Explore Pollution Estimates</span>
                <ArrowRight size={15} className="ow-icon-shift" aria-hidden="true" />
              </Link>
              <Link to="/production" className="ow-btn ow-btn-outline-light">
                <span>Analyze Production Data</span>
              </Link>
            </div>
          </div>

          {/* Auto-Advancing Deep-Sea ROV Spotlight Card */}
          <aside
            className="ow-hero-spotlight"
            aria-label="Featured Deep-Sea Biological Finding"
            onMouseEnter={() => setSpotPaused(true)}
            onMouseLeave={() => setSpotPaused(false)}
            onFocus={() => setSpotPaused(true)}
            onBlur={() => setSpotPaused(false)}
          >
            {creatures.length > 1 && (
              <div className="ow-spot-progress-track" aria-hidden="true">
                <div key={spotIndex} className="ow-spot-progress-fill" />
              </div>
            )}

            <div className="ow-hero-spot-media">
              <img
                key={featuredSpotCtx ? featuredSpotCtx.image : 'default'}
                src={featuredSpotCtx ? featuredSpotCtx.image : `${import.meta.env.BASE_URL}images/creature-1.jpg`}
                alt={featuredSpotCtx ? featuredSpotCtx.alt : 'Deep-sea marine research specimen'}
                width="640"
                height="360"
                decoding="async"
              />
              <span className="ow-hero-spot-badge">
                {featuredSpot
                  ? `F4 · FINDING #0${featuredSpot.finding_id} · ${featuredSpot.year}`
                  : 'DEEP-SEA ROV ARCHIVE'}
              </span>

              {creatures.length > 1 && (
                <div className="ow-hero-spot-controls">
                  <button
                    type="button"
                    className="ow-spot-arrow"
                    onClick={() => stepSpotlight(-1)}
                    aria-label="Previous deep-sea finding"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="ow-spot-arrow"
                    onClick={() => stepSpotlight(1)}
                    aria-label="Next deep-sea finding"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>

            <div className="ow-hero-spot-body">
              <div className="ow-hero-spot-head">
                <span>LATEST DEEP-SEA EVIDENCE</span>
                {creatures.length > 0 && (
                  <span>
                    0{spotIndex + 1} / 0{creatures.length}
                  </span>
                )}
              </div>

              <h2 className="ow-hero-spot-title">
                {featuredSpot
                  ? featuredSpot.creature
                  : loading
                  ? 'Retrieving deep-sea findings...'
                  : 'Connect ocean_plastic_db to inspect live findings'}
              </h2>

              <p className="ow-hero-spot-text">
                {featuredSpot
                  ? featuredSpot.effect
                  : 'Verified peer-reviewed observations of synthetic fibres and microplastics in abyssal and hadal marine taxa.'}
              </p>

              <Link to="/marine-life" className="ow-hero-spot-link">
                <span>Inspect Marine Life Records</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Live Animated Telemetry Ribbon */}
        <div className="ow-container">
          <div className="ow-hero-telemetry" aria-label="Live Database Telemetry Summary">
            <div className="ow-telemetry-item">
              <span className="ow-telemetry-label">Global Output (2020)</span>
              <span className="ow-telemetry-val">
                {prodSummary ? (
                  <AnimatedNumber value={prodSummary.latest_production_mt} suffix=" Mt" />
                ) : (
                  '—'
                )}
              </span>
              <span className="ow-telemetry-sub">
                {prodSummary
                  ? `${formatSignedNumber(prodSummary.overall_growth_pct, 1, '%')} vs. ${prodSummary.start_year}`
                  : 'Function F2'}
              </span>
            </div>

            <div className="ow-telemetry-item">
              <span className="ow-telemetry-label">Decade Cumulative</span>
              <span className="ow-telemetry-val">
                {prodSummary ? (
                  <AnimatedNumber value={prodSummary.cumulative_mt} suffix=" Mt" />
                ) : (
                  '—'
                )}
              </span>
              <span className="ow-telemetry-sub">
                {counts ? `${counts.production_years} consecutive years` : '2010–2020 total'}
              </span>
            </div>

            <div className="ow-telemetry-item">
              <span className="ow-telemetry-label">Land-to-Ocean Flux</span>
              <span className="ow-telemetry-val">
                {oceanEntryEstimate ? oceanEntryEstimate.value.split('(')[0].trim() : '—'}
              </span>
              <span className="ow-telemetry-sub">
                {oceanEntryEstimate ? oceanEntryEstimate.unit : 'Estimate #01'}
              </span>
            </div>

            <div className="ow-telemetry-item">
              <span className="ow-telemetry-label">Verified Archive</span>
              <span className="ow-telemetry-val">
                {counts ? (
                  <AnimatedNumber value={counts.total_estimates} suffix=" Estimates" />
                ) : (
                  '—'
                )}
              </span>
              <span className="ow-telemetry-sub">
                {counts
                  ? `${counts.total_references} papers · ${counts.total_creatures} deep-sea records`
                  : '7 MySQL 8.0 tables'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 01 — OCEAN PATHWAY PANORAMA + SCALE OF THE PROBLEM
         ==================================================================== */}
      <section className="ow-section ow-section-paper">
        <div className="ow-container">
          <Reveal>
            <div className="ow-split-header">
              <div>
                <div className="ow-eyebrow">
                  <span>01</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Surface to Seafloor</span>
                </div>
                <h2 className="ow-section-heading">
                  TEN YEARS OF INDUSTRIAL SCALE, TRACED TO THE SEAFLOOR.
                </h2>
              </div>

              <p className="ow-lead">
                Every statistic below is queried directly from{' '}
                <span className="ow-mono">ocean_plastic_db</span>—preserving reported scientific
                uncertainty ranges verbatim alongside primary citations.
              </p>
            </div>

            {/* Panoramic Visual Ocean Pathway Feature */}
            <div className="ow-visual-feature">
              <div className="ow-visual-feature-media">
                <img
                  src={`${import.meta.env.BASE_URL}images/hero-aerial-ocean.jpg`}
                  alt="Aerial view of open ocean swells"
                  width="1600"
                  height="900"
                  loading="lazy"
                  decoding="async"
                />
                <div className="ow-visual-feature-scrim" aria-hidden="true" />

                <div style={{ position: 'relative', zIndex: 2, maxWidth: '50ch' }}>
                  <div className="ow-eyebrow" style={{ color: 'var(--cyan-glow)', marginBottom: '6px' }}>
                    <span>MARINE PLASTIC PATHWAY</span>
                  </div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(1.1rem, 1.8vw, 1.48rem)',
                      lineHeight: 1.1,
                      color: '#FFFFFF',
                      textTransform: 'uppercase',
                    }}
                  >
                    HOW LAND-BASED POLYMERS REACH HADAL TRENCHES
                  </h3>
                </div>

                <div className="ow-pathway-grid">
                  {PATHWAY_STAGES.map((stage) => (
                    <Link key={stage.step} to={stage.to} className="ow-pathway-card">
                      <div className="ow-pathway-step">{stage.step}</div>
                      <div className="ow-pathway-title">{stage.title}</div>
                      <p className="ow-pathway-text">{stage.text}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          {loading && <LoadingState message="Loading live research indicators from MySQL 8.0..." />}
          {!loading && error && (
            <ErrorState message={error} onRetry={() => loadDashboard(undefined, true)} />
          )}

          {!loading && !error && scaleLedgerRows.length > 0 && (
            <Reveal delay={60}>
              <div className="ow-scale-ledger">
                {scaleLedgerRows.map((row) => (
                  <Link key={row.id} to={row.to} className="ow-scale-row">
                    <span className="ow-scale-index">{row.index}</span>
                    <div className="ow-scale-figure-wrap">
                      <span className="ow-scale-figure">{row.figure}</span>
                      <span className="ow-scale-unit">{row.unit}</span>
                    </div>
                    <p className="ow-scale-copy">{row.copy}</p>
                    <div className="ow-scale-source">
                      <span className="ow-scale-source-tag">{row.tag}</span>
                      <div>{row.source}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ====================================================================
          SECTION 02 — INTERACTIVE DATA PULSE STUDIO (LIVE PLAYBACK + SVG)
         ==================================================================== */}
      <section className="ow-section ow-section-secondary ow-border-top ow-section-lazy">
        <div className="ow-container">
          <Reveal>
            <div className="ow-split-header">
              <div>
                <div className="ow-eyebrow">
                  <span>02</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Interactive Telemetry Studio</span>
                </div>
                <h2 className="ow-section-heading">
                  LIVE PRODUCTION &amp; REGIONAL ANALYTICS
                </h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '16px' }}>
                <p className="ow-lead">
                  Watch global polymer manufacturing evolve from 2010 to 2020 or switch instantly
                  to regional output shares across Europe, China, and North America—rendered with
                  zero-bloat interactive SVG.
                </p>
                <Link to="/production" className="ow-btn ow-btn-primary">
                  <span>Open Full Production Studio</span>
                  <ArrowRight size={15} className="ow-icon-shift" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>

          {!loading && !error && data && (
            <Reveal delay={60}>
              <div className="ow-chart-card">
                <div className="ow-chart-toolbar">
                  <div>
                    <h3 className="ow-chart-title">
                      {chartTab === 'annual' && 'Annual Global Plastic Production (2010–2020)'}
                      {chartTab === 'yoy' && 'Year-on-Year Production Delta (Mt)'}
                      {chartTab === 'cumulative' && 'Cumulative Decade Production (Mt)'}
                      {chartTab === 'regional' && 'Regional Share of Global Output (%)'}
                    </h3>
                    <p className="ow-chart-sub">
                      {chartTab === 'regional'
                        ? 'Function F3 · Regional_production ⋈ Ocean_location_region ⋈ Plastic_production (no missing-year interpolation)'
                        : activeYearRow
                        ? `Year ${activeYearRow.year}: ${formatNumber(
                            activeYearRow.world_production_mt,
                            0
                          )} Mt · Cumulative ${formatNumber(activeYearRow.cumulative_mt, 0)} Mt`
                        : 'Function F2 · Hover or click any year to inspect live window values'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                    {chartTab !== 'regional' && (
                      <button
                        type="button"
                        className={`ow-play-btn${isPlayingTimeline ? ' is-playing' : ''}`}
                        onClick={togglePlayback}
                      >
                        {isPlayingTimeline ? (
                          <>
                            <Pause size={13} aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play size={13} aria-hidden="true" />
                            <span>Play 2010–2020</span>
                          </>
                        )}
                      </button>
                    )}

                    <div className="ow-segmented" role="tablist" aria-label="Homepage chart metric">
                      {CHART_TABS.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={chartTab === tab.id}
                          className={`ow-seg-btn${chartTab === tab.id ? ' is-active' : ''}`}
                          onClick={() => {
                            setChartTab(tab.id);
                            if (tab.id === 'regional') setIsPlayingTimeline(false);
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {chartTab === 'regional' ? (
                  <RegionalComparisonChart rows={regionalRows} mode="pct" />
                ) : (
                  <GlobalProductionChart
                    rows={prodSeries}
                    metric={chartTab}
                    selectedYear={selectedYear}
                    onSelectYear={(yr) => {
                      setIsPlayingTimeline(false);
                      setSelectedYear(yr);
                    }}
                  />
                )}
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ====================================================================
          SECTION 03 — INTERACTIVE ABYSSAL DEEP-SEA EXPLORER (DARK REGISTER)
         ==================================================================== */}
      <section className="ow-section ow-section-deep ow-section-lazy">
        <div className="ow-container">
          <Reveal>
            <div className="ow-split-header">
              <div>
                <div className="ow-eyebrow">
                  <span>03</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Function F4 · Deep_sea_finding</span>
                </div>
                <h2 className="ow-section-heading">
                  PLASTIC EVIDENCE IN EARTH&apos;S DEEPEST TRENCHES
                </h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '16px' }}>
                <p className="ow-lead">
                  Select any of the four peer-reviewed biological findings below to inspect ROV
                  documentation, exact database records, and attributed study citations.
                </p>
                <Link to="/marine-life" className="ow-btn ow-btn-cyan">
                  <span>Explore All Marine Life Spreads</span>
                  <ArrowRight size={15} className="ow-icon-shift" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>

          {!loading && !error && creatures.length > 0 && activeDepthFinding && activeDepthCtx && (
            <Reveal delay={70}>
              <div className="ow-depth-explorer">
                {/* Interactive Specimen Selector Rail */}
                <div className="ow-depth-rail" role="tablist" aria-label="Deep-sea findings selector">
                  {creatures.map((item, idx) => {
                    const ctx = getCreatureEditorialContext(item.finding_id);
                    const isActive = idx === depthIndex;
                    return (
                      <button
                        key={item.finding_id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`ow-depth-tab${isActive ? ' is-active' : ''}`}
                        onClick={() => setDepthIndex(idx)}
                      >
                        <span className="ow-depth-tab-meta">
                          <span>FINDING #0{item.finding_id}</span>
                          <span>{item.year}</span>
                        </span>
                        <span className="ow-depth-tab-title">{item.creature}</span>
                        <span style={{ fontSize: '0.76rem', opacity: 0.78 }}>
                          {ctx.citedDepthContext}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Active ROV Stage (key triggers smooth transition on switch) */}
                <article
                  key={activeDepthFinding.finding_id}
                  className="ow-depth-stage"
                  role="tabpanel"
                >
                  <div className="ow-depth-stage-media">
                    <img
                      src={activeDepthCtx.image}
                      alt={activeDepthCtx.alt}
                      width="900"
                      height="675"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="ow-depth-stage-caption">
                      <span>RECORD #0{activeDepthFinding.finding_id}</span>
                      <span>PUBLISHED {activeDepthFinding.year}</span>
                    </div>
                  </div>

                  <div className="ow-depth-stage-body">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                        <ConfidenceBadge value={activeDepthFinding.confidence} />
                        <span
                          className="ow-mono"
                          style={{ fontSize: '0.7rem', color: 'var(--cyan-glow)' }}
                        >
                          {activeDepthCtx.discoveryTitle}
                        </span>
                      </div>

                      <h3
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: 'clamp(1.15rem, 1.65vw, 1.4rem)',
                          lineHeight: 1.15,
                          color: '#FFFFFF',
                        }}
                      >
                        {activeDepthFinding.creature}
                      </h3>

                      <blockquote className="ow-depth-quote">
                        {activeDepthFinding.effect}
                      </blockquote>

                      {activeDepthCtx.literatureContext && (
                        <div className="ow-depth-lit-note">
                          <div
                            className="ow-mono"
                            style={{
                              fontSize: '0.64rem',
                              letterSpacing: '0.1em',
                              textTransform: 'uppercase',
                              color: 'var(--cyan-glow)',
                              marginBottom: '4px',
                            }}
                          >
                            Cited Study Context (Not Stored as DB Columns)
                          </div>
                          {activeDepthCtx.literatureContext}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        paddingTop: '14px',
                        borderTop: '1px solid var(--border-dark)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <p style={{ fontSize: '0.84rem', color: 'var(--ink-on-dark-muted)' }}>
                        {activeDepthFinding.citation}
                      </p>
                      <div>
                        <DoiAnchor doi={activeDepthFinding.doi} />
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ====================================================================
          SECTION 04 — FIVE RELATIONAL MODULES & BIBLIOGRAPHY PREVIEW
         ==================================================================== */}
      <section className="ow-section ow-section-paper ow-section-lazy">
        <div className="ow-container">
          <Reveal>
            <div className="ow-split-header">
              <div>
                <div className="ow-eyebrow">
                  <span>04</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Relational Platform Architecture</span>
                </div>
                <h2 className="ow-section-heading">FIVE LIVE DATABASE FUNCTIONS (F1–F5)</h2>
              </div>

              <p className="ow-lead">
                Navigate directly into each normalized research module backed by parameterized
                Express REST endpoints over the 7-table MySQL schema.
              </p>
            </div>

            <div className="ow-directory-grid" style={{ marginBottom: 'clamp(28px, 4vw, 44px)' }}>
              {researchModules.map((mod) => {
                const IconComp = mod.icon;
                return (
                  <Link key={mod.code} to={mod.to} className="ow-module-card">
                    <div>
                      <span className="ow-module-icon" aria-hidden="true">
                        <IconComp size={16} strokeWidth={1.8} />
                      </span>
                      <div className="ow-module-code">
                        <span>{mod.code}</span>
                        <span>{mod.meta}</span>
                      </div>
                      <h3 className="ow-module-title" style={{ marginTop: '10px' }}>
                        {mod.title}
                      </h3>
                      <p className="ow-module-desc" style={{ marginTop: '8px' }}>
                        {mod.desc}
                      </p>
                    </div>
                    <span className="ow-module-foot">
                      <span>Open module</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </Reveal>

          {!loading && !error && references.length > 0 && (
            <Reveal delay={60}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: '16px',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <div className="ow-eyebrow" style={{ marginBottom: '8px' }}>
                    <span>PRIMARY LITERATURE</span>
                    <span className="ow-eyebrow-rule" aria-hidden="true" />
                    <span>Function F5</span>
                  </div>
                  <h3 className="ow-section-heading" style={{ fontSize: 'clamp(1.15rem, 1.75vw, 1.48rem)' }}>
                    MOST-LINKED SCIENTIFIC SOURCES
                  </h3>
                </div>
                <Link to="/research" className="ow-btn ow-btn-secondary">
                  <span>View All {counts?.total_references || 18} References</span>
                  <ArrowRight size={14} className="ow-icon-shift" aria-hidden="true" />
                </Link>
              </div>

              <div className="ow-bib-list">
                {references.slice(0, 5).map((ref) => {
                  const authorParam = encodeURIComponent(extractAuthorKeyword(ref.citation));
                  return (
                    <article key={ref.reference_id} className="ow-bib-row">
                      <span className="ow-bib-num">
                        [{String(ref.reference_id).padStart(2, '0')}]
                      </span>
                      <p className="ow-bib-citation">{ref.citation}</p>
                      <div className="ow-bib-links">
                        {ref.estimate_records > 0 && (
                          <Link
                            to={`/ocean-issues?q=${authorParam}`}
                            className="ow-bib-count-pill"
                          >
                            {ref.estimate_records}{' '}
                            {ref.estimate_records === 1 ? 'estimate' : 'estimates'}
                          </Link>
                        )}
                        {ref.creature_records > 0 && (
                          <Link
                            to={`/marine-life?q=${authorParam}`}
                            className="ow-bib-count-pill"
                          >
                            {ref.creature_records}{' '}
                            {ref.creature_records === 1 ? 'finding' : 'findings'}
                          </Link>
                        )}
                      </div>
                      <div className="ow-bib-actions">
                        <DoiAnchor doi={ref.doi} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ====================================================================
          SECTION 05 — CLOSING FULL-BLEED CALL TO ACTION
         ==================================================================== */}
      <section className="ow-cta-band" aria-label="Explore Ocean Watch Research">
        <img
          src={`${import.meta.env.BASE_URL}images/cta-ocean.jpg`}
          alt=""
          className="ow-cta-bg"
          width="1920"
          height="1080"
          loading="lazy"
          decoding="async"
          aria-hidden="true"
        />
        <div className="ow-cta-scrim" aria-hidden="true" />

        <div className="ow-container ow-cta-inner">
          <div className="ow-eyebrow" style={{ color: 'var(--cyan-glow)', marginBottom: 0 }}>
            <span>UN SDG 14 · LIFE BELOW WATER</span>
          </div>
          <h2 className="ow-display-title" style={{ color: '#FFFFFF', maxWidth: '18ch' }}>
            EVERY RECORD TRACES TO PUBLISHED SCIENCE.
          </h2>
          <p className="ow-lead" style={{ color: 'var(--ink-on-dark-muted)', textAlign: 'center' }}>
            Inspect ten years of verified plastic production, coastal leakage estimates, and
            deep-sea trench discoveries—transparently audited with zero fabricated values.
          </p>
          <div className="ow-cta-actions">
            <Link to="/ocean-issues" className="ow-btn ow-btn-cyan">
              <span>Launch Ocean Issues Explorer</span>
              <ArrowRight size={15} className="ow-icon-shift" aria-hidden="true" />
            </Link>
            <Link to="/about" className="ow-btn ow-btn-outline-light">
              <span>Read Methodology &amp; Schema</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
