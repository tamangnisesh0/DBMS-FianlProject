import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import api from './services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import HomePage from './pages/HomePage';
import { LoadingState } from './components/StateViews';

// Route-level code splitting + prefetchable chunk loaders
export const routeLoaders = {
  '/ocean-issues': () => import('./pages/OceanIssuesPage'),
  '/production': () => import('./pages/ProductionPage'),
  '/marine-life': () => import('./pages/MarineLifePage'),
  '/research': () => import('./pages/ResearchPage'),
  '/about': () => import('./pages/AboutPage'),
};

const OceanIssuesPage = lazy(routeLoaders['/ocean-issues']);
const ProductionPage = lazy(routeLoaders['/production']);
const MarineLifePage = lazy(routeLoaders['/marine-life']);
const ResearchPage = lazy(routeLoaders['/research']);
const AboutPage = lazy(routeLoaders['/about']);

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function NotFoundPage() {
  return (
    <section className="ow-section ow-section-paper">
      <div className="ow-container">
        <div className="ow-state-box">
          <p className="ow-state-kicker">404 · Route Not Found</p>
          <h1 className="ow-section-heading" style={{ fontSize: '2rem' }}>
            PAGE NOT FOUND
          </h1>
          <p className="ow-state-text">
            The requested Ocean Watch research page does not exist.
          </p>
          <Link to="/" className="ow-btn ow-btn-primary">
            Return to Home
          </Link>
        </div>
      </div>
    </section>
  );
}

function RouteFallback() {
  return (
    <section className="ow-section ow-section-paper">
      <div className="ow-container">
        <LoadingState message="Loading research module..." />
      </div>
    </section>
  );
}

export default function App() {
  const location = useLocation();
  const [dbStatus, setDbStatus] = useState('checking');

  // Shared health check with periodic recovery if backend comes online later
  useEffect(() => {
    let active = true;
    const check = () => {
      api
        .getHealth()
        .then(() => {
          if (active) setDbStatus('connected');
        })
        .catch(() => {
          if (active) setDbStatus('offline');
        });
    };

    check();
    const interval = setInterval(check, 45_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="ow-shell">
      <a href="#main-content" className="ow-skip-link">
        Skip to main content
      </a>

      <ScrollToTop />
      <Navbar dbStatus={dbStatus} routeLoaders={routeLoaders} />

      <main id="main-content" className="ow-main" key={location.pathname}>
        <ErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              {/* Primary Ocean Watch Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/ocean-issues" element={<OceanIssuesPage />} />
              <Route path="/production" element={<ProductionPage />} />
              <Route path="/marine-life" element={<MarineLifePage />} />
              <Route path="/research" element={<ResearchPage />} />
              <Route path="/about" element={<AboutPage />} />

              {/* Backward-Compatible Legacy Route Aliases */}
              <Route path="/explorer" element={<Navigate to="/ocean-issues" replace />} />
              <Route path="/information" element={<Navigate to="/ocean-issues" replace />} />
              <Route path="/dashboard" element={<Navigate to="/ocean-issues" replace />} />
              <Route path="/regions" element={<Navigate to="/production" replace />} />
              <Route path="/ocean-impact" element={<Navigate to="/marine-life" replace />} />
              <Route path="/creatures" element={<Navigate to="/marine-life" replace />} />
              <Route path="/references" element={<Navigate to="/research" replace />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      <Footer dbStatus={dbStatus} />
    </div>
  );
}
