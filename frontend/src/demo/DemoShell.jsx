import { useEffect, useState, useSyncExternalStore } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import MobileApp from '../pages/MobileApp';
import { simulateSurge } from './demoSocket';
import './demo-shell.css';

const wideScreen = window.matchMedia('(min-width: 1200px)');

function useWideScreen() {
  return useSyncExternalStore(
    (onChange) => {
      wideScreen.addEventListener('change', onChange);
      return () => wideScreen.removeEventListener('change', onChange);
    },
    () => wideScreen.matches
  );
}

function SurgeButton() {
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const onDone = () => setRunning(false);
    window.addEventListener('demo:surge-done', onDone);
    return () => window.removeEventListener('demo:surge-done', onDone);
  }, []);

  const start = () => {
    setRunning(true);
    simulateSurge();
  };

  return (
    <button type="button" className="demo-surge" data-tour="demo-surge" onClick={start} disabled={running}>
      <span>Simulate surge</span>
    </button>
  );
}

/** Hosted-demo frame: page links, the surge button and, on wide screens, the phone beside the dashboard. */
export default function DemoShell({ children }) {
  const { pathname } = useLocation();
  const docked = useWideScreen() && pathname === '/dashboard';

  return (
    <div className={docked ? 'demo-shell demo-docked' : 'demo-shell'}>
      <header className="demo-bar">
        <nav className="demo-nav" aria-label="Demo pages">
          <NavLink to="/dashboard" data-tour="nav-dashboard">Command dashboard</NavLink>
          <NavLink to="/mobile" data-tour="nav-phone">Citizen phone</NavLink>
        </nav>
        <SurgeButton />
      </header>
      <div className="demo-main">
        <main className="demo-page">{children}</main>
        {docked && (
          <aside className="demo-dock" aria-label="Citizen phone">
            <div className="demo-phone">
              <MobileApp />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
