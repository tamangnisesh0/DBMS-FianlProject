import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Database,
  Fish,
  Globe2,
  Layers,
  RotateCcw,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { formatNumber, formatSignedNumber } from '../utils/format';
import { PageTransition } from '../components/MotionPrimitives';
import {
  ConfidenceTag,
  DoiLink,
  EmptyState,
  ErrorState,
  LoadingState,
  MinimalChartTooltip,
} from '../components/StateViews';

/**
 * DataExplorerPage — Minimalist Obsidian Data Studio inspired by Reference Image 2.
 * Houses live MySQL queries for Overview + F1, F2, F3, F4, and F5 inside one cohesive workspace.
 */
export default function DataExplorerPage() {
  const [activeTab, setActiveTab] = useState('estimates'); // Default to F1 interactive Explorer

  // Aggregate overview data
  const [dashboard, setDashboard] = useState(null);
  const [dashLoading, setDashLoading] = useState(true);
  const [dashError, setDashError] = useState(null);

  // F1 Estimates search state
  const [measureInput, setMeasureInput] = useState('');
  const [appliedMeasure, setAppliedMeasure] = useState('');
  const [period, setPeriod] = useState('all');
  const [sourceType, setSourceType] = useState('all');
  const [ocean, setOcean] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [estimates, setEstimates] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [estimateFilters, setEstimateFilters] = useState({
    periods: [],
    sourceTypes: [],
    oceans: [],
  });
  const [estLoading, setEstLoading] = useState(true);
  const [estError, setEstError] = useState(null);

  // F3 Regional filter inside Explorer
  const [regYear, setRegYear] = useState('all');
  const [regName, setRegName] = useState('all');
  const [regRows, setRegRows] = useState([]);
  const [regMeta, setRegMeta] = useState({ years: [], regions: [] });
  const [regLoading, setRegLoading] = useState(false);

  // F5 References search inside Explorer
  const [refSearch, setRefSearch] = useState('');
  const [refRows, setRefRows] = useState([]);
  const [refLoading, setRefLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    setDashLoading(true);
    setDashError(null);
    try {
      const res = await api.getDashboard();
      setDashboard(res.data);
    } catch (err) {
      setDashError(err.message);
    } finally {
      setDashLoading(false);
    }
  }, []);

  const loadEstimates = useCallback(async () => {
    setEstLoading(true);
    setEstError(null);
    try {
      const res = await api.searchEstimates({
        measure: appliedMeasure,
        period,
        source_type: sourceType,
        ocean,
        exact: 'true',
        page,
        limit,
      });
      setEstimates(res.data || []);
      if (res.pagination) setPagination(res.pagination);
      if (res.filters) setEstimateFilters(res.filters);
    } catch (err) {
      setEstError(err.message);
    } finally {
      setEstLoading(false);
    }
  }, [appliedMeasure, period, sourceType, ocean, page, limit]);

  const loadRegions = useCallback(async () => {
    setRegLoading(true);
    try {
      const res = await api.getRegions({ year: regYear, region: regName });
      setRegRows(res.data || []);
      if (res.filters) setRegMeta(res.filters);
    } catch {
      // handled via dashboard fallback
    } finally {
      setRegLoading(false);
    }
  }, [regYear, regName]);

  const loadReferences = useCallback(async () => {
    setRefLoading(true);
    try {
      const res = await api.getReferences({ q: refSearch.trim() });
      setRefRows(res.data || []);
    } catch {
      // handled gracefully
    } finally {
      setRefLoading(false);
    }
  }, [refSearch]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadEstimates();
  }, [loadEstimates]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedMeasure(measureInput.trim());
      setPage(1);
    }, 260);
    return () => clearTimeout(timer);
  }, [measureInput]);

  useEffect(() => {
    if (activeTab === 'regions') loadRegions();
  }, [activeTab, loadRegions]);

  useEffect(() => {
    if (activeTab !== 'references') return undefined;
    const timer = setTimeout(() => {
      loadReferences();
    }, 220);
    return () => clearTimeout(timer);
  }, [activeTab, loadReferences]);

  const counts = dashboard?.counts;
  const prodSummary = dashboard?.productionSummary;
  const prodSeries = dashboard?.productionYearly || [];
  const creatures = dashboard?.creatures || [];

  const regionalChartData = useMemo(() => {
    const map = new Map();
    regRows.forEach((row) => {
      if (!map.has(row.year)) map.set(row.year, { year: row.year });
      map.get(row.year)[row.region] = row.regional_production_mt;
    });
    return Array.from(map.values()).sort((a, b) => a.year - b.year);
  }, [regRows]);

  const resetF1 = () => {
    setMeasureInput('');
    setAppliedMeasure('');
    setPeriod('all');
    setSourceType('all');
    setOcean('all');
    setPage(1);
  };

  return (
    <PageTransition>
      <section
        className="editorial-section obsidian"
        style={{ paddingTop: '128px', paddingBottom: '96px', borderTop: 'none' }}
      >
        <div className="container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '20px',
              marginBottom: '36px',
            }}
          >
            <div>
              <div className="section-index-row" style={{ marginBottom: '14px' }}>
                <span className="section-num">SQL F1–F5</span>
                <span className="section-rule" />
                <span className="section-kicker">Interactive Data Explorer</span>
              </div>
              <h1 className="editorial-heading" style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)' }}>
                ocean_plastic_db Studio
              </h1>
            </div>
            <p className="editorial-lead" style={{ fontSize: '0.9rem', maxWidth: '460px' }}>
              Live parameterized SQL workspace querying all seven relational tables through the
              Express &amp; mysql2 backend API.
            </p>
          </div>

          {/* Obsidian Two-Column Interface Inspired by Reference Image 2 */}
          <div className="obsidian-frame">
            <div className="obsidian-layout">
              {/* Left Sidebar Navigation Rail */}
              <aside className="obsidian-sidebar" aria-label="Database Function Navigation">
                <div>
                  <div className="sidebar-group-title">OceanWatch DB</div>
                  <div className="sidebar-nav-list">
                    <button
                      type="button"
                      className={`sidebar-nav-btn${activeTab === 'overview' ? ' active' : ''}`}
                      onClick={() => setActiveTab('overview')}
                    >
                      <span className="sidebar-nav-left">
                        <Activity size={15} />
                        <span>Overview</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`sidebar-nav-btn${activeTab === 'estimates' ? ' active' : ''}`}
                      onClick={() => setActiveTab('estimates')}
                    >
                      <span className="sidebar-nav-left">
                        <Layers size={15} />
                        <span>Estimates (F1)</span>
                      </span>
                      {counts && <span className="sidebar-count">{counts.total_estimates}</span>}
                    </button>

                    <button
                      type="button"
                      className={`sidebar-nav-btn${activeTab === 'production' ? ' active' : ''}`}
                      onClick={() => setActiveTab('production')}
                    >
                      <span className="sidebar-nav-left">
                        <TrendingUp size={15} />
                        <span>Production (F2)</span>
                      </span>
                      {counts && <span className="sidebar-count">{counts.production_years}</span>}
                    </button>

                    <button
                      type="button"
                      className={`sidebar-nav-btn${activeTab === 'regions' ? ' active' : ''}`}
                      onClick={() => setActiveTab('regions')}
                    >
                      <span className="sidebar-nav-left">
                        <Globe2 size={15} />
                        <span>Regions (F3)</span>
                      </span>
                      {counts && (
                        <span className="sidebar-count">{counts.total_regional_records}</span>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="sidebar-group-title">Scientific Archive</div>
                  <div className="sidebar-nav-list">
                    <button
                      type="button"
                      className={`sidebar-nav-btn${activeTab === 'creatures' ? ' active' : ''}`}
                      onClick={() => setActiveTab('creatures')}
                    >
                      <span className="sidebar-nav-left">
                        <Fish size={15} />
                        <span>Deep-Sea (F4)</span>
                      </span>
                      {counts && <span className="sidebar-count">{counts.total_creatures}</span>}
                    </button>

                    <button
                      type="button"
                      className={`sidebar-nav-btn${activeTab === 'references' ? ' active' : ''}`}
                      onClick={() => setActiveTab('references')}
                    >
                      <span className="sidebar-nav-left">
                        <BookOpen size={15} />
                        <span>References (F5)</span>
                      </span>
                      {counts && <span className="sidebar-count">{counts.total_references}</span>}
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    padding: '14px 12px',
                    borderTop: '1px solid var(--border-hairline)',
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  <div
                    className="mono"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      color: 'var(--text-secondary)',
                      marginBottom: '4px',
                    }}
                  >
                    <Database size={12} /> MySQL 8.0 Live
                  </div>
                  Parameterized queries · Zero mock data
                </div>
              </aside>

              {/* Main Workspace Panel */}
              <div className="obsidian-workspace">
                {/* ==========================================================
                    TAB 0: OVERVIEW (Reference Image 2 Sparkline + Spline View)
                   ========================================================== */}
                {activeTab === 'overview' && (
                  <>
                    <div>
                      <h2 className="chart-panel-title" style={{ fontSize: '1.3rem' }}>
                        Overview — Live Database Telemetry
                      </h2>
                      <p className="chart-panel-sub">
                        Aggregated from <span className="mono">GET /api/dashboard</span>
                      </p>
                    </div>

                    {dashLoading && <LoadingState />}
                    {!dashLoading && dashError && (
                      <ErrorState message={dashError} onRetry={loadDashboard} />
                    )}

                    {!dashLoading && !dashError && dashboard && (
                      <>
                        <div className="spark-metrics-grid">
                          <div className="spark-tile">
                            <div className="spark-tile-head">
                              <span>Global Production</span>
                              <span className="spark-tile-delta">
                                ↑ {formatNumber(prodSummary.overall_growth_pct, 1)}%
                              </span>
                            </div>
                            <div className="spark-tile-body">
                              <div className="spark-tile-value">
                                {formatNumber(prodSummary.latest_production_mt, 0)} Mt
                              </div>
                              <div className="spark-mini-chart">
                                <ResponsiveContainer width="100%" height="100%">
                                  <LineChart data={prodSeries}>
                                    <Line
                                      type="monotone"
                                      dataKey="world_production_mt"
                                      stroke="#ffffff"
                                      strokeWidth={1.6}
                                      dot={false}
                                    />
                                  </LineChart>
                                </ResponsiveContainer>
                              </div>
                            </div>
                          </div>

                          <div className="spark-tile">
                            <div className="spark-tile-head">
                              <span>Pollution Estimates</span>
                              <span className="spark-tile-delta">
                                {counts.high_confidence_estimates} High
                              </span>
                            </div>
                            <div className="spark-tile-body">
                              <div className="spark-tile-value">
                                {formatNumber(counts.total_estimates)}
                              </div>
                              <button
                                type="button"
                                className="btn-ghost-minimal"
                                style={{ padding: '5px 10px', fontSize: '0.7rem' }}
                                onClick={() => setActiveTab('estimates')}
                              >
                                Query F1
                              </button>
                            </div>
                          </div>

                          <div className="spark-tile">
                            <div className="spark-tile-head">
                              <span>References &amp; Deep-Sea</span>
                              <span className="spark-tile-delta">
                                {counts.total_creatures} species findings
                              </span>
                            </div>
                            <div className="spark-tile-body">
                              <div className="spark-tile-value">
                                {formatNumber(counts.total_references)}
                              </div>
                              <button
                                type="button"
                                className="btn-ghost-minimal"
                                style={{ padding: '5px 10px', fontSize: '0.7rem' }}
                                onClick={() => setActiveTab('references')}
                              >
                                Index F5
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="chart-panel-minimal">
                          <div className="chart-panel-head">
                            <div>
                              <h3 className="chart-panel-title">
                                Production over time (2010–2020)
                              </h3>
                              <p className="chart-panel-sub">
                                Annual output (solid white) &amp; cumulative growth trajectory
                              </p>
                            </div>
                          </div>
                          <div className="chart-canvas">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart
                                data={prodSeries}
                                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                              >
                                <defs>
                                  <linearGradient id="studioArea" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity={0.16} />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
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
                                  domain={['dataMin - 20', 'dataMax + 15']}
                                />
                                <Tooltip content={<MinimalChartTooltip unitSuffix=" Mt" />} />
                                <Area
                                  type="monotone"
                                  dataKey="world_production_mt"
                                  name="Annual Production"
                                  stroke="#ffffff"
                                  strokeWidth={2}
                                  fill="url(#studioArea)"
                                />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* ==========================================================
                    TAB 1: FUNCTION F1 — POLLUTION ESTIMATES SEARCH & FILTER
                   ========================================================== */}
                {activeTab === 'estimates' && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <h2 className="chart-panel-title" style={{ fontSize: '1.3rem' }}>
                          Function F1 — Ocean Pollution Estimates Explorer
                        </h2>
                        <p className="chart-panel-sub">
                          Live search across <span className="mono">Estimate ⋈ Reference ⟕ Ocean</span>{' '}
                          via <span className="mono">GET /api/estimates/search</span>
                        </p>
                      </div>
                      <span className="tag-hairline medium">
                        {pagination.total} matching records
                      </span>
                    </div>

                    {/* F1 Filter Bar */}
                    <div className="minimal-filter-row">
                      <div className="field-group">
                        <label htmlFor="exp-measure" className="field-label">
                          Search Measure / Keyword
                        </label>
                        <div className="field-input-wrap">
                          <Search size={14} className="field-icon" />
                          <input
                            id="exp-measure"
                            type="text"
                            className="minimal-input has-icon"
                            placeholder="rivers, Pacific, microplastics, China..."
                            value={measureInput}
                            onChange={(e) => setMeasureInput(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="field-group">
                        <label htmlFor="exp-period" className="field-label">
                          Period
                        </label>
                        <select
                          id="exp-period"
                          className="minimal-select"
                          value={period}
                          onChange={(e) => {
                            setPeriod(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="all">All Periods</option>
                          {estimateFilters.periods.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group">
                        <label htmlFor="exp-source" className="field-label">
                          Source Type
                        </label>
                        <select
                          id="exp-source"
                          className="minimal-select"
                          value={sourceType}
                          onChange={(e) => {
                            setSourceType(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="all">All Sources</option>
                          {estimateFilters.sourceTypes.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group">
                        <label htmlFor="exp-ocean" className="field-label">
                          Ocean
                        </label>
                        <select
                          id="exp-ocean"
                          className="minimal-select"
                          value={ocean}
                          onChange={(e) => {
                            setOcean(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="all">All Oceans</option>
                          <option value="global">Global / Unspecified</option>
                          {estimateFilters.oceans.map((o) => (
                            <option key={o.ocean_id} value={o.ocean_name}>
                              {o.ocean_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group">
                        <label htmlFor="exp-limit" className="field-label">
                          Rows
                        </label>
                        <select
                          id="exp-limit"
                          className="minimal-select"
                          value={limit}
                          onChange={(e) => {
                            setLimit(Number(e.target.value));
                            setPage(1);
                          }}
                        >
                          <option value={10}>10</option>
                          <option value={20}>20</option>
                          <option value={50}>50</option>
                        </select>
                      </div>
                    </div>

                    {(appliedMeasure || period !== 'all' || sourceType !== 'all' || ocean !== 'all') && (
                      <div>
                        <button type="button" className="btn-ghost-minimal" onClick={resetF1}>
                          <RotateCcw size={13} /> Clear Active Filters
                        </button>
                      </div>
                    )}

                    {estLoading && <LoadingState message="Executing parameterized F1 query..." />}
                    {!estLoading && estError && (
                      <ErrorState message={estError} onRetry={loadEstimates} />
                    )}
                    {!estLoading && !estError && estimates.length === 0 && (
                      <EmptyState
                        title="No Estimates Matched"
                        message="Broaden your measure search or clear a filter."
                        actionLabel="Reset Filters"
                        onAction={resetF1}
                      />
                    )}

                    {!estLoading && !estError && estimates.length > 0 && (
                      <>
                        <div className="minimal-table-wrap">
                          <table className="minimal-table">
                            <thead>
                              <tr>
                                <th>ID</th>
                                <th>Period</th>
                                <th>Measure</th>
                                <th>Value &amp; Unit</th>
                                <th>Ocean</th>
                                <th>Confidence</th>
                                <th>Reference</th>
                              </tr>
                            </thead>
                            <tbody>
                              {estimates.map((row) => (
                                <tr key={row.estimate_id}>
                                  <td className="mono" style={{ color: 'var(--text-muted)' }}>
                                    #{row.estimate_id}
                                  </td>
                                  <td className="mono" style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                                    {row.period}
                                  </td>
                                  <td style={{ minWidth: '210px' }}>
                                    <div>{row.measure}</div>
                                    <div
                                      style={{
                                        fontSize: '0.74rem',
                                        color: 'var(--text-muted)',
                                        marginTop: '4px',
                                      }}
                                    >
                                      {row.source_type}
                                    </div>
                                  </td>
                                  <td className="mono" style={{ minWidth: '145px' }}>
                                    <div style={{ color: 'var(--text-pure)' }}>{row.value}</div>
                                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                      {row.unit}
                                    </div>
                                  </td>
                                  <td style={{ whiteSpace: 'nowrap' }}>
                                    {row.ocean_name ? (
                                      <span className="tag-hairline medium">{row.ocean_name}</span>
                                    ) : (
                                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                        Global
                                      </span>
                                    )}
                                  </td>
                                  <td>
                                    <ConfidenceTag value={row.confidence} />
                                  </td>
                                  <td style={{ minWidth: '185px' }}>
                                    <div style={{ fontSize: '0.77rem', marginBottom: '4px' }}>
                                      {row.citation}
                                    </div>
                                    <DoiLink doi={row.doi} labelOverride="DOI Link" />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="minimal-pagination">
                          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {(pagination.page - 1) * pagination.limit + 1}–
                            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                            {pagination.total}
                          </span>
                          <div className="page-controls">
                            <button
                              type="button"
                              className="page-num-btn"
                              disabled={!pagination.hasPrevPage}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                              aria-label="Previous page"
                            >
                              <ChevronLeft size={14} />
                            </button>
                            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(
                              (num) => (
                                <button
                                  key={num}
                                  type="button"
                                  className={`page-num-btn${num === pagination.page ? ' active' : ''}`}
                                  onClick={() => setPage(num)}
                                >
                                  {num}
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              className="page-num-btn"
                              disabled={!pagination.hasNextPage}
                              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                              aria-label="Next page"
                            >
                              <ChevronRight size={14} />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* ==========================================================
                    TAB 2: FUNCTION F2 — PRODUCTION (2010–2020)
                   ========================================================== */}
                {activeTab === 'production' && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: '12px',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <h2 className="chart-panel-title" style={{ fontSize: '1.3rem' }}>
                          Function F2 — Global Production (2010–2020)
                        </h2>
                        <p className="chart-panel-sub">
                          MySQL 8.0 <span className="mono">LAG()</span> &amp;{' '}
                          <span className="mono">SUM() OVER (ORDER BY year)</span>
                        </p>
                      </div>
                      <Link to="/research" className="btn-ghost-minimal">
                        Open Full Research Page
                      </Link>
                    </div>

                    {dashLoading && <LoadingState />}
                    {!dashLoading && dashError && (
                      <ErrorState message={dashError} onRetry={loadDashboard} />
                    )}

                    {!dashLoading && !dashError && prodSeries.length > 0 && (
                      <>
                        <div className="chart-panel-minimal">
                          <div className="chart-canvas" style={{ height: '260px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={prodSeries}>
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
                                <Bar
                                  dataKey="world_production_mt"
                                  name="World Production"
                                  fill="#ffffff"
                                  radius={[2, 2, 0, 0]}
                                >
                                  {prodSeries.map((entry) => (
                                    <Cell
                                      key={entry.year}
                                      fill={
                                        entry.yearly_change_mt !== null &&
                                        entry.yearly_change_mt < 0
                                          ? '#8ed4e6'
                                          : 'rgba(255,255,255,0.84)'
                                      }
                                    />
                                  ))}
                                </Bar>
                              </BarChart>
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
                                <th className="text-right">Change (%)</th>
                                <th className="text-right">Cumulative (Mt)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {prodSeries.map((row) => (
                                <tr key={row.year}>
                                  <td className="mono">{row.year}</td>
                                  <td className="mono text-right">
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
                                  <td className="mono text-right">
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
                  </>
                )}

                {/* ==========================================================
                    TAB 3: FUNCTION F3 — REGIONAL COMPARISON
                   ========================================================== */}
                {activeTab === 'regions' && (
                  <>
                    <div>
                      <h2 className="chart-panel-title" style={{ fontSize: '1.3rem' }}>
                        Function F3 — Regional Production Comparison
                      </h2>
                      <p className="chart-panel-sub">
                        Europe, China, and North America via <span className="mono">GET /api/regions</span>
                      </p>
                    </div>

                    <div className="minimal-filter-row cols-3">
                      <div className="field-group">
                        <label htmlFor="studio-reg-year" className="field-label">
                          Year
                        </label>
                        <select
                          id="studio-reg-year"
                          className="minimal-select"
                          value={regYear}
                          onChange={(e) => setRegYear(e.target.value)}
                        >
                          <option value="all">All Years</option>
                          {regMeta.years.map((y) => (
                            <option key={y.year} value={y.year}>
                              {y.year}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group">
                        <label htmlFor="studio-reg-name" className="field-label">
                          Region
                        </label>
                        <select
                          id="studio-reg-name"
                          className="minimal-select"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                        >
                          <option value="all">All Regions</option>
                          {regMeta.regions.map((r) => (
                            <option key={r.region_id} value={r.location_name}>
                              {r.location_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {(regYear !== 'all' || regName !== 'all') && (
                        <button
                          type="button"
                          className="btn-ghost-minimal"
                          onClick={() => {
                            setRegYear('all');
                            setRegName('all');
                          }}
                        >
                          <RotateCcw size={13} /> Reset
                        </button>
                      )}
                    </div>

                    {regLoading && <LoadingState message="Executing F3 regional query..." />}
                    {!regLoading && regRows.length === 0 && (
                      <EmptyState
                        title="No Regional Records for Selection"
                        actionLabel="Reset"
                        onAction={() => {
                          setRegYear('all');
                          setRegName('all');
                        }}
                      />
                    )}
                    {!regLoading && regRows.length > 0 && (
                      <>
                        <div className="chart-panel-minimal">
                          <div className="chart-canvas" style={{ height: '250px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={regionalChartData}>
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
                                <Legend wrapperStyle={{ fontSize: '11px' }} />
                                <Bar dataKey="Europe" fill="#ffffff" radius={[2, 2, 0, 0]} />
                                <Bar dataKey="China" fill="#8ed4e6" radius={[2, 2, 0, 0]} />
                                <Bar
                                  dataKey="North America"
                                  fill="rgba(255,255,255,0.38)"
                                  radius={[2, 2, 0, 0]}
                                />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        <div className="minimal-table-wrap">
                          <table className="minimal-table">
                            <thead>
                              <tr>
                                <th>Year</th>
                                <th>Region</th>
                                <th className="text-right">Regional (Mt)</th>
                                <th className="text-right">World (Mt)</th>
                                <th className="text-right">Share (%)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {regRows.map((row) => (
                                <tr key={`${row.region_id}-${row.year}`}>
                                  <td className="mono">{row.year}</td>
                                  <td>{row.region}</td>
                                  <td className="mono text-right">
                                    {formatNumber(row.regional_production_mt, 2)}
                                  </td>
                                  <td className="mono text-right" style={{ color: 'var(--text-secondary)' }}>
                                    {formatNumber(row.world_production_mt, 2)}
                                  </td>
                                  <td className="mono text-right" style={{ color: 'var(--accent-ice)' }}>
                                    {formatNumber(row.share_of_world_pct, 2)}%
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* ==========================================================
                    TAB 4: FUNCTION F4 — DEEP-SEA FINDINGS
                   ========================================================== */}
                {activeTab === 'creatures' && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: '12px',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <h2 className="chart-panel-title" style={{ fontSize: '1.3rem' }}>
                          Function F4 — Deep-Sea Creature Findings
                        </h2>
                        <p className="chart-panel-sub">
                          <span className="mono">Deep_sea_finding ⋈ Reference</span>
                        </p>
                      </div>
                      <Link to="/ocean-impact" className="btn-ghost-minimal">
                        Open Full Photographic Exhibition
                      </Link>
                    </div>

                    <div className="minimal-table-wrap">
                      <table className="minimal-table">
                        <thead>
                          <tr>
                            <th>Year</th>
                            <th>Creature / Community</th>
                            <th>Documented Effect</th>
                            <th>Confidence</th>
                            <th>Reference</th>
                          </tr>
                        </thead>
                        <tbody>
                          {creatures.map((c) => (
                            <tr key={c.finding_id}>
                              <td className="mono">{c.year}</td>
                              <td style={{ color: 'var(--text-pure)', fontWeight: 500, minWidth: '170px' }}>
                                {c.creature}
                              </td>
                              <td style={{ minWidth: '240px', color: 'var(--text-secondary)' }}>
                                {c.effect}
                              </td>
                              <td>
                                <ConfidenceTag value={c.confidence} />
                              </td>
                              <td style={{ minWidth: '185px' }}>
                                <div style={{ fontSize: '0.76rem', marginBottom: '4px' }}>
                                  {c.citation}
                                </div>
                                <DoiLink doi={c.doi} labelOverride="DOI" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {/* ==========================================================
                    TAB 5: FUNCTION F5 — REFERENCES LOOKUP
                   ========================================================== */}
                {activeTab === 'references' && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: '12px',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <h2 className="chart-panel-title" style={{ fontSize: '1.3rem' }}>
                          Function F5 — Scientific References Lookup
                        </h2>
                        <p className="chart-panel-sub">
                          <span className="mono">GET /api/references</span> with linked estimate &amp;
                          creature counts
                        </p>
                      </div>
                      <Link to="/references" className="btn-ghost-minimal">
                        Full Bibliography Page
                      </Link>
                    </div>

                    <div className="field-group" style={{ maxWidth: '460px' }}>
                      <label htmlFor="studio-ref-search" className="field-label">
                        Search Citation or DOI
                      </label>
                      <div className="field-input-wrap">
                        <Search size={14} className="field-icon" />
                        <input
                          id="studio-ref-search"
                          type="text"
                          className="minimal-input has-icon"
                          placeholder="Jambeck, OECD, Weston, Science..."
                          value={refSearch}
                          onChange={(e) => setRefSearch(e.target.value)}
                        />
                      </div>
                    </div>

                    {refLoading && <LoadingState message="Executing F5 reference query..." />}
                    {!refLoading && refRows.length > 0 && (
                      <div className="minimal-table-wrap">
                        <table className="minimal-table">
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Citation</th>
                              <th>DOI</th>
                              <th className="text-right">Estimates</th>
                              <th className="text-right">Creatures</th>
                            </tr>
                          </thead>
                          <tbody>
                            {refRows.map((r) => (
                              <tr key={r.reference_id}>
                                <td className="mono" style={{ color: 'var(--text-muted)' }}>
                                  #{r.reference_id}
                                </td>
                                <td>{r.citation}</td>
                                <td>
                                  <DoiLink doi={r.doi} labelOverride="Open DOI" />
                                </td>
                                <td className="mono text-right">{r.estimate_records}</td>
                                <td className="mono text-right">{r.creature_records}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
