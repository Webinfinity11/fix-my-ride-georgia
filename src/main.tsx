import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { readServiceSnapshot } from './lib/serviceSnapshot'
import { claimRenderOrigin } from './lib/renderOrigin'
import { recordVisitSource } from './utils/visitSource'

const root = document.getElementById('root')!;
const renderOrigin = claimRenderOrigin(root);
if (location.pathname === '/' && document.documentElement.dataset.ssg === '/' && root.querySelector('main h1')) {
  // A captured client DOM is not hydration markup. Leave it usable until the
  // homepage and all its static imports are ready, avoiding a Suspense flash.
  import('./pages/Index').then(
    ({ default: Home }) => createRoot(root).render(<App initialHomeComponent={Home} />),
    () => createRoot(root).render(<App />),
  );
} else if (readServiceSnapshot() && document.documentElement.dataset.ssg === location.pathname.replace(/\/$/, '')) {
  // Keep the server-rendered nodes (especially the LCP image) in place while
  // route code arrives, then attach React behavior through real hydration.
  import('./pages/ServiceDetail').then(({ default: ServicePage }) => {
    const app = <App initialServiceComponent={ServicePage} />;
    if (renderOrigin === 'client') {
      // Keep the captured content visible until the route is ready, then mount
      // once. A live-DOM snapshot is not valid React server-rendered markup.
      createRoot(root).render(app);
      return;
    }
    hydrateRoot(root, app, {
      onRecoverableError(error, info) {
        // Keep hydration failures visible, including the component that differs
        // from the static document (the minified error alone loses that context).
        const diagnostic = new Error(`Service hydration failed: ${error instanceof Error ? error.message : String(error)}\n${info.componentStack}`);
        // Production deliberately strips console calls. Use the same browser
        // error channel as React's default reporter so audits retain failures.
        if (typeof window.reportError === 'function') window.reportError(diagnostic);
        else setTimeout(() => { throw diagnostic; }, 0);
      },
    });
  }).catch(() => createRoot(root).render(<App />));
} else if (document.documentElement.dataset.ssg === location.pathname.replace(/\/$/, '') &&
  (location.pathname.replace(/\/$/, '') === '/fuel-importers' || location.pathname.startsWith('/fuel-prices/'))) {
  import('./pages/FuelImporters').then(({ default: FuelPage }) => createRoot(root).render(<App initialFuelComponent={FuelPage} />)).catch(() => createRoot(root).render(<App />));
} else if (document.documentElement.dataset.ssg === location.pathname.replace(/\/$/, '') &&
  /^\/(?:(?:en|ru)\/)?map(?:\/|$)/.test(location.pathname)) {
  import('./pages/Map').then(({ default: MapPage }) => createRoot(root).render(<App initialMapComponent={MapPage} />)).catch(() => createRoot(root).render(<App />));
} else {
  createRoot(root).render(<App />);
}

recordVisitSource();

if (window.__fixupPrerenderCapture) {
  window.__fixupRenderServiceSnapshot = async () => {
    const { renderServiceSnapshot } = await import('./prerender-service');
    return renderServiceSnapshot();
  };
}
