import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import MobileApp from './pages/MobileApp';
import { DEMO } from './lib/socket';
import 'leaflet/dist/leaflet.css';

// Hosted-demo UI, in its own chunk and left out of normal builds.
const DemoShell = DEMO ? lazy(() => import('./demo/DemoShell')) : null;
const Onboarding = DEMO ? lazy(() => import('./demo/Onboarding')) : null;

function App() {
  const routes = (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/mobile" element={<MobileApp />} />
    </Routes>
  );

  return (
    <BrowserRouter>
      {DEMO ? (
        <Suspense fallback={null}>
          <DemoShell>{routes}</DemoShell>
          <Onboarding />
        </Suspense>
      ) : (
        routes
      )}
    </BrowserRouter>
  );
}

export default App;
