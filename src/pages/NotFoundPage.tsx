import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="page-not-found">
      <p className="eyebrow mono">404 · ⊥</p>
      <h1 className="page-title">Page not found</h1>
      <p className="page-lead">
        That route does not match any module, drill, or tool on this site.
      </p>
      <div className="hero-actions">
        <Link to="/" className="btn btn-primary">
          Back to Modules
        </Link>
        <Link to="/prover" className="btn btn-secondary">
          Open Prover Sandbox
        </Link>
      </div>
    </div>
  );
};
