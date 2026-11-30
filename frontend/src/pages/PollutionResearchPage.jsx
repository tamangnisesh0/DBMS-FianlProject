import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { formatNumber, formatSignedNumber } from '../utils/format';
import { EditorialReveal, PageTransition } from '../components/MotionPrimitives';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  MinimalChartTooltip,
} from '../components/StateViews';

export default function PollutionResearchPage() {
  // F2 state
  const [productionRows, setProductionRows] = useState([]);
  const [prodSummary, setProdSummary] = useState(null);
  const [loadingF2, setLoadingF2] = useState(true);
  const [errorF2, setErrorF2] = useState(null);

  // F3 state
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [regionalRows, setRegionalRows] = useState([]);
  const [regionFilters, setRegionFilters] = useState({ years: [], regions: [] });
  const [loadingF3, setLoadingF3] = useState(true);
  const [errorF3, setErrorF3] = useState(null);

  const loadF2 = useCallback(async () => {
    setLoadingF2(true);
    setErrorF2(null);
    try {
      const response = await api.getProductionYearly();
      setProductionRows(response.data || []);
      setProdSummary(response.summary || null);
    } catch (err) {
      setErrorF2(err.message);
    } finally {
      setLoadingF2(false);
    }
  }, []);

  const loadF3 = useCallback(async () => {
    setLoadingF3(true);
    setErrorF3(null);
    try {
      const response = await api.getRegions({
        year: selectedYear,
        region: selectedRegion,
      });
      setRegionalRows(response.data || []);
      if (response.filters) setRegionFilters(response.filters);
    } catch (err) {
      setErrorF3(err.message);
    } finally {
      setLoadingF3(false);
    }
  }, [selectedYear, selectedRegion]);

  useEffect(() => {
    loadF2();
  }, [loadF2]);

  useEffect(() => {
    loadF3();
  }, [loadF3]);

  const changeRows = useMemo(
    () => productionRows.filter((item) => item.yearly_change_mt !== null),
    [productionRows]
  );

  const regionalChartByYear = useMemo(() => {
    const map = new Map();
    regionalRows.forEach((row) => {
      if (!map.has(row.year)) {
        map.set(row.year, { year: row.year, World: row.world_production_mt });
      }
      map.get(row.year)[row.region] = row.regional_production_mt;
    });
    return Array.from(map.values()).sort((a, b) => a.year - b.year);
  }, [regionalRows]);

  const shareChartByYear = useMemo(() => {
    const map = new Map();
    regionalRows.forEach((row) => {
      if (!map.has(row.year)) {
        map.set(row.year, { year: row.year });
      }
      map.get(row.year)[row.region] = row.share_of_world_pct;
    });
    return Array.from(map.values()).sort((a, b) => a.year - b.year);
  }, [regionalRows]);

  const resetRegionFilters = () => {
    setSelectedYear('all');
    setSelectedRegion('all');
  };

  return (
    <PageTransition>
      {/* Cinematic Subpage Hero */}
      <section className="subpage-hero">
        <div
          className="subpage-hero-bg"
          style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/hero-ocean.jpg')` }}
          aria-hidden="true"
        />
        <div className="subpage-hero-scrim" aria-hidden="true" />
        <div className="container subpage-hero-inner">
          <div>
            <div className="section-index-row">
              <span className="section-num">F2 · F3</span>
              <span className="section-rule" />
              <span className="section-kicker">Pollution Research &amp; Production Analytics</span>
            </div>
            <h1 className="editorial-heading-wide">
              GLOBAL &amp; REGIONAL PLASTIC OUTPUT
            </h1>
          </div>
          <p className="editorial-lead">
            Time-series production trajectories powered by MySQL 8.0{' '}
            <span className="mono" style={{ color: 'var(--text-pure)' }}>
              LAG()
            </span>{' '}
            window functions (Function F2) alongside regional share analysis across Europe, China,
            and North America (Function F3).
          </p>
        </div>
      </section>

      {/* ====================================================================
          PART I — FUNCTION F2: GLOBAL PLASTIC PRODUCTION (2010–2020)
         ==================================================================== */}
      <section className="editorial-section obsidian">
        <div className="container">
          <EditorialReveal>
            <div className="section-index-row">
              <span className="section-num">F2</span>
              <span className="section-rule" />
              <span className="section-kicker">Global Production Analysis (2010–2020)</span>
            </div>

            <div className="asymmetric-intro" style={{ marginBottom: '56px' }}>
              <h2 className="editorial-heading">
                Eleven years of global plastic manufacturing growth.
              </h2>
              <p className="editorial-lead">
                Direct result of <span className="mono">GET /api/production/yearly</span> computing
                annual tonnage, year-over-year delta in Mt, percentage growth, and cumulative sum in
                MySQL.
              </p>
            </div>
          </EditorialReveal>

          {loadingF2 && <LoadingState message="Executing F2 window function query..." />}
          {!loadingF2 && errorF2 && <ErrorState message={errorF2} onRetry={loadF2} />}

          {!loadingF2 && !errorF2 && prodSummary && (
            <>
              <div className="monumental-metrics" style={{ marginBottom: '56px' }}>
                <div className="monumental-metric">
                  <span className="metric-tag">
                    {prodSummary.start_year} → {prodSummary.end_year}
                  </span>
                  <div className="metric-figure">
                    {formatNumber(prodSummary.end_production_mt, 0)}
                    <span className="metric-unit">Mt</span>
                  </div>
                  <p className="metric-caption">
                    Started at {formatNumber(prodSummary.start_production_mt, 0)} Mt (
                    {formatSignedNumber(prodSummary.total_growth_pct, 2, '%')} net change).
                  </p>
                </div>

                <div className="monumental-metric">
                  <span className="metric-tag">Peak Annual Output</span>
                  <div className="metric-figure">
                    {formatNumber(prodSummary.peak_production_mt, 0)}
                    <span className="metric-unit">Mt</span>
                  </div>
                  <p className="metric-caption">Peak production reached in {prodSummary.peak_year}.</p>
                </div>

                <div className="monumental-metric">
                  <span className="metric-tag">Largest Annual Jump</span>
                  <div className="metric-figure">
                    {formatSignedNumber(prodSummary.largest_increase_mt, 0)}
                    <span className="metric-unit">Mt</span>
                  </div>
                  <p className="metric-caption">
                    Highest single-year increase recorded in {prodSummary.largest_increase_year}.
                  </p>
                </div>

                <div className="monumental-metric">
                  <span className="metric-tag">Cumulative Total</span>
                  <div className="metric-figure">
                    {formatNumber(prodSummary.cumulative_mt, 0)}
                    <span className="metric-unit">Mt</span>
                  </div>
                  <p className="metric-caption">
                    Mean annual output: {formatNumber(prodSummary.average_annual_mt, 2)} Mt/yr.
                  </p>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="split-2" style={{ marginBottom: '36px' }}>
                <div className="chart-panel-minimal">
                  <div className="chart-panel-head">
                    <div>
                      <h3 className="chart-panel-title">Global Production Trend (Mt)</h3>
                      <p className="chart-panel-sub">Annual output trajectory (2010–2020)</p>
                    </div>
                  </div>
                  <div className="chart-canvas">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={productionRows}
                        margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="f2Area" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.18} />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                          dataKey="year"
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          domain={['dataMin - 15', 'dataMax + 15']}
                        />
                        <Tooltip content={<MinimalChartTooltip unitSuffix=" Mt" />} />
                        <Area
                          type="monotone"
                          dataKey="world_production_mt"
                          name="World Production"
                          stroke="#ffffff"
                          strokeWidth={2}
                          fill="url(#f2Area)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="chart-panel-minimal">
                  <div className="chart-panel-head">
                    <div>
                      <h3 className="chart-panel-title">Yearly Change (Mt) &amp; Growth (%)</h3>
                      <p className="chart-panel-sub">
                        Bars: Mt change · Dashed line: % annual growth rate
                      </p>
                    </div>
                  </div>
                  <div className="chart-canvas">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={changeRows}
                        margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                          dataKey="year"
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          yAxisId="left"
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          stroke="#8ed4e6"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip content={<MinimalChartTooltip />} />
                        <Bar
                          yAxisId="left"
                          dataKey="yearly_change_mt"
                          name="Yearly Change"
                          unit=" Mt"
                          radius={[2, 2, 0, 0]}
                        >
                          {changeRows.map((entry) => (
                            <Cell
                              key={entry.year}
                              fill={
                                entry.yearly_change_mt >= 0
                                  ? 'rgba(255,255,255,0.82)'
                                  : '#e38c8c'
                              }
                            />
                          ))}
                        </Bar>
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="yearly_change_pct"
                          name="Change (%)"
                          unit="%"
                          stroke="#8ed4e6"
                          strokeDasharray="4 4"
                          strokeWidth={1.8}
                          dot={{ r: 3, fill: '#8ed4e6' }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Cumulative Chart + Full F2 Data Table */}
              <div className="chart-panel-minimal" style={{ marginBottom: '36px' }}>
                <div className="chart-panel-head">
                  <div>
                    <h3 className="chart-panel-title">
                      Cumulative Global Production (2010–2020)
                    </h3>
                    <p className="chart-panel-sub">
                      Running sum via <span className="mono">SUM(global_mt) OVER (ORDER BY year)</span>
                    </p>
                  </div>
                </div>
                <div className="chart-canvas" style={{ height: '240px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={productionRows}
                      margin={{ top: 10, right: 16, left: 6, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="f2CumArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#8ed4e6" stopOpacity={0.22} />
                          <stop offset="100%" stopColor="#8ed4e6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis
                        dataKey="year"
                        stroke="rgba(255,255,255,0.4)"
                        tick={{ fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="rgba(255,255,255,0.4)"
                        tick={{ fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<MinimalChartTooltip unitSuffix=" Mt" />} />
                      <Area
                        type="monotone"
                        dataKey="cumulative_mt"
                        name="Cumulative Output"
                        stroke="#8ed4e6"
                        strokeWidth={1.8}
                        fill="url(#f2CumArea)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="minimal-table-wrap">
                <table className="minimal-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th className="text-right">World Production (Mt)</th>
                      <th className="text-right">Yearly Change (Mt)</th>
                      <th className="text-right">Yearly Change (%)</th>
                      <th className="text-right">Cumulative Production (Mt)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productionRows.map((row) => (
                      <tr key={row.year}>
                        <td className="mono" style={{ color: 'var(--text-pure)' }}>
                          {row.year}
                        </td>
                        <td className="mono text-right" style={{ color: 'var(--text-pure)' }}>
                          {formatNumber(row.world_production_mt, 2)}
                        </td>
                        <td
                          className="mono text-right"
                          style={{
                            color:
                              row.yearly_change_mt === null
                                ? 'var(--text-muted)'
                                : row.yearly_change_mt >= 0
                                ? 'var(--signal-pos)'
                                : 'var(--signal-neg)',
                          }}
                        >
                          {formatSignedNumber(row.yearly_change_mt, 2)}
                        </td>
                        <td
                          className="mono text-right"
                          style={{
                            color:
                              row.yearly_change_pct === null
                                ? 'var(--text-muted)'
                                : row.yearly_change_pct >= 0
                                ? 'var(--signal-pos)'
                                : 'var(--signal-neg)',
                          }}
                        >
                          {formatSignedNumber(row.yearly_change_pct, 2, '%')}
                        </td>
                        <td className="mono text-right" style={{ color: 'var(--text-secondary)' }}>
                          {formatNumber(row.cumulative_mt, 2)}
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
          PART II — FUNCTION F3: REGIONAL PRODUCTION COMPARISON
         ==================================================================== */}
      <section className="editorial-section abyss">
        <div className="container">
          <EditorialReveal>
            <div className="section-index-row">
              <span className="section-num">F3</span>
              <span className="section-rule" />
              <span className="section-kicker">Regional Comparison · Europe, China, North America</span>
            </div>

            <div className="asymmetric-intro" style={{ marginBottom: '44px' }}>
              <h2 className="editorial-heading">
                Regional shifts in world plastic share.
              </h2>
              <p className="editorial-lead">
                Joined across <span className="mono">Regional_production</span>,{' '}
                <span className="mono">Ocean_location_region</span>, and{' '}
                <span className="mono">Plastic_production</span> to compute each region&apos;s exact
                percentage of global tonnage.
              </p>
            </div>
          </EditorialReveal>

          {/* Year & Region Filters */}
          <div
            className="minimal-filter-row cols-3"
            style={{ marginBottom: '36px' }}
          >
            <div className="field-group">
              <label htmlFor="f3-year-select" className="field-label">
                Filter by Recorded Year
              </label>
              <select
                id="f3-year-select"
                className="minimal-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                <option value="all">All Recorded Years</option>
                {regionFilters.years.map((y) => (
                  <option key={y.year} value={y.year}>
                    {y.year} (World: {formatNumber(y.world_production_mt, 0)} Mt)
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="f3-region-select" className="field-label">
                Filter by Region
              </label>
              <select
                id="f3-region-select"
                className="minimal-select"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
              >
                <option value="all">All Regions</option>
                {regionFilters.regions.map((r) => (
                  <option key={r.region_id} value={r.location_name}>
                    {r.location_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              {(selectedYear !== 'all' || selectedRegion !== 'all') && (
                <button type="button" className="btn-ghost-minimal" onClick={resetRegionFilters}>
                  <RotateCcw size={13} /> Reset
                </button>
              )}
            </div>
          </div>

          {loadingF3 && <LoadingState message="Executing F3 regional comparison query..." />}
          {!loadingF3 && errorF3 && <ErrorState message={errorF3} onRetry={loadF3} />}
          {!loadingF3 && !errorF3 && regionalRows.length === 0 && (
            <EmptyState
              title="No Regional Records Found for Filter"
              message="China (2010, 2020) and North America (2020) only carry published benchmark years in the dataset. Reset filters to view all recorded regional benchmarks."
              actionLabel="Show All Regions"
              onAction={resetRegionFilters}
            />
          )}

          {!loadingF3 && !errorF3 && regionalRows.length > 0 && (
            <>
              <div className="split-2" style={{ marginBottom: '36px' }}>
                <div className="chart-panel-minimal">
                  <div className="chart-panel-head">
                    <div>
                      <h3 className="chart-panel-title">Regional vs. World Production (Mt)</h3>
                      <p className="chart-panel-sub">Million metric tonnes by benchmark year</p>
                    </div>
                  </div>
                  <div className="chart-canvas">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={regionalChartByYear}
                        margin={{ top: 10, right: 14, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                          dataKey="year"
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<MinimalChartTooltip unitSuffix=" Mt" />} />
                        <Legend wrapperStyle={{ fontSize: '12px', color: '#9ab0c7' }} />
                        <Bar dataKey="World" fill="rgba(255,255,255,0.16)" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="Europe" fill="#ffffff" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="China" fill="#8ed4e6" radius={[2, 2, 0, 0]} />
                        <Bar
                          dataKey="North America"
                          fill="rgba(255,255,255,0.45)"
                          radius={[2, 2, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="chart-panel-minimal">
                  <div className="chart-panel-head">
                    <div>
                      <h3 className="chart-panel-title">Share of World Production (%)</h3>
                      <p className="chart-panel-sub">
                        Computed via <span className="mono">ROUND((production_mt / global_mt) * 100, 2)</span>
                      </p>
                    </div>
                  </div>
                  <div className="chart-canvas">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={shareChartByYear}
                        margin={{ top: 10, right: 14, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                          dataKey="year"
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="rgba(255,255,255,0.4)"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          domain={[0, 40]}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip content={<MinimalChartTooltip unitSuffix="%" />} />
                        <Legend wrapperStyle={{ fontSize: '12px', color: '#9ab0c7' }} />
                        <Bar dataKey="Europe" fill="#ffffff" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="China" fill="#8ed4e6" radius={[2, 2, 0, 0]} />
                        <Bar
                          dataKey="North America"
                          fill="rgba(255,255,255,0.45)"
                          radius={[2, 2, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="minimal-table-wrap">
                <table className="minimal-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Region</th>
                      <th className="text-right">Regional Output (Mt)</th>
                      <th className="text-right">World Output (Mt)</th>
                      <th className="text-right">Share of World</th>
                      <th>Provenance Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regionalRows.map((row) => (
                      <tr key={`${row.region_id}-${row.year}`}>
                        <td className="mono">{row.year}</td>
                        <td style={{ color: 'var(--text-pure)', fontWeight: 500 }}>{row.region}</td>
                        <td className="mono text-right">
                          {formatNumber(row.regional_production_mt, 2)}
                        </td>
                        <td className="mono text-right" style={{ color: 'var(--text-secondary)' }}>
                          {formatNumber(row.world_production_mt, 2)}
                        </td>
                        <td className="mono text-right" style={{ color: 'var(--accent-ice)' }}>
                          {formatNumber(row.share_of_world_pct, 2)}%
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', minWidth: '240px' }}>
                          {row.note || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: '44px', display: 'flex', justifyContent: 'flex-end' }}>
                <Link to="/explorer" className="btn-outline-luxury">
                  Search Pollution Estimates in Data Explorer <ArrowRight size={14} />
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
