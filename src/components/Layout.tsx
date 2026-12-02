import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ThemeChoice, useAppState } from '../state/progress';

const THEME_OPTIONS: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Auto' },
];

export const Layout: React.FC = () => {
  const { theme, setTheme } = useAppState();

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-link">
            <span className="brand-mark mono" aria-hidden="true">
              ⊢
            </span>
            <span className="brand-text">
              <strong>COMP40018</strong> Logic Prep
            </span>
          </Link>

          <nav className="top-nav" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
            >
              Modules
            </NavLink>
            <NavLink
              to="/prover"
              className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
            >
              Prover
            </NavLink>
            <NavLink
              to="/rules"
              className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
            >
              Rules
            </NavLink>
          </nav>

          <div className="theme-switcher" role="group" aria-label="Color theme">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`theme-btn ${theme === opt.value ? 'is-active' : ''}`}
                aria-pressed={theme === opt.value}
                onClick={() => setTheme(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main id="main-content" className="main-container" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <p>
            Imperial COMP40018 <strong>Logic &amp; Reasoning</strong> (Propositional Logic only) ·
            100% client-side Fitch verifier &amp; semantic engine · progress saved locally.
          </p>
        </div>
      </footer>
    </div>
  );
};
