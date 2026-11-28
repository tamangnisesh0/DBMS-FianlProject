import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { prefetchRouteData } from '../services/api';
import { OceanWatchMark } from './BrandLogo';

const PRIMARY_NAV = [
  { to: '/', label: 'Home', code: '00', end: true },
  { to: '/ocean-issues', label: 'Ocean Issues', code: 'F1' },
  { to: '/production', label: 'Production', code: 'F2·F3' },
  { to: '/marine-life', label: 'Marine Life', code: 'F4' },
  { to: '/research', label: 'Research', code: 'F5' },
];

export default function Navbar({ dbStatus = 'checking', routeLoaders = {} }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const progressRef = useRef(null);
  const prefetchedRef = useRef(new Set());
  const location = useLocation();
  const isHome = location.pathname === '/';

  // Prefetch both JS chunk and API data on hover/focus for instant route transitions
  const handlePrefetch = useCallback(
    (path) => {
      if (prefetchedRef.current.has(path)) return;
      prefetchedRef.current.add(path);
      if (routeLoaders[path]) {
        routeLoaders[path]().catch(() => {});
      }
      prefetchRouteData(path);
    },
    [routeLoaders]
  );

  // GPU-composited scroll progress bar + adaptive navbar elevation
  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      setScrolled(scrollY > 24);

      if (progressRef.current) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
        progressRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const statusText =
    dbStatus === 'connected'
      ? 'MySQL Live'
      : dbStatus === 'offline'
      ? 'DB Offline'
      : 'Connecting';

  return (
    <>
      <header
        className={`ow-header${isHome ? ' is-hero-overlay' : ''}${scrolled ? ' is-scrolled' : ''}`}
      >
        <div className="ow-container ow-header-inner">
          {/* LEFT: Brand Mark */}
          <Link
            to="/"
            className="ow-brand"
            aria-label="Ocean Watch Home"
            onMouseEnter={() => handlePrefetch('/')}
          >
            <OceanWatchMark size={24} light={isHome} />
            <span className="ow-brand-stack">
              <span className="ow-brand-name">OCEAN WATCH</span>
              <span className="ow-brand-sub">BATHYMETRIC ATLAS</span>
            </span>
          </Link>

          {/* CENTER: Primary Navigation */}
          <nav className="ow-nav-center" aria-label="Primary Navigation">
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={Boolean(item.end)}
                onMouseEnter={() => handlePrefetch(item.to)}
                onFocus={() => handlePrefetch(item.to)}
                className={({ isActive }) => `ow-nav-link${isActive ? ' is-active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* RIGHT: About, Live DB Indicator & Mobile Menu Trigger */}
          <div className="ow-nav-right">
            <NavLink
              to="/about"
              onMouseEnter={() => handlePrefetch('/about')}
              onFocus={() => handlePrefetch('/about')}
              className={({ isActive }) =>
                `ow-nav-link ow-nav-about-desktop${isActive ? ' is-active' : ''}`
              }
            >
              About
            </NavLink>

            <span
              className="ow-nav-status-pill"
              title="Live MySQL 8.0 ocean_plastic_db connection status"
            >
              <span className={`ow-status-dot is-${dbStatus}`} aria-hidden="true" />
              <span>{statusText}</span>
            </span>

            <button
              type="button"
              className="ow-mobile-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="ow-mobile-drawer"
            >
              {menuOpen ? <X size={20} strokeWidth={1.8} /> : <Menu size={20} strokeWidth={1.8} />}
            </button>
          </div>
        </div>

        {/* Reading Depth Progress Line */}
        <div ref={progressRef} className="ow-scroll-progress" aria-hidden="true" />
      </header>

      {/* Mobile Drawer Backdrop */}
      <div
        className={`ow-mobile-backdrop${menuOpen ? ' is-open' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      />

      {/* Responsive Mobile Navigation Sheet */}
      <div
        id="ow-mobile-drawer"
        className={`ow-mobile-drawer${menuOpen ? ' is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <nav className="ow-container ow-mobile-nav" aria-label="Mobile Navigation">
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              tabIndex={menuOpen ? 0 : -1}
              onTouchStart={() => handlePrefetch(item.to)}
              className={({ isActive }) => `ow-mobile-link${isActive ? ' is-active' : ''}`}
            >
              <span>{item.label}</span>
              <span className="ow-mobile-link-code">{item.code}</span>
            </NavLink>
          ))}
          <NavLink
            to="/about"
            tabIndex={menuOpen ? 0 : -1}
            onTouchStart={() => handlePrefetch('/about')}
            className={({ isActive }) => `ow-mobile-link${isActive ? ' is-active' : ''}`}
          >
            <span>Methodology &amp; About</span>
            <span className="ow-mobile-link-code">SDG 14</span>
          </NavLink>

          <div className="ow-mobile-drawer-meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className={`ow-status-dot is-${dbStatus}`} aria-hidden="true" />
              <span>ocean_plastic_db · {statusText}</span>
            </span>
            <span>2010–2020</span>
          </div>
        </nav>
      </div>
    </>
  );
}
