import React from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DrillPage } from './pages/DrillPage';
import { HomePage } from './pages/HomePage';
import { ModulePage } from './pages/ModulePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProverPage } from './pages/ProverPage';
import { RulesPage } from './pages/RulesPage';
import { AppStateProvider } from './state/progress';

export const App: React.FC = () => {
  return (
    <AppStateProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/m/:moduleId" element={<ModulePage />} />
            <Route path="/m/:moduleId/d/:drillId" element={<DrillPage />} />
            <Route path="/prover" element={<ProverPage />} />
            <Route path="/rules" element={<RulesPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppStateProvider>
  );
};

export default App;
