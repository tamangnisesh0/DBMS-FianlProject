import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import api from '../services/api';
import { exportRowsToCsv } from '../utils/format';
import {
  ConfidenceBadge,
  DoiAnchor,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from '../components/StateViews';

const MEASUREMENT_TOPICS = [
  { value: 'topic:Mismanaged plastic waste', label: 'Mismanaged Coastal Plastic Waste' },
  { value: 'topic:floating', label: 'Floating Surface Plastic Stock' },
  { value: 'topic:rivers', label: 'Riverine Plastic Transport' },
  { value: 'topic:Microplastics', label: 'Microplastics & Primary Fibres' },
  { value: 'topic:fishing gear', label: 'Fishing Gear & Marine Debris' },
  { value: 'topic:plastic production', label: 'Global Virgin / Primary Production' },
  { value: 'topic:no action', label: 'Future Business-as-Usual Projections' },
];

const QUICK_PRESETS = [
  { id: 'all', label: 'All Records' },
  { id: 'topic:rivers', label: 'River Pathways' },
  { id: 'topic:floating', label: 'Floating Stock' },
  { id: 'topic:Microplastics', label: 'Microplastics' },
  { id: 'topic:Mismanaged plastic waste', label: 'Coastal Waste' },
  { id: 'topic:fishing gear', label: 'Fishing Gear' },
  { id: 'topic:no action', label: 'Future Projections' },
];

export default function OceanIssuesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const searchInputRef = useRef(null);

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [period, setPeriod] = useState('all');
  const [measurementFilter, setMeasurementFilter] = useState('all');
  const [sourceType, setSourceType] = useState('all');
  const [ocean, setOcean] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [filters, setFilters] = useState({
    periods: [],
    units: [],
    sourceTypes: [],
    oceans: [],
    confidences: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [copiedDrawer, setCopiedDrawer] = useState(false);

  // Sync URL query param (?q=) if navigated from Research Library
  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    if (paramQ !== searchInput) {
      setSearchInput(paramQ);
      setAppliedQuery(paramQ);
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Debounced search (220ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setAppliedQuery(trimmed);
      setPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // '/' shortcut focuses search input cleanly
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const parsedMeasurement = useMemo(() => {
    if (!measurementFilter || measurementFilter === 'all') {
      return { unit: '', measure: '' };
    }
    if (measurementFilter.startsWith('unit:')) {
      return { unit: measurementFilter.slice(5), measure: '' };
    }
    if (measurementFilter.startsWith('topic:')) {
      return { unit: '', measure: measurementFilter.slice(6) };
    }
    return { unit: '', measure: measurementFilter };
  }, [measurementFilter]);

  const loadEstimates = useCallback(
    async (signal, bypassCache = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.searchEstimates(
          {
            q: appliedQuery,
            period,
            unit: parsedMeasurement.unit,
            measure: parsedMeasurement.measure,
            source_type: sourceType,
            ocean,
            exact: 'true',
            page,
            limit,
          },
          { signal, bypassCache }
        );
        setRows(res.data || []);
        if (res.pagination) setPagination(res.pagination);
        if (res.filters) setFilters(res.filters);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [appliedQuery, period, parsedMeasurement, sourceType, ocean, page, limit]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadEstimates(controller.signal, false);
    return () => controller.abort();
  }, [loadEstimates]);

  const selectedIndex = useMemo(() => {
    if (!selectedRecord) return -1;
    return rows.findIndex((r) => r.estimate_id === selectedRecord.estimate_id);
  }, [rows, selectedRecord]);

  const stepSelected = useCallback(
    (delta) => {
      if (selectedIndex < 0) return;
      const nextIdx = selectedIndex + delta;
      if (nextIdx >= 0 && nextIdx < rows.length) {
        setSelectedRecord(rows[nextIdx]);
        setCopiedDrawer(false);
      }
    },
    [selectedIndex, rows]
  );

  // Escape & Left/Right arrow keyboard navigation inside record drawer
  useEffect(() => {
    if (!selectedRecord) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedRecord(null);
      if (e.key === 'ArrowLeft') stepSelected(-1);
      if (e.key === 'ArrowRight') stepSelected(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedRecord, stepSelected]);

  const hasActiveFilters = Boolean(
    appliedQuery ||
      period !== 'all' ||
      measurementFilter !== 'all' ||
      sourceType !== 'all' ||
      ocean !== 'all'
  );

  const handleReset = () => {
    setSearchInput('');
    setAppliedQuery('');
    setPeriod('all');
    setMeasurementFilter('all');
    setSourceType('all');
    setOcean('all');
    setPage(1);
    if (searchParams.get('q')) {
      setSearchParams({});
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      'oceanwatch-estimates-f1.csv',
      [
        { key: 'estimate_id', label: 'Estimate ID' },
        { key: 'period', label: 'Period' },
        { key: 'measure', label: 'Measurement' },
        { key: 'value', label: 'Reported Value (Verbatim)' },
        { key: 'unit', label: 'Unit' },
        { key: 'source_type', label: 'Source Pathway' },
        { key: 'ocean_name', label: 'Ocean Scope', getValue: (r) => r.ocean_name || 'Global' },
        { key: 'confidence', label: 'Confidence' },
        { key: 'citation', label: 'Citation' },
        { key: 'doi', label: 'DOI' },
      ],
      rows
    );
  };

  const handleCopyDrawerCitation = async () => {
    if (!selectedRecord) return;
    const text = `${selectedRecord.citation}${selectedRecord.doi ? ` — ${selectedRecord.doi}` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDrawer(true);
      setTimeout(() => setCopiedDrawer(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const activeMeasurementLabel = useMemo(() => {
    if (measurementFilter === 'all') return '';
    if (measurementFilter.startsWith('unit:')) return `Unit: ${measurementFilter.slice(5)}`;
    const topic = MEASUREMENT_TOPICS.find((t) => t.value === measurementFilter);
    return topic ? topic.label : measurementFilter;
  }, [measurementFilter]);

  return (
    <>
      {/* Editorial Masthead */}
      <section className="ow-page-masthead">
        <img
          src={`${import.meta.env.BASE_URL}images/ocean-surface.jpg`}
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
                <span>FUNCTION F1</span>
                <span className="ow-eyebrow-rule" aria-hidden="true" />
                <span>Estimate · Ocean · Reference</span>
              </div>
              <h1 className="ow-display-title">OCEAN ISSUES</h1>
            </div>

            <p className="ow-lead">
              Explore all 45 verified scientific plastic pollution estimates—spanning land-to-ocean
              fluxes, river pathways, floating surface stocks, coastal country inventories, and
              future projections. Original reported ranges and explanations are preserved verbatim.
            </p>
          </div>

          <div className="ow-masthead-meta">
            <span>TABLES: Estimate ⋈ Reference ⟕ Ocean</span>
            <span>MATCHING RECORDS: {pagination.total}</span>
            <span>VALUES: Verbatim scientific strings (uncoerced)</span>
          </div>
        </div>
      </section>

      {/* Main F1 Explorer Workspace */}
      <section className="ow-section ow-section-paper" style={{ paddingTop: '24px' }}>
        <div className="ow-container">
          {/* One-Click Quick Topic Presets */}
          <div className="ow-preset-bar" role="group" aria-label="Quick topic filters">
            <span className="ow-preset-label">Quick Focus:</span>
            {QUICK_PRESETS.map((preset) => {
              const isActive = measurementFilter === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`ow-preset-pill${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => {
                    setMeasurementFilter(preset.id);
                    setPage(1);
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Swiss Filter Command Bar */}
          <div className="ow-filter-panel" role="search" aria-label="Filter ocean plastic estimates">
            <div className="ow-filter-grid">
              {/* Keyword Search */}
              <div className="ow-field">
                <label htmlFor="f1-keyword" className="ow-field-label">
                  <span>Search Keyword</span>
                  <kbd className="ow-kbd" title="Press / to search">
                    /
                  </kbd>
                </label>
                <div className="ow-input-wrap">
                  <Search size={15} className="ow-input-icon" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    id="f1-keyword"
                    type="search"
                    className="ow-input has-icon"
                    placeholder="rivers, Pacific, microplastics, China, Jambeck..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>
              </div>

              {/* Filter by Period */}
              <div className="ow-field">
                <label htmlFor="f1-period" className="ow-field-label">
                  Period
                </label>
                <select
                  id="f1-period"
                  className="ow-select"
                  value={period}
                  onChange={(e) => {
                    setPeriod(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Periods</option>
                  {filters.periods.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Measurement (Unit or Topic) */}
              <div className="ow-field">
                <label htmlFor="f1-measurement" className="ow-field-label">
                  Measurement
                </label>
                <select
                  id="f1-measurement"
                  className="ow-select"
                  value={measurementFilter}
                  onChange={(e) => {
                    setMeasurementFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Measurements</option>
                  {filters.units && filters.units.length > 0 && (
                    <optgroup label="By Measurement Unit">
                      {filters.units.map((u) => (
                        <option key={u} value={`unit:${u}`}>
                          {u}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="By Measurement Focus">
                    {MEASUREMENT_TOPICS.map((topic) => (
                      <option key={topic.value} value={topic.value}>
                        {topic.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* Filter by Source Type */}
              <div className="ow-field">
                <label htmlFor="f1-source" className="ow-field-label">
                  Source Type
                </label>
                <select
                  id="f1-source"
                  className="ow-select"
                  value={sourceType}
                  onChange={(e) => {
                    setSourceType(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Source Types</option>
                  {filters.sourceTypes.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Ocean */}
              <div className="ow-field">
                <label htmlFor="f1-ocean" className="ow-field-label">
                  Ocean Scope
                </label>
                <select
                  id="f1-ocean"
                  className="ow-select"
                  value={ocean}
                  onChange={(e) => {
                    setOcean(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Oceans &amp; Global</option>
                  <option value="global">Global / Multi-Basin (Unassigned)</option>
                  {filters.oceans.map((o) => (
                    <option key={o.ocean_id} value={o.ocean_name}>
                      {o.ocean_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ow-filter-bar-footer">
              <div className="ow-active-chips">
                <span
                  className="ow-mono"
                  style={{
                    fontSize: '0.73rem',
                    color: 'var(--ink-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  Showing {pagination.total} verified {pagination.total === 1 ? 'record' : 'records'}
                </span>

                {appliedQuery && (
                  <span className="ow-chip">
                    Query: &ldquo;{appliedQuery}&rdquo;
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setAppliedQuery('');
                        if (searchParams.get('q')) setSearchParams({});
                      }}
                      aria-label="Clear search query"
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}

                {period !== 'all' && (
                  <span className="ow-chip">
                    Period: {period}
                    <button type="button" onClick={() => setPeriod('all')} aria-label="Clear period">
                      <X size={12} />
                    </button>
                  </span>
                )}

                {measurementFilter !== 'all' && (
                  <span className="ow-chip">
                    {activeMeasurementLabel}
                    <button
                      type="button"
                      onClick={() => setMeasurementFilter('all')}
                      aria-label="Clear measurement filter"
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}

                {sourceType !== 'all' && (
                  <span className="ow-chip">
                    Source: {sourceType}
                    <button
                      type="button"
                      onClick={() => setSourceType('all')}
                      aria-label="Clear source type"
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}

                {ocean !== 'all' && (
                  <span className="ow-chip">
                    Ocean: {ocean === 'global' ? 'Global / Multi-Basin' : ocean}
                    <button type="button" onClick={() => setOcean('all')} aria-label="Clear ocean">
                      <X size={12} />
                    </button>
                  </span>
                )}
              </div>

              <div className="ow-filter-actions">
                <label
                  htmlFor="f1-limit"
                  className="ow-mono"
                  style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}
                >
                  Rows:
                </label>
                <select
                  id="f1-limit"
                  className="ow-select"
                  style={{ width: 'auto', height: '32px', fontSize: '0.75rem', paddingInline: '8px' }}
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={45}>All 45</option>
                </select>

                {rows.length > 0 && (
                  <button
                    type="button"
                    className="ow-btn ow-btn-ghost"
                    onClick={handleExportCsv}
                    title="Export current view as CSV"
                  >
                    <Download size={13} aria-hidden="true" />
                    <span>CSV</span>
                  </button>
                )}

                {hasActiveFilters && (
                  <button type="button" className="ow-btn ow-btn-ghost" onClick={handleReset}>
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Results Area */}
          {loading && <TableSkeleton rows={6} />}
          {!loading && error && (
            <ErrorState message={error} onRetry={() => loadEstimates(undefined, true)} />
          )}
          {!loading && !error && rows.length === 0 && (
            <EmptyState
              title="No Matching Pollution Estimates"
              message="No verified records in the Estimate table matched your current filter combination. Reset or widen a filter to inspect all 45 records."
              actionLabel="Reset All Filters"
              onAction={handleReset}
            />
          )}

          {!loading && !error && rows.length > 0 && (
            <>
              <p
                className="ow-mono"
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--ink-muted)',
                  marginBottom: '12px',
                }}
              >
                Select any row to open the full scientific record inspector (use ← / → keys inside drawer).
              </p>

              <div className="ow-table-shell ow-table-responsive">
                <table className="ow-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Period</th>
                      <th>Measurement &amp; Source Pathway</th>
                      <th>Reported Value &amp; Unit</th>
                      <th>Ocean</th>
                      <th>Confidence</th>
                      <th>Scientific Citation &amp; DOI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const isSelected = selectedRecord?.estimate_id === row.estimate_id;
                      return (
                        <tr
                          key={row.estimate_id}
                          className={`is-clickable${isSelected ? ' is-selected' : ''}`}
                          onClick={() => {
                            setSelectedRecord(row);
                            setCopiedDrawer(false);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedRecord(row);
                              setCopiedDrawer(false);
                            }
                          }}
                          tabIndex={0}
                          aria-label={`Inspect estimate ${row.estimate_id}: ${row.measure}`}
                        >
                          <td
                            data-label="ID"
                            className="ow-mono"
                            style={{ color: 'var(--ink-muted)', whiteSpace: 'nowrap', width: '52px' }}
                          >
                            #{String(row.estimate_id).padStart(2, '0')}
                          </td>

                          <td
                            data-label="Period"
                            className="ow-mono"
                            style={{
                              fontSize: '0.73rem',
                              lineHeight: 1.4,
                              minWidth: '102px',
                              maxWidth: '142px',
                              whiteSpace: 'normal',
                              overflowWrap: 'break-word',
                            }}
                          >
                            {row.period}
                          </td>

                          <td data-label="Measurement" style={{ minWidth: '190px', maxWidth: '280px' }}>
                            <div className="ow-measure-title">{row.measure}</div>
                            <div className="ow-source-sub">{row.source_type}</div>
                          </td>

                          <td data-label="Reported Value" style={{ minWidth: '145px', maxWidth: '205px' }}>
                            <div className="ow-value-verbatim">{row.value}</div>
                            <div className="ow-unit-sub">{row.unit}</div>
                          </td>

                          <td data-label="Ocean Scope" style={{ whiteSpace: 'nowrap' }}>
                            {row.ocean_name ? (
                              <span className="ow-ocean-tag">{row.ocean_name}</span>
                            ) : (
                              <span className="ow-mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>
                                Global
                              </span>
                            )}
                          </td>

                          <td data-label="Confidence">
                            <ConfidenceBadge value={row.confidence} />
                          </td>

                          <td
                            data-label="Citation"
                            style={{ minWidth: '170px', maxWidth: '235px' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div style={{ fontSize: '0.78rem', lineHeight: 1.44, marginBottom: '5px' }}>
                              {row.citation}
                            </div>
                            <DoiAnchor doi={row.doi} compact />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="ow-pagination">
                <span className="ow-mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Records {(pagination.page - 1) * pagination.limit + 1}–
                  {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                  {pagination.total}
                </span>

                <div className="ow-page-btns">
                  <button
                    type="button"
                    className="ow-page-btn"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={15} />
                  </button>

                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`ow-page-btn${pageNum === pagination.page ? ' is-active' : ''}`}
                      onClick={() => setPage(pageNum)}
                      aria-current={pageNum === pagination.page ? 'page' : undefined}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="ow-page-btn"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Slide-Over Record Detail Drawer (Portaled to document.body for exact viewport pinning) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className={`ow-drawer-backdrop${selectedRecord ? ' is-open' : ''}`}
              onClick={() => setSelectedRecord(null)}
              aria-hidden={!selectedRecord}
            />

            <aside
              className={`ow-drawer${selectedRecord ? ' is-open' : ''}`}
              role="dialog"
              aria-modal="true"
              aria-label="Estimate Record Details"
              aria-hidden={!selectedRecord}
            >
              {selectedRecord && (
                <>
                  <div className="ow-drawer-header">
                    <div>
                      <div className="ow-mono" style={{ fontSize: '0.68rem', color: 'var(--ocean-primary)' }}>
                        ESTIMATE RECORD #{String(selectedRecord.estimate_id).padStart(2, '0')} · REF #
                        {String(selectedRecord.reference_id).padStart(2, '0')}
                      </div>
                      <h2
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '0.98rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          marginTop: '2px',
                        }}
                      >
                        Scientific Record Inspector
                      </h2>
                    </div>

                    <button
                      type="button"
                      className="ow-page-btn"
                      onClick={() => setSelectedRecord(null)}
                      aria-label="Close detail view"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="ow-drawer-body">
                    <div>
                      <div className="ow-detail-label">Measurement Description</div>
                      <p
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.05rem',
                          fontWeight: 600,
                          lineHeight: 1.32,
                          color: 'var(--ink-primary)',
                        }}
                      >
                        {selectedRecord.measure}
                      </p>
                    </div>

                    <div className="ow-detail-value-box">
                      <div
                        className="ow-mono"
                        style={{ fontSize: '0.64rem', letterSpacing: '0.11em', opacity: 0.72 }}
                      >
                        REPORTED VALUE (VERBATIM FROM ESTIMATE TABLE)
                      </div>
                      <div className="ow-detail-value-figure">{selectedRecord.value}</div>
                      <div className="ow-detail-value-unit">Unit: {selectedRecord.unit}</div>
                    </div>

                    <div className="ow-detail-kv">
                      <div>
                        <div className="ow-detail-label">Period</div>
                        <div className="ow-detail-val ow-mono">{selectedRecord.period}</div>
                      </div>

                      <div>
                        <div className="ow-detail-label">Ocean Scope</div>
                        <div className="ow-detail-val">
                          {selectedRecord.ocean_name ? (
                            <span className="ow-ocean-tag">{selectedRecord.ocean_name}</span>
                          ) : (
                            'Global / Multi-Basin (ocean_id IS NULL)'
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="ow-detail-label">Source Pathway</div>
                        <div className="ow-detail-val">{selectedRecord.source_type}</div>
                      </div>

                      <div>
                        <div className="ow-detail-label">Confidence / Audit Note</div>
                        <div className="ow-detail-val">
                          <ConfidenceBadge value={selectedRecord.confidence} />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="ow-detail-label">Primary Scientific Citation</div>
                      <p className="ow-detail-val" style={{ fontWeight: 500, marginBottom: '10px' }}>
                        {selectedRecord.citation}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px' }}>
                        <DoiAnchor doi={selectedRecord.doi} />
                        <button
                          type="button"
                          className={`ow-copy-btn${copiedDrawer ? ' is-copied' : ''}`}
                          onClick={handleCopyDrawerCitation}
                        >
                          {copiedDrawer ? (
                            <>
                              <Check size={12} aria-hidden="true" />
                              <span>Citation copied</span>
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
                  </div>

                  <div className="ow-drawer-footer">
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="ow-btn ow-btn-ghost"
                        disabled={selectedIndex <= 0}
                        onClick={() => stepSelected(-1)}
                      >
                        <ChevronLeft size={14} />
                        <span>Prev</span>
                      </button>
                      <button
                        type="button"
                        className="ow-btn ow-btn-ghost"
                        disabled={selectedIndex < 0 || selectedIndex >= rows.length - 1}
                        onClick={() => stepSelected(1)}
                      >
                        <span>Next</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>

                    <span className="ow-mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                      {selectedIndex + 1} / {rows.length} on page
                    </span>
                  </div>
                </>
              )}
            </aside>
          </>,
          document.body
        )}
    </>
  );
}
