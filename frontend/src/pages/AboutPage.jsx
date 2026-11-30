import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import api from '../services/api';
import { Reveal } from '../components/Reveal';

const SCHEMA_TABLES = [
  {
    name: 'Ocean_location_region',
    keys: 'PK: region_id',
    role: 'Master lookup table for regional plastic production geographies (Europe, China, North America).',
    countKey: 'total_regions',
    fallbackCount: 3,
  },
  {
    name: 'Ocean',
    keys: 'PK: ocean_id · FK: region_id',
    role: 'Catalog of major ocean basins (Pacific, Atlantic, Indian, Southern, Arctic, Mediterranean Sea).',
    countKey: 'total_oceans',
    fallbackCount: 6,
  },
  {
    name: 'Plastic_production',
    keys: 'PK: year · FK: ocean_id',
    role: 'Annual global plastic production series from 2010 to 2020 in million metric tonnes (Mt).',
    countKey: 'production_years',
    fallbackCount: 11,
  },
  {
    name: 'Reference',
    keys: 'PK: reference_id',
    role: 'Deduplicated bibliography of peer-reviewed scientific articles and institutional reports with DOIs.',
    countKey: 'total_references',
    fallbackCount: 18,
  },
  {
    name: 'Estimate',
    keys: 'PK: estimate_id · FK: ocean_id, reference_id',
    role: 'Published marine plastic leakage, floating stock, country coastal waste, and projection estimates.',
    countKey: 'total_estimates',
    fallbackCount: 45,
  },
  {
    name: 'Deep_sea_finding',
    keys: 'PK: finding_id · FK: reference_id',
    role: 'Verified deep-sea creature and seafloor community plastic ingestion and hotspot findings.',
    countKey: 'total_creatures',
    fallbackCount: 4,
  },
  {
    name: 'Regional_production',
    keys: 'Composite PK/FK: (region_id, year)',
    role: 'Junction table linking regional production benchmarks to global annual output for share computation.',
    countKey: 'total_regional_records',
    fallbackCount: 10,
  },
];

const SYSTEM_FUNCTIONS = [
  {
    code: 'F1',
    name: 'Browse & Search Plastic Estimates',
    endpoint: 'GET /api/estimates/search',
    sql: 'Estimate ⋈ Reference ⟕ Ocean with parameterized keyword, period, measurement, source_type, and ocean filters + LIMIT/OFFSET pagination.',
    to: '/ocean-issues',
  },
  {
    code: 'F2',
    name: 'Track World Plastic Production',
    endpoint: 'GET /api/production/yearly',
    sql: 'MySQL 8.0 window functions LAG(global_mt) OVER (ORDER BY year) and SUM(global_mt) OVER (ORDER BY year) across 2010–2020.',
    to: '/production',
  },
  {
    code: 'F3',
    name: 'Compare Regional Plastic Production',
    endpoint: 'GET /api/regions',
    sql: '3-table JOIN across Regional_production, Ocean_location_region, and Plastic_production computing ROUND((production_mt / global_mt) * 100, 2).',
    to: '/production',
  },
  {
    code: 'F4',
    name: 'View Deep-Sea Creature Impact Records',
    endpoint: 'GET /api/creatures',
    sql: 'Deep_sea_finding ⋈ Reference returning species/community, plastic effect, publication year, confidence, citation, and DOI.',
    to: '/marine-life',
  },
  {
    code: 'F5',
    name: 'Scientific Reference Lookup',
    endpoint: 'GET /api/references',
    sql: 'Reference ⟕ Estimate ⟕ Deep_sea_finding aggregated via COUNT(DISTINCT e.estimate_id) and COUNT(DISTINCT d.finding_id).',
    to: '/research',
  },
];

const LIMITATIONS = [
  {
    id: 'synthesis',
    title: 'Literature Synthesis Rather Than Primary Ocean Sampling',
    body: 'Ocean Watch synthesizes published peer-reviewed scientific literature and institutional reports compiled for the DBSN-F2026 Database Design Project. The platform does not report newly collected oceanographic samples or independent field measurements.',
  },
  {
    id: 'regional',
    title: 'Incomplete Regional Production Coverage (F3)',
    body: 'Verified regional production benchmarks in Regional_production are intentionally uneven across years: Europe covers 2010 and 2015–2020 (7 records), China covers 2010 and 2020 only (2 records), and North America covers 2020 only (1 record). Unreported intervening years are never interpolated, estimated, or zero-filled.',
  },
  {
    id: 'heterogeneous',
    title: 'Heterogeneous Estimate Units & Non-Numeric Text Ranges (F1)',
    body: 'Scientific estimates across the 45 records in Estimate measure distinct physical quantities—annual land-to-ocean fluxes (million tonnes/yr), floating surface stocks (tonnes), upper-water-column microplastic inventories (million tonnes), and cumulative historical totals. Reported values often contain ranges and embedded explanations (e.g., "4.8 - 12.7 (mid-estimate 8)") and are preserved verbatim rather than coerced into single numbers.',
  },
  {
    id: 'deepsea-schema',
    title: 'Absence of Depth & Geographic Columns in Deep_sea_finding (F4)',
    body: 'The finalized 7-table schema stores creature, effect, year, confidence, and reference_id in Deep_sea_finding without separate depth or location attributes. Because deep-sea hadal and bathyal sampling expeditions remain logistically sparse, only four verified biological records are stored, and any geographic or depth details shown in the interface are explicitly attributed to the cited papers.',
  },
  {
    id: 'audit',
    title: 'Transparent Confidence & Audit Flags',
    body: 'Certain records carry dataset audit flags such as "Figure checked; check DOI", "Check DOI", or "Check figure against Table 1". Rather than concealing or silently rewriting these provenance markers, Ocean Watch displays them verbatim alongside direct links to primary DOIs and reports.',
  },
];

export default function AboutPage() {
  const [counts, setCounts] = useState(null);
  const [openLimitation, setOpenLimitation] = useState('synthesis');

  useEffect(() => {
    const controller = new AbortController();
    api
      .getDashboard({ signal: controller.signal })
      .then((res) => setCounts(res.data?.counts || null))
      .catch(() => {
        // Non-blocking fallback when offline
      });
    return () => controller.abort();
  }, []);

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
                <span>ABOUT OCEAN WATCH</span>
                <span className="ow-eyebrow-rule" aria-hidden="true" />
                <span>DBSN-F2026 Final Project</span>
              </div>
              <h1 className="ow-display-title">METHODOLOGY &amp; ARCHITECTURE</h1>
            </div>

            <p className="ow-lead">
              A relational scientific research platform uniting a decade of published plastic
              production statistics, marine leakage estimates, and deep-sea biological evidence
              under UN Sustainable Development Goal 14.
            </p>
          </div>

          <div className="ow-masthead-meta">
            <span>SCOPE: 2010–2020</span>
            <span>DATABASE: MySQL 8.0 (ocean_plastic_db · 7 tables)</span>
            <span>DATA NATURE: Synthesis of peer-reviewed published literature</span>
          </div>
        </div>
      </section>

      {/* Section 01: UN SDG 14 — Life Below Water */}
      <section id="sdg14" className="ow-section ow-section-paper">
        <div className="ow-container">
          <Reveal>
            <div className="ow-sdg-callout">
              <div>
                <div
                  className="ow-mono"
                  style={{ fontSize: '0.72rem', letterSpacing: '0.14em', opacity: 0.78 }}
                >
                  UNITED NATIONS
                </div>
                <div className="ow-sdg-num">SDG 14</div>
              </div>

              <div>
                <h2
                  className="ow-section-heading"
                  style={{ color: '#FFFFFF', marginBottom: '14px' }}
                >
                  LIFE BELOW WATER
                </h2>
                <p
                  style={{
                    fontSize: '1rem',
                    lineHeight: 1.7,
                    color: 'var(--ink-on-dark-muted)',
                    maxWidth: '68ch',
                  }}
                >
                  UN Sustainable Development Goal 14 calls on nations to conserve and sustainably
                  use the oceans, seas, and marine resources—specifically{' '}
                  <strong style={{ color: '#FFFFFF' }}>Target 14.1</strong>: preventing and
                  significantly reducing marine pollution of all kinds, in particular from
                  land-based activities, including marine debris. Ocean Watch supports
                  evidence-based understanding of SDG 14 by making published plastic production,
                  ocean leakage, and deep-sea impact data structured, queryable, and transparently
                  traceable to primary scientific literature.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 02: Background, Objectives, Scope & Methodology */}
      <section className="ow-section ow-section-secondary ow-border-top">
        <div className="ow-container">
          <Reveal>
            <div className="ow-essay-grid" style={{ marginBottom: '36px' }}>
              <div>
                <div className="ow-eyebrow">
                  <span>01</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Background &amp; Objectives</span>
                </div>
                <h2 className="ow-section-heading">
                  STRUCTURING A DECADE OF MARINE PLASTIC RESEARCH
                </h2>
              </div>

              <div className="ow-prose">
                <p>
                  <strong>Project Background:</strong> Developed for the{' '}
                  <strong>DBSN-F2026 Database Design Project</strong> (<em>10 Years of Plastic&apos;s
                  Impact on Marine and Deep-Sea Creatures</em>), Ocean Watch addresses a core
                  challenge in environmental research: critical figures on plastic manufacturing,
                  coastal waste leakage, floating stocks, and deep-sea biological ingestion are
                  scattered across incompatible PDFs, tables, and journal supplements.
                </p>
                <p>
                  <strong>Research Objectives:</strong> Our goal was to normalize these disparate
                  studies into a rigorous 7-table relational schema where every metric resolves by
                  foreign key to a deduplicated scientific citation, and to deliver five interactive
                  database functions (F1–F5) for exploration without distorting original scientific
                  uncertainty.
                </p>
                <p>
                  <strong>Project Scope (2010–2020):</strong> The longitudinal core tracks eleven
                  consecutive years of annual global plastic production from{' '}
                  <strong>265 million tonnes in 2010</strong> to{' '}
                  <strong>367 million tonnes in 2020</strong> (a cumulative total of{' '}
                  <strong>3,542 million tonnes</strong>), alongside regional benchmarks for Europe,
                  China, and North America and contextual historical baselines (1950–2015) and
                  business-as-usual projections (2025, 2030, 2040) reported in cited literature.
                </p>
              </div>
            </div>

            <div
              className="ow-essay-grid"
              style={{ paddingTop: '28px', borderTop: '1px solid var(--border-default)' }}
            >
              <div>
                <div className="ow-eyebrow">
                  <span>02</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Data Methodology</span>
                </div>
                <h2 className="ow-section-heading">
                  SYNTHESIS OF PUBLISHED SCIENTIFIC LITERATURE
                </h2>
              </div>

              <div className="ow-prose">
                <p>
                  <strong>Secondary Research Synthesis:</strong> Ocean Watch synthesizes published
                  peer-reviewed scientific papers (including studies in <em>Science</em>,{' '}
                  <em>Science Advances</em>, <em>Nature Communications</em>, <em>PNAS</em>,{' '}
                  <em>Royal Society Open Science</em>, <em>Zootaxa</em>, and{' '}
                  <em>Environmental Pollution</em>) and institutional assessments (Plastics Europe,
                  OECD, IUCN, UNEP). It does <strong>not</strong> present newly collected ocean
                  samples.
                </p>
                <p>
                  <strong>Verbatim Integrity:</strong> Scientific estimates frequently carry wide
                  uncertainty ranges, parenthetical notes, and mixed units. Rather than stripping
                  uncertainty to force numeric columns, <span className="ow-mono">Estimate.value</span>{' '}
                  stores original text values verbatim, while numeric window calculations (F2) and
                  regional share ratios (F3) run exclusively on verified numeric production tables.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 03: Database Architecture (7 Tables + F1–F5) */}
      <section id="architecture" className="ow-section ow-section-paper ow-border-top">
        <div className="ow-container">
          <Reveal>
            <div className="ow-split-header">
              <div>
                <div className="ow-eyebrow">
                  <span>03</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Database Architecture</span>
                </div>
                <h2 className="ow-section-heading">SEVEN RELATIONAL TABLES IN MYSQL 8.0</h2>
              </div>

              <p className="ow-lead">
                The existing <span className="ow-mono">ocean_plastic_db</span> schema is preserved
                intact—served through a parameterized Node.js + Express + mysql2 API without
                exposing credentials to the browser.
              </p>
            </div>

            <div className="ow-table-shell ow-table-responsive" style={{ marginBottom: '32px' }}>
              <table className="ow-table">
                <thead>
                  <tr>
                    <th>Table Name</th>
                    <th>Primary &amp; Foreign Keys</th>
                    <th>Scientific Role</th>
                    <th className="ow-text-right">Rows</th>
                  </tr>
                </thead>
                <tbody>
                  {SCHEMA_TABLES.map((tbl) => (
                    <tr key={tbl.name}>
                      <td
                        data-label="Table"
                        className="ow-mono"
                        style={{ fontWeight: 600, color: 'var(--ink-primary)' }}
                      >
                        {tbl.name}
                      </td>
                      <td
                        data-label="Keys"
                        className="ow-mono"
                        style={{ fontSize: '0.75rem', color: 'var(--ocean-primary)' }}
                      >
                        {tbl.keys}
                      </td>
                      <td data-label="Role">{tbl.role}</td>
                      <td
                        data-label="Rows"
                        className="ow-mono ow-text-right"
                        style={{ fontWeight: 600 }}
                      >
                        {counts && counts[tbl.countKey] !== undefined
                          ? counts[tbl.countKey]
                          : tbl.fallbackCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ow-eyebrow">
              <span>SYSTEM FUNCTIONS</span>
              <span className="ow-eyebrow-rule" aria-hidden="true" />
              <span>Parameterized REST Endpoints (F1–F5)</span>
            </div>

            <div className="ow-directory-list">
              {SYSTEM_FUNCTIONS.map((fn) => (
                <Link key={fn.code} to={fn.to} className="ow-directory-item">
                  <span className="ow-directory-code">{fn.code}</span>
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '1.04rem',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {fn.name}
                    </div>
                    <div
                      className="ow-mono"
                      style={{ fontSize: '0.73rem', color: 'var(--ocean-primary)', marginTop: '3px' }}
                    >
                      {fn.endpoint}
                    </div>
                  </div>
                  <span className="ow-directory-desc">{fn.sql}</span>
                  <span className="ow-directory-count">
                    <span>Open</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 04: Research Limitations (Smooth Accordion) */}
      <section id="limitations" className="ow-section ow-section-secondary ow-border-top">
        <div className="ow-container">
          <Reveal>
            <div className="ow-essay-grid">
              <div>
                <div className="ow-eyebrow">
                  <span>04</span>
                  <span className="ow-eyebrow-rule" aria-hidden="true" />
                  <span>Scientific Transparency</span>
                </div>
                <h2 className="ow-section-heading">RESEARCH LIMITATIONS</h2>
                <p className="ow-lead" style={{ marginTop: '14px', fontSize: '0.95rem' }}>
                  Honest documentation of coverage gaps, schema boundaries, and verification flags
                  inherent to synthesizing multi-study oceanographic datasets.
                </p>
              </div>

              <div className="ow-accordion">
                {LIMITATIONS.map((item) => {
                  const isOpen = openLimitation === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`ow-accordion-item${isOpen ? ' is-open' : ''}`}
                    >
                      <button
                        type="button"
                        className="ow-accordion-trigger"
                        aria-expanded={isOpen}
                        onClick={() => setOpenLimitation(isOpen ? null : item.id)}
                      >
                        <span>{item.title}</span>
                        <ChevronDown size={18} className="ow-accordion-icon" aria-hidden="true" />
                      </button>
                      <div className="ow-accordion-panel">
                        <div className="ow-accordion-inner">
                          <p className="ow-accordion-body">{item.body}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
