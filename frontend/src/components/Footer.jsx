import React from 'react';
import { Link } from 'react-router-dom';
import { OceanWatchMark } from './BrandLogo';

export default function Footer({ dbStatus = 'checking' }) {
  return (
    <footer className="ow-footer">
      <div className="ow-container">
        <div className="ow-footer-top">
          <div>
            <Link to="/" className="ow-brand ow-brand-light">
              <OceanWatchMark size={24} light />
              <span className="ow-brand-stack">
                <span className="ow-brand-name">OCEAN WATCH</span>
                <span className="ow-brand-sub">BATHYMETRIC ATLAS</span>
              </span>
            </Link>
            <p className="ow-footer-tagline">UNDERSTANDING WHAT LIES BENEATH.</p>
            <p className="ow-footer-summary">
              An oceanographic research and data exploration platform synthesizing a decade of
              published scientific evidence on global plastic production, marine plastic leakage,
              and deep-sea biological impacts (2010–2020).
            </p>
          </div>

          <div>
            <h2 className="ow-footer-heading">Platform</h2>
            <ul className="ow-footer-list">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/ocean-issues">Ocean Issues (F1)</Link>
              </li>
              <li>
                <Link to="/production">Plastic Production (F2 &amp; F3)</Link>
              </li>
              <li>
                <Link to="/marine-life">Marine Life (F4)</Link>
              </li>
              <li>
                <Link to="/research">Research Library (F5)</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="ow-footer-heading">Methodology</h2>
            <ul className="ow-footer-list">
              <li>
                <Link to="/about">About Ocean Watch</Link>
              </li>
              <li>
                <Link to="/about#sdg14">UN SDG 14 — Life Below Water</Link>
              </li>
              <li>
                <Link to="/about#architecture">Relational Architecture</Link>
              </li>
              <li>
                <Link to="/about#limitations">Research Limitations</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="ow-footer-heading">Database Telemetry</h2>
            <div className="ow-db-status">
              <span className={`ow-status-dot is-${dbStatus}`} aria-hidden="true" />
              <span className="ow-mono">
                {dbStatus === 'connected'
                  ? 'ocean_plastic_db · Online'
                  : dbStatus === 'offline'
                  ? 'ocean_plastic_db · Unreachable'
                  : 'Verifying MySQL 8.0...'}
              </span>
            </div>
            <p className="ow-footer-meta">
              MySQL 8.0 · 7 Relational Tables · Parameterized Express REST API (F1–F5). All
              figures synthesized verbatim from peer-reviewed scientific literature.
            </p>
          </div>
        </div>

        <div className="ow-footer-bottom">
          <span className="ow-mono">DBSN-F2026 · OCEAN WATCH RESEARCH ARCHIVE</span>
          <span>Scope: 2010–2020 · UN SDG 14 Life Below Water</span>
        </div>
      </div>
    </footer>
  );
}
