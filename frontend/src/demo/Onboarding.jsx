import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { tourConfig } from './tourConfig';

const BASE = import.meta.env.BASE_URL;

/**
 * Loads the first-run onboarding (public/onboarding/ob-tour.js) for the hosted demo and renders nothing.
 * Mount once inside <BrowserRouter>. The script ignores a second load, so StrictMode's double effect is safe.
 */
export default function Onboarding() {
  const navigate = useNavigate();
  // The tour keeps calling the navigate from the first render, so it reads the latest one through a ref.
  const navigateRef = useRef(navigate);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    window.OB_CONFIG = {
      ...tourConfig,
      navigate: (route) => navigateRef.current(route),
      onRoute: (route) => window.location.pathname === route,
    };

    if (!document.querySelector('link[data-ob-tour]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${BASE}onboarding/ob-tour.css`;
      link.setAttribute('data-ob-tour', '');
      document.head.appendChild(link);
    }
    if (!document.querySelector('script[data-ob-tour]')) {
      const script = document.createElement('script');
      script.src = `${BASE}onboarding/ob-tour.js`;
      script.defer = true;
      script.setAttribute('data-ob-tour', '');
      document.body.appendChild(script);
    }
  }, []);

  return null;
}
