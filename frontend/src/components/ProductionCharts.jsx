import React, { useId, useMemo, useState } from 'react';
import { formatNumber, formatSignedNumber } from '../utils/format';

/**
 * Zero-dependency responsive interactive SVG chart for Function F2
 * (Global Plastic Production 2010–2020: Annual Mt, YoY Change Mt/%, and Cumulative Mt).
 * Features smooth SVG gradient area fills, keyboard/pointer interaction, and clamped tooltips.
 */
export function GlobalProductionChart({
  rows = [],
  metric = 'annual',
  selectedYear = null,
  onSelectYear,
}) {
  const [hoveredYear, setHoveredYear] = useState(null);
  const gradId = useId().replace(/:/g, '');

  const width = 920;
  const height = 286;
  const margin = { top: 26, right: 24, bottom: 38, left: 62 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const series = useMemo(() => {
    if (metric === 'yoy') {
      return rows.filter((r) => r.yearly_change_mt !== null);
    }
    return rows;
  }, [rows, metric]);

  const { minVal, maxVal, ticks } = useMemo(() => {
    if (series.length === 0) return { minVal: 0, maxVal: 100, ticks: [0, 50, 100] };

    if (metric === 'annual') {
      return {
        minVal: 240,
        maxVal: 390,
        ticks: [240, 270, 300, 330, 360, 390],
      };
    }

    if (metric === 'cumulative') {
      return {
        minVal: 0,
        maxVal: 4000,
        ticks: [0, 800, 1600, 2400, 3200, 4000],
      };
    }

    return {
      minVal: -4,
      maxVal: 18,
      ticks: [-4, 0, 4, 8, 12, 16],
    };
  }, [series, metric]);

  const getVal = (row) => {
    if (metric === 'cumulative') return row.cumulative_mt;
    if (metric === 'yoy') return row.yearly_change_mt ?? 0;
    return row.world_production_mt;
  };

  const xScale = (index) => {
    if (series.length <= 1) return margin.left + plotW / 2;
    if (metric === 'yoy') {
      const step = plotW / series.length;
      return margin.left + step * index + step / 2;
    }
    return margin.left + (index / (series.length - 1)) * plotW;
  };

  const yScale = (val) => {
    const ratio = (val - minVal) / (maxVal - minVal || 1);
    return margin.top + plotH - ratio * plotH;
  };

  const points = useMemo(
    () =>
      series.map((row, index) => ({
        row,
        x: xScale(index),
        y: yScale(getVal(row)),
        val: getVal(row),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series, metric, minVal, maxVal]
  );

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const baseY = yScale(minVal);
    return `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baseY.toFixed(
      1
    )} L ${points[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linePath, points, minVal]);

  const activePoint = useMemo(() => {
    const targetYear = hoveredYear ?? selectedYear;
    if (!targetYear) return null;
    return points.find((pt) => pt.row.year === targetYear) || null;
  }, [hoveredYear, selectedYear, points]);

  const hoveredPoint = useMemo(() => {
    if (!hoveredYear) return null;
    return points.find((pt) => pt.row.year === hoveredYear) || null;
  }, [hoveredYear, points]);

  const zeroY = yScale(0);
  const barWidth = series.length > 0 ? Math.min(44, (plotW / series.length) * 0.54) : 28;
  const strokeColor = metric === 'cumulative' ? '#0D7A5F' : '#0B4F6C';
  const fillGradColor = metric === 'cumulative' ? '#0D7A5F' : '#0E7C98';

  const tooltipLeftStyle = hoveredPoint
    ? hoveredPoint.x > width * 0.58
      ? `clamp(8px, calc(${(hoveredPoint.x / width) * 100}% - 226px), calc(100% - 222px))`
      : `clamp(8px, calc(${(hoveredPoint.x / width) * 100}% + 14px), calc(100% - 222px))`
    : '8px';

  return (
    <div className="ow-svg-chart-wrap" onMouseLeave={() => setHoveredYear(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="ow-svg-chart"
        role="img"
        aria-label={
          metric === 'annual'
            ? 'Line chart of annual global plastic production from 2010 to 2020 in million tonnes'
            : metric === 'cumulative'
            ? 'Line chart of cumulative global plastic production from 2010 to 2020 in million tonnes'
            : 'Bar chart of year-on-year global plastic production change from 2011 to 2020 in million tonnes'
        }
      >
        <defs>
          <linearGradient id={`area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillGradColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={fillGradColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines & Y-Axis Labels */}
        {ticks.map((tick) => {
          const y = yScale(tick);
          const isZero = metric === 'yoy' && tick === 0;
          return (
            <g key={tick}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y}
                y2={y}
                stroke={isZero ? 'rgba(7, 26, 36, 0.36)' : 'rgba(7, 26, 36, 0.09)'}
                strokeWidth={isZero ? 1.25 : 1}
                strokeDasharray={isZero ? undefined : '3 4'}
              />
              <text
                x={margin.left - 12}
                y={y + 4}
                textAnchor="end"
                fill="#4B6875"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {metric === 'yoy' && tick > 0 ? `+${tick}` : formatNumber(tick, 0)}
              </text>
            </g>
          );
        })}

        {/* Y-Axis Unit Label */}
        <text
          x={margin.left}
          y={15}
          fill="#0B4F6C"
          fontSize="10.5"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {metric === 'yoy' ? 'CHANGE (MILLION TONNES / YR)' : 'MILLION METRIC TONNES (Mt)'}
        </text>

        {/* Active / Selected Vertical Hairline */}
        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={margin.top}
            y2={margin.top + plotH}
            stroke="rgba(14, 124, 152, 0.38)"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
        )}

        {/* Line / Gradient Area View */}
        {metric !== 'yoy' && (
          <>
            <path d={areaPath} fill={`url(#area-${gradId})`} />
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Diverging Bars View (YoY Change) */}
        {metric === 'yoy' &&
          points.map((pt) => {
            const isPos = pt.val >= 0;
            const barY = isPos ? pt.y : zeroY;
            const barH = Math.max(3, Math.abs(zeroY - pt.y));
            const isActive = pt.row.year === selectedYear || pt.row.year === hoveredYear;
            return (
              <g key={pt.row.year}>
                <rect
                  x={pt.x - barWidth / 2}
                  y={barY}
                  width={barWidth}
                  height={barH}
                  rx="2.5"
                  fill={isPos ? (isActive ? '#0E7C98' : '#0B4F6C') : '#C03546'}
                  opacity={isActive ? 1 : 0.88}
                  style={{ cursor: 'pointer', transition: 'opacity 150ms ease, fill 150ms ease' }}
                  onMouseEnter={() => setHoveredYear(pt.row.year)}
                  onClick={() => onSelectYear && onSelectYear(pt.row.year)}
                />
                <text
                  x={pt.x}
                  y={isPos ? barY - 7 : barY + barH + 14}
                  textAnchor="middle"
                  fill={isPos ? '#0B4F6C' : '#C03546'}
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatSignedNumber(pt.val, 0)}
                </text>
              </g>
            );
          })}

        {/* Interactive Data Nodes & Accessible Hit Columns */}
        {points.map((pt) => {
          const isSelected = pt.row.year === selectedYear;
          const isHovered = pt.row.year === hoveredYear;
          const showPeakAnnotation =
            metric === 'annual' &&
            (pt.row.year === 2010 || pt.row.year === 2019 || pt.row.year === 2020);

          return (
            <g
              key={pt.row.year}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredYear(pt.row.year)}
              onClick={() => onSelectYear && onSelectYear(pt.row.year)}
              tabIndex={0}
              role="button"
              aria-label={`Select year ${pt.row.year}: ${formatNumber(
                pt.row.world_production_mt,
                0
              )} million tonnes`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (onSelectYear) onSelectYear(pt.row.year);
                }
              }}
            >
              <rect
                x={pt.x - plotW / (series.length * 2)}
                y={margin.top}
                width={plotW / series.length}
                height={plotH + 24}
                fill="transparent"
              />

              {metric !== 'yoy' && (
                <>
                  {(isSelected || isHovered) && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={10.5}
                      fill="rgba(56, 228, 247, 0.25)"
                      stroke="#0E7C98"
                      strokeWidth="1.2"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected || isHovered ? 5.5 : 4}
                    fill={isSelected ? '#071A24' : '#FFFFFF'}
                    stroke={strokeColor}
                    strokeWidth="2.3"
                  />
                </>
              )}

              {showPeakAnnotation && (
                <text
                  x={pt.row.year === 2020 ? pt.x - 4 : pt.x}
                  y={
                    pt.row.year === 2019
                      ? pt.y - 14
                      : pt.row.year === 2020
                      ? pt.y + 20
                      : pt.y - 13
                  }
                  textAnchor={pt.row.year === 2020 ? 'end' : 'middle'}
                  fill="#071A24"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatNumber(pt.row.world_production_mt, 0)} Mt
                </text>
              )}

              <text
                x={pt.x}
                y={height - 14}
                textAnchor="middle"
                fill={isSelected || isHovered ? '#071A24' : '#4B6875'}
                fontSize="11.5"
                fontWeight={isSelected || isHovered ? '700' : '400'}
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.row.year}
              </text>
            </g>
          );
        })}

        {/* Baseline Axis */}
        <line
          x1={margin.left}
          x2={width - margin.right}
          y1={margin.top + plotH}
          y2={margin.top + plotH}
          stroke="rgba(7, 26, 36, 0.22)"
          strokeWidth="1"
        />
      </svg>

      {/* Clamped Floating Tooltip */}
      {hoveredPoint && (
        <div className="ow-chart-tooltip" style={{ left: tooltipLeftStyle }}>
          <div className="ow-chart-tooltip-year">YEAR {hoveredPoint.row.year}</div>
          <div className="ow-chart-tooltip-row">
            <span>Global Output</span>
            <strong className="ow-mono">
              {formatNumber(hoveredPoint.row.world_production_mt, 0)} Mt
            </strong>
          </div>
          <div className="ow-chart-tooltip-row">
            <span>YoY Change</span>
            <strong className="ow-mono">
              {hoveredPoint.row.yearly_change_mt === null
                ? 'Base year'
                : `${formatSignedNumber(
                    hoveredPoint.row.yearly_change_mt,
                    0
                  )} Mt (${formatSignedNumber(hoveredPoint.row.yearly_change_pct, 2, '%')})`}
            </strong>
          </div>
          <div className="ow-chart-tooltip-row">
            <span>Cumulative</span>
            <strong className="ow-mono">
              {formatNumber(hoveredPoint.row.cumulative_mt, 0)} Mt
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}

const REGION_SERIES = [
  { key: 'Europe', color: '#071A24', label: 'Europe (2010, 2015–2020)' },
  { key: 'China', color: '#0E7C98', label: 'China (2010, 2020)' },
  { key: 'North America', color: '#0D7A5F', label: 'North America (2020 only)' },
];

/**
 * Zero-dependency responsive grouped benchmark chart for Function F3
 * (Regional Production Comparison: Europe, China, North America).
 * Never interpolates or zero-fills missing years; renders unrecorded dashed slots instead.
 */
export function RegionalComparisonChart({ rows = [], mode = 'mt' }) {
  const [hoveredGroup, setHoveredGroup] = useState(null);

  const grouped = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      if (!map.has(row.year)) {
        map.set(row.year, {
          year: row.year,
          world_mt: row.world_production_mt,
          regions: {},
        });
      }
      map.get(row.year).regions[row.region] = row;
    });
    return Array.from(map.values()).sort((a, b) => a.year - b.year);
  }, [rows]);

  const width = 920;
  const height = 282;
  const margin = { top: 28, right: 24, bottom: 38, left: 58 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const maxVal = mode === 'pct' ? 40 : 140;
  const ticks = mode === 'pct' ? [0, 10, 20, 30, 40] : [0, 35, 70, 105, 140];

  const yScale = (v) => margin.top + plotH - (v / maxVal) * plotH;
  const groupStep = grouped.length > 0 ? plotW / grouped.length : plotW;
  const barW = Math.min(26, Math.max(12, (groupStep * 0.72) / 3));
  const barGap = 5;

  const activeGroup = useMemo(() => {
    if (!hoveredGroup) return null;
    return grouped.find((g) => g.year === hoveredGroup) || null;
  }, [hoveredGroup, grouped]);

  const activeGroupIndex = useMemo(() => {
    if (!hoveredGroup) return -1;
    return grouped.findIndex((g) => g.year === hoveredGroup);
  }, [hoveredGroup, grouped]);

  const tooltipLeft =
    activeGroupIndex >= 0
      ? activeGroupIndex >= grouped.length / 2
        ? `clamp(8px, calc(${((margin.left + groupStep * activeGroupIndex) / width) * 100}% - 222px), calc(100% - 222px))`
        : `clamp(8px, calc(${((margin.left + groupStep * (activeGroupIndex + 1)) / width) * 100}% + 8px), calc(100% - 222px))`
      : '8px';

  return (
    <div className="ow-svg-chart-wrap" onMouseLeave={() => setHoveredGroup(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="ow-svg-chart"
        role="img"
        aria-label={
          mode === 'pct'
            ? 'Grouped bar chart comparing Europe, China, and North America share of global plastic production'
            : 'Grouped bar chart comparing Europe, China, and North America plastic production in million tonnes'
        }
      >
        {ticks.map((tick) => {
          const y = yScale(tick);
          return (
            <g key={tick}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y}
                y2={y}
                stroke="rgba(7, 26, 36, 0.09)"
                strokeDasharray="3 4"
              />
              <text
                x={margin.left - 12}
                y={y + 4}
                textAnchor="end"
                fill="#4B6875"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {mode === 'pct' ? `${tick}%` : `${tick}`}
              </text>
            </g>
          );
        })}

        <text
          x={margin.left}
          y={15}
          fill="#0B4F6C"
          fontSize="10.5"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {mode === 'pct'
            ? 'SHARE OF GLOBAL PRODUCTION (%)'
            : 'REGIONAL PRODUCTION VOLUME (MILLION TONNES)'}
        </text>

        {grouped.map((grp, gIdx) => {
          const centerX = margin.left + groupStep * gIdx + groupStep / 2;
          const totalGroupW = REGION_SERIES.length * barW + (REGION_SERIES.length - 1) * barGap;
          const startX = centerX - totalGroupW / 2;
          const isHovered = hoveredGroup === grp.year;

          return (
            <g
              key={grp.year}
              onMouseEnter={() => setHoveredGroup(grp.year)}
              style={{ cursor: 'default' }}
            >
              <rect
                x={margin.left + groupStep * gIdx + 4}
                y={margin.top}
                width={Math.max(0, groupStep - 8)}
                height={plotH}
                rx="4"
                fill={isHovered ? 'rgba(223, 241, 246, 0.65)' : 'transparent'}
              />

              {REGION_SERIES.map((reg, rIdx) => {
                const rec = grp.regions[reg.key];
                const bx = startX + rIdx * (barW + barGap);

                if (!rec) {
                  return (
                    <line
                      key={reg.key}
                      x1={bx + 2}
                      x2={bx + barW - 2}
                      y1={margin.top + plotH - 3}
                      y2={margin.top + plotH - 3}
                      stroke="rgba(7, 26, 36, 0.22)"
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                    />
                  );
                }

                const val = mode === 'pct' ? rec.share_of_world_pct : rec.regional_production_mt;
                const by = yScale(val);
                const bh = Math.max(3, margin.top + plotH - by);

                return (
                  <g key={reg.key}>
                    <rect
                      x={bx}
                      y={by}
                      width={barW}
                      height={bh}
                      rx="2"
                      fill={reg.color}
                      style={{ transition: 'y 220ms ease, height 220ms ease' }}
                    />
                    {reg.key === 'North America' && (
                      <rect x={bx} y={by} width={barW} height={3} rx="1" fill="#38E4F7" />
                    )}
                    <text
                      x={bx + barW / 2}
                      y={by - 6}
                      textAnchor="middle"
                      fill="#071A24"
                      fontSize="9.5"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {mode === 'pct' ? `${formatNumber(val, 1)}%` : formatNumber(val, 1)}
                    </text>
                  </g>
                );
              })}

              <text
                x={centerX}
                y={height - 14}
                textAnchor="middle"
                fill={isHovered ? '#071A24' : '#4B6875'}
                fontSize="11.5"
                fontWeight={isHovered ? '700' : '500'}
                fontFamily="JetBrains Mono, monospace"
              >
                {grp.year}
              </text>
            </g>
          );
        })}

        <line
          x1={margin.left}
          x2={width - margin.right}
          y1={margin.top + plotH}
          y2={margin.top + plotH}
          stroke="rgba(7, 26, 36, 0.22)"
          strokeWidth="1"
        />
      </svg>

      {activeGroup && activeGroupIndex >= 0 && (
        <div className="ow-chart-tooltip" style={{ left: tooltipLeft }}>
          <div className="ow-chart-tooltip-year">
            YEAR {activeGroup.year} · WORLD {formatNumber(activeGroup.world_mt, 0)} Mt
          </div>
          {REGION_SERIES.map((reg) => {
            const rec = activeGroup.regions[reg.key];
            return (
              <div key={reg.key} className="ow-chart-tooltip-row">
                <span>{reg.key}</span>
                <strong className="ow-mono">
                  {rec
                    ? `${formatNumber(rec.regional_production_mt, 1)} Mt (${formatNumber(
                        rec.share_of_world_pct,
                        1
                      )}%)`
                    : 'Not reported'}
                </strong>
              </div>
            );
          })}
        </div>
      )}

      <div className="ow-chart-legend">
        {REGION_SERIES.map((reg) => (
          <span key={reg.key} className="ow-legend-item">
            <span className="ow-legend-swatch" style={{ backgroundColor: reg.color }} />
            <span>{reg.label}</span>
          </span>
        ))}
        <span className="ow-legend-item">
          <span
            style={{
              width: 14,
              borderBottom: '2px dashed rgba(7, 26, 36, 0.34)',
              display: 'inline-block',
            }}
          />
          <span>No published record for year (not interpolated)</span>
        </span>
      </div>
    </div>
  );
}
