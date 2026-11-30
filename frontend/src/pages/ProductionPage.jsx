import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Pause, Play, RotateCcw } from 'lucide-react';
import api from '../services/api';
import { exportRowsToCsv, formatNumber, formatSignedNumber } from '../utils/format';
import { Reveal } from '../components/Reveal';
import { EmptyState, ErrorState, TableSkeleton } from '../components/StateViews';
import { GlobalProductionChart, RegionalComparisonChart } from '../components/ProductionCharts';

export default function ProductionPage() {
  // F2 Global Production State
  const [prodRows, setProdRows] = useState([]);
  const [prodSummary, setProdSummary] = useState(null);
  const [loadingF2, setLoadingF2] = useState(true);
  const [errorF2, setErrorF2] = useState(null);
  const [chartMetric, setChartMetric] = useState('annual'); // annual | yoy | cumulative
  const [selectedYear, setSelectedYear] = useState(2020);
  const [isPlaying, setIsPlaying] = useState(false);

  // F3 Regional Comparison State
  const [regYear, setRegYear] = useState('all');
  const [regName, setRegName] = useState('all');
  const [regMode, setRegMode] = useState('mt'); // mt | pct
  const [regRows, setRegRows] = useState([]);
  const [regFilters, setRegFilters] = useState({ years: [], regions: [] });
  const [loadingF3, setLoadingF3] = useState(true);
  const [errorF3, setErrorF3] = useState(null);

  const loadF2 = useCallback(async (signal, bypassCache = false) => {
    setLoadingF2(true);
    setErrorF2(null);
    try {
      const res = await api.getProductionYearly({ signal, bypassCache });
      const data = res.data || [];
      setProdRows(data);
      setProdSummary(res.summary || null);
      if (data.length > 0) {
        setSelectedYear((prev) =>
          data.some((r) => r.year === prev) ? prev : data[data.length - 1].year
        );
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      setErrorF2(err.message);
    } finally {
      setLoadingF2(false);
    }
  }, []);

  const loadF3 = useCallback(
    async (signal, bypassCache = false) => {
      setLoadingF3(true);
      setErrorF3(null);
      try {
        const res = await api.getRegions(
          { year: regYear, region: regName },
          { signal, bypassCache }
        );
        setRegRows(res.data || []);
        if (res.filters) setRegFilters(res.filters);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        setErrorF3(err.message);
      } finally {
        setLoadingF3(false);
      }
    },
    [regYear, regName]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadF2(controller.signal, false);
    return () => controller.abort();
  }, [loadF2]);

  useEffect(() => {
    const controller = new AbortController();
    loadF3(controller.signal, false);
    return () => controller.abort();
  }, [loadF3]);

  const activeYearRecord = useMemo(
    () => prodRows.find((r) => r.year === selectedYear) || prodRows[prodRows.length - 1] || null,
    [prodRows, selectedYear]
  );

  // Interactive 2010–2020 decade playback
  useEffect(() => {
    if (!isPlaying || prodRows.length === 0) return undefined;
    const timer = setInterval(() => {
      setSelectedYear((curr) => {
        const idx = prodRows.findIndex((r) => r.year === curr);
        const nextIdx = idx < 0 || idx >= prodRows.length - 1 ? 0 : idx + 1;
        return prodRows[nextIdx].year;
      });
    }, 850);
    return () => clearInterval(timer);
  }, [isPlaying, prodRows]);

  const togglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next && prodRows.length > 0 && selectedYear === prodRows[prodRows.length - 1].year) {
        setSelectedYear(prodRows[0].year);
      }
      return next;
    });
  };

  const resetRegionalFilters = () => {
    setRegYear('all');
    setRegName('all');
  };

  const exportF2Csv = () => {
    exportRowsToCsv(
      'oceanwatch-global-production-2010-2020.csv',
      [
        { key: 'year', label: 'Year' },
        { key: 'world_production_mt', label: 'World Production (Mt)' },
        { key: 'yearly_change_mt', label: 'YoY Change (Mt)' },
        { key: 'yearly_change_pct', label: 'YoY Change (%)' },
        { key: 'cumulative_mt', label: 'Cumulative Production (Mt)' },
      ],
      prodRows
    );
  };

  const exportF3Csv = () => {
    exportRowsToCsv(
      'oceanwatch-regional-production-f3.csv',
      [
        { key: 'year', label: 'Year' },
        { key: 'region', label: 'Region' },
        { key: 'regional_production_mt', label: 'Regional Output (Mt)' },
        { key: 'world_production_mt', label: 'Global Output (Mt)' },
        { key: 'share_of_world_pct', label: 'Share of World (%)' },
        { key: 'note', label: 'Source Note' },
      ],
      regRows
    );
  };

  return (
    <>
      {/* Editorial Masthead */}
      <section className="ow-page-masthead">
        <img
          src={`${import.meta.env.BASE_URL}images/hero-aerial-ocean.jpg`}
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
                <span>FUNCTIONS F2 &amp; F3</span>
                <span className="ow-eyebrow-rule" aria-hidden="true" />
                <span>Plastic_production · Regional_production</span>
              </div>
              <h1 className="ow-display-title">PLASTIC PRODUCTION</h1>
            </div>

            <p className="ow-lead">
              A decade of global polymer manufacturing from 2010 to 2020 computed live via MySQL
              8.0 window functions, paired with regional share benchmarks across Europe, China, and
              North America.
            </p>
          </div>

          <div className="ow-masthead-meta">
            <span>WINDOW SQL: LAG() &amp; SUM() OVER (ORDER BY year)</span>
            <span>TIMEFRAME: 2010–2020 (11 Annual Benchmarks)</span>
            <span>REGIONS: Europe · China · North America</span>
          </div>
        </div>
      </section>

      {/* ====================================================================
          PART 1 — GLOBAL PRODUCTION (FUNCTION F2)
         ==================================================================== */}
      <section className="ow-section ow-section-paper" aria-labelledby="f2-heading">
        <div className="ow-container">
          <Reveal>
            <div className="ow-split-header">
              <div>
                <div className="ow-eyebrow">
                  <span>FUNCTION F2</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Global Output Trajectory</span>
                </div>
                <h2 id="f2-heading" className="ow-section-heading">
                  GLOBAL PRODUCTION (2010–2020)
                </h2>
              </div>

              <p className="ow-lead">
                Select any year below or click points directly on the chart to inspect annual
                output, year-on-year change in million tonnes, annual percentage change, and
                running cumulative production.
              </p>
            </div>
          </Reveal>

          {loadingF2 && <TableSkeleton rows={5} />}
          {!loadingF2 && errorF2 && (
            <ErrorState message={errorF2} onRetry={() => loadF2(undefined, true)} />
          )}

          {!loadingF2 && !errorF2 && prodSummary && (
            <>
              {/* Editorial Summary Strip */}
              <div className="ow-kpi-strip">
                <div className="ow-kpi-cell">
                  <div className="ow-kpi-label">2010 Baseline</div>
                  <div className="ow-kpi-num">{formatNumber(prodSummary.start_production_mt, 0)} Mt</div>
                  <div className="ow-kpi-note">Opening year in Plastic_production</div>
                </div>

                <div className="ow-kpi-cell">
                  <div className="ow-kpi-label">2020 Output</div>
                  <div className="ow-kpi-num">{formatNumber(prodSummary.end_production_mt, 0)} Mt</div>
                  <div className="ow-kpi-note">
                    {formatSignedNumber(prodSummary.total_growth_mt, 0)} Mt (
                    {formatSignedNumber(prodSummary.total_growth_pct, 2, '%')}) vs. 2010
                  </div>
                </div>

                <div className="ow-kpi-cell">
                  <div className="ow-kpi-label">Decade Peak ({prodSummary.peak_year})</div>
                  <div className="ow-kpi-num">{formatNumber(prodSummary.peak_production_mt, 0)} Mt</div>
                  <div className="ow-kpi-note">
                    Largest jump: {formatSignedNumber(prodSummary.largest_increase_mt, 0)} Mt (
                    {prodSummary.largest_increase_year})
                  </div>
                </div>

                <div className="ow-kpi-cell">
                  <div className="ow-kpi-label">Cumulative (2010–2020)</div>
                  <div className="ow-kpi-num">{formatNumber(prodSummary.cumulative_mt, 0)} Mt</div>
                  <div className="ow-kpi-note">
                    Mean annual output: {formatNumber(prodSummary.average_annual_mt, 2)} Mt/yr
                  </div>
                </div>
              </div>

              {/* Interactive Chart Panel */}
              <div className="ow-chart-card">
                <div className="ow-chart-toolbar">
                  <div>
                    <h3 className="ow-chart-title">
                      {chartMetric === 'annual'
                        ? 'Annual Global Plastic Production (Mt)'
                        : chartMetric === 'yoy'
                        ? 'Year-on-Year Production Change (Mt)'
                        : 'Cumulative Global Plastic Production (Mt)'}
                    </h3>
                    <p className="ow-chart-sub">
                      Live SQL output from <span className="ow-mono">GET /api/production/yearly</span>{' '}
                      · Click any year to inspect exact window metrics.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className={`ow-play-btn${isPlaying ? ' is-playing' : ''}`}
                      onClick={togglePlay}
                    >
                      {isPlaying ? (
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

                    <div className="ow-segmented" role="tablist" aria-label="Production chart view">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={chartMetric === 'annual'}
                        className={`ow-seg-btn${chartMetric === 'annual' ? ' is-active' : ''}`}
                        onClick={() => setChartMetric('annual')}
                      >
                        Annual (Mt)
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={chartMetric === 'yoy'}
                        className={`ow-seg-btn${chartMetric === 'yoy' ? ' is-active' : ''}`}
                        onClick={() => setChartMetric('yoy')}
                      >
                        YoY Change
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={chartMetric === 'cumulative'}
                        className={`ow-seg-btn${chartMetric === 'cumulative' ? ' is-active' : ''}`}
                        onClick={() => setChartMetric('cumulative')}
                      >
                        Cumulative
                      </button>
                    </div>

                    <button type="button" className="ow-btn ow-btn-ghost" onClick={exportF2Csv}>
                      <Download size={13} aria-hidden="true" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                {/* Year Selector Strip */}
                <div className="ow-year-strip" role="group" aria-label="Select production year">
                  <span
                    className="ow-mono"
                    style={{
                      fontSize: '0.69rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      color: 'var(--ink-muted)',
                      marginRight: '6px',
                    }}
                  >
                    Inspect Year:
                  </span>
                  {prodRows.map((row) => (
                    <button
                      key={row.year}
                      type="button"
                      className={`ow-year-pill${selectedYear === row.year ? ' is-active' : ''}`}
                      onClick={() => setSelectedYear(row.year)}
                      aria-pressed={selectedYear === row.year}
                    >
                      {row.year}
                    </button>
                  ))}
                </div>

                {/* Live Selected Year Readout */}
                {activeYearRecord && (
                  <div className="ow-year-readout">
                    <div>
                      <div className="ow-detail-label">Selected Year</div>
                      <div
                        className="ow-mono"
                        style={{ fontSize: '1.08rem', fontWeight: 600, color: 'var(--ink-primary)' }}
                      >
                        {activeYearRecord.year}
                      </div>
                    </div>
                    <div>
                      <div className="ow-detail-label">Annual Production</div>
                      <div
                        className="ow-mono"
                        style={{ fontSize: '1.08rem', fontWeight: 600, color: 'var(--ocean-primary)' }}
                      >
                        {formatNumber(activeYearRecord.world_production_mt, 0)} Mt
                      </div>
                    </div>
                    <div>
                      <div className="ow-detail-label">Year-on-Year Delta</div>
                      <div
                        className={`ow-mono ${
                          activeYearRecord.yearly_change_mt === null
                            ? ''
                            : activeYearRecord.yearly_change_mt >= 0
                            ? 'ow-delta-pos'
                            : 'ow-delta-neg'
                        }`}
                        style={{ fontSize: '0.96rem', fontWeight: 600 }}
                      >
                        {activeYearRecord.yearly_change_mt === null
                          ? 'Baseline Year'
                          : `${formatSignedNumber(
                              activeYearRecord.yearly_change_mt,
                              0
                            )} Mt (${formatSignedNumber(
                              activeYearRecord.yearly_change_pct,
                              2,
                              '%'
                            )})`}
                      </div>
                    </div>
                    <div>
                      <div className="ow-detail-label">Cumulative (2010–{activeYearRecord.year})</div>
                      <div
                        className="ow-mono"
                        style={{ fontSize: '1.08rem', fontWeight: 600, color: 'var(--ink-primary)' }}
                      >
                        {formatNumber(activeYearRecord.cumulative_mt, 0)} Mt
                      </div>
                    </div>
                  </div>
                )}

                <GlobalProductionChart
                  rows={prodRows}
                  metric={chartMetric}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                />
              </div>

              {/* Full F2 SQL Window-Function Ledger Table (Auto Card Reflow on Mobile) */}
              <div className="ow-table-shell ow-table-responsive">
                <table className="ow-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th className="ow-text-right">World Production (Mt)</th>
                      <th className="ow-text-right">YoY Change (Mt)</th>
                      <th className="ow-text-right">YoY Change (%)</th>
                      <th className="ow-text-right">Cumulative Production (Mt)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prodRows.map((row) => (
                      <tr
                        key={row.year}
                        className={`is-clickable${selectedYear === row.year ? ' is-selected' : ''}`}
                        onClick={() => setSelectedYear(row.year)}
                      >
                        <td
                          data-label="Year"
                          className="ow-mono"
                          style={{ fontWeight: 600, color: 'var(--ink-primary)' }}
                        >
                          {row.year}
                        </td>
                        <td
                          data-label="Global Output"
                          className="ow-mono ow-text-right"
                          style={{ fontWeight: 600 }}
                        >
                          {formatNumber(row.world_production_mt, 2)} Mt
                        </td>
                        <td
                          data-label="YoY Delta (Mt)"
                          className={`ow-mono ow-text-right ${
                            row.yearly_change_mt === null
                              ? ''
                              : row.yearly_change_mt >= 0
                              ? 'ow-delta-pos'
                              : 'ow-delta-neg'
                          }`}
                        >
                          {row.yearly_change_mt === null
                            ? '—'
                            : formatSignedNumber(row.yearly_change_mt, 2)}
                        </td>
                        <td
                          data-label="YoY Delta (%)"
                          className={`ow-mono ow-text-right ${
                            row.yearly_change_pct === null
                              ? ''
                              : row.yearly_change_pct >= 0
                              ? 'ow-delta-pos'
                              : 'ow-delta-neg'
                          }`}
                        >
                          {row.yearly_change_pct === null
                            ? '—'
                            : formatSignedNumber(row.yearly_change_pct, 2, '%')}
                        </td>
                        <td data-label="Cumulative" className="ow-mono ow-text-right">
                          {formatNumber(row.cumulative_mt, 2)} Mt
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ====================================================================
          PART 2 — REGIONAL COMPARISON (FUNCTION F3)
         ==================================================================== */}
      <section
        className="ow-section ow-section-secondary ow-border-top ow-section-lazy"
        aria-labelledby="f3-heading"
      >
        <div className="ow-container">
          <Reveal>
            <div className="ow-split-header">
              <div>
                <div className="ow-eyebrow">
                  <span>FUNCTION F3</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Regional_production ⋈ Ocean_location_region ⋈ Plastic_production</span>
                </div>
                <h2 id="f3-heading" className="ow-section-heading">
                  REGIONAL COMPARISON
                </h2>
              </div>

              <p className="ow-lead">
                Compares verified regional plastic production in million tonnes and percentage share
                of world output across Europe, China, and North America without interpolating
                unrecorded years.
              </p>
            </div>
          </Reveal>

          {/* Explicit Incomplete Regional Coverage Methodology Notice */}
          <div className="ow-coverage-notice" role="note" aria-label="Regional data coverage notice">
            <h3 className="ow-coverage-title">Data Coverage Note — Incomplete Regional Series</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-body)', maxWidth: '82ch' }}>
              Regional reporting in <span className="ow-mono">Regional_production</span> reflects
              only verified figures published in the underlying industry reports. Missing years are
              intentionally left unrecorded—never invented, estimated, or zero-filled.
            </p>
            <div className="ow-coverage-grid">
              <div className="ow-coverage-item">
                <strong>Europe</strong>
                <span>2010 and 2015–2020 (7 records; 2011–2014 omitted)</span>
              </div>
              <div className="ow-coverage-item">
                <strong>China</strong>
                <span>2010 and 2020 only (2 records)</span>
              </div>
              <div className="ow-coverage-item">
                <strong>North America</strong>
                <span>2020 only (1 record)</span>
              </div>
            </div>
          </div>

          {/* F3 Filter Controls */}
          <div className="ow-filter-panel">
            <div className="ow-filter-grid cols-3">
              <div className="ow-field">
                <label htmlFor="f3-year" className="ow-field-label">
                  Recorded Benchmark Year
                </label>
                <select
                  id="f3-year"
                  className="ow-select"
                  value={regYear}
                  onChange={(e) => setRegYear(e.target.value)}
                >
                  <option value="all">All Recorded Years (2010, 2015–2020)</option>
                  {regFilters.years.map((y) => (
                    <option key={y.year} value={y.year}>
                      {y.year} (World: {formatNumber(y.world_production_mt, 0)} Mt)
                    </option>
                  ))}
                </select>
              </div>

              <div className="ow-field">
                <label htmlFor="f3-region" className="ow-field-label">
                  Region
                </label>
                <select
                  id="f3-region"
                  className="ow-select"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                >
                  <option value="all">All Regions (Europe, China, North America)</option>
                  {regFilters.regions.map((r) => (
                    <option key={r.region_id} value={r.location_name}>
                      {r.location_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ow-filter-actions" style={{ justifyContent: 'flex-end' }}>
                <div className="ow-segmented" role="tablist" aria-label="Regional metric toggle">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={regMode === 'mt'}
                    className={`ow-seg-btn${regMode === 'mt' ? ' is-active' : ''}`}
                    onClick={() => setRegMode('mt')}
                  >
                    Volume (Mt)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={regMode === 'pct'}
                    className={`ow-seg-btn${regMode === 'pct' ? ' is-active' : ''}`}
                    onClick={() => setRegMode('pct')}
                  >
                    Global Share (%)
                  </button>
                </div>

                {regRows.length > 0 && (
                  <button type="button" className="ow-btn ow-btn-ghost" onClick={exportF3Csv}>
                    <Download size={13} aria-hidden="true" />
                    <span>CSV</span>
                  </button>
                )}

                {(regYear !== 'all' || regName !== 'all') && (
                  <button
                    type="button"
                    className="ow-btn ow-btn-ghost"
                    onClick={resetRegionalFilters}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {loadingF3 && <TableSkeleton rows={4} />}
          {!loadingF3 && errorF3 && (
            <ErrorState message={errorF3} onRetry={() => loadF3(undefined, true)} />
          )}
          {!loadingF3 && !errorF3 && regRows.length === 0 && (
            <EmptyState
              title="No Regional Record for Selected Year & Region"
              message="Because regional coverage is incomplete (China: 2010 & 2020; North America: 2020 only; Europe: 2010 & 2015–2020), this specific year-region pair has no published record in ocean_plastic_db."
              actionLabel="Show All Recorded Regional Benchmarks"
              onAction={resetRegionalFilters}
            />
          )}

          {!loadingF3 && !errorF3 && regRows.length > 0 && (
            <>
              <div className="ow-chart-card">
                <div className="ow-chart-toolbar">
                  <div>
                    <h3 className="ow-chart-title">
                      {regMode === 'mt'
                        ? 'Regional Plastic Production by Recorded Benchmark Year (Mt)'
                        : 'Regional Share of Global Plastic Production (%)'}
                    </h3>
                    <p className="ow-chart-sub">
                      Computed in SQL via{' '}
                      <span className="ow-mono">
                        ROUND((rp.production_mt / p.global_mt) * 100, 2)
                      </span>
                    </p>
                  </div>
                </div>

                <RegionalComparisonChart rows={regRows} mode={regMode} />
              </div>

              <div className="ow-table-shell ow-table-responsive">
                <table className="ow-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Region</th>
                      <th className="ow-text-right">Regional Output (Mt)</th>
                      <th className="ow-text-right">Global Output (Mt)</th>
                      <th className="ow-text-right">Share of World (%)</th>
                      <th>Source &amp; Provenance Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regRows.map((row) => (
                      <tr key={`${row.region_id}-${row.year}`}>
                        <td data-label="Year" className="ow-mono" style={{ fontWeight: 600 }}>
                          {row.year}
                        </td>
                        <td data-label="Region" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                          {row.region}
                        </td>
                        <td
                          data-label="Regional Output"
                          className="ow-mono ow-text-right"
                          style={{ fontWeight: 600 }}
                        >
                          {formatNumber(row.regional_production_mt, 2)} Mt
                        </td>
                        <td data-label="Global Output" className="ow-mono ow-text-right">
                          {formatNumber(row.world_production_mt, 2)} Mt
                        </td>
                        <td
                          data-label="Share of World"
                          className="ow-mono ow-text-right"
                          style={{ fontWeight: 600, color: 'var(--ocean-primary)' }}
                        >
                          {formatNumber(row.share_of_world_pct, 2)}%
                        </td>
                        <td
                          data-label="Source Note"
                          style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', minWidth: '220px' }}
                        >
                          {row.note || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
