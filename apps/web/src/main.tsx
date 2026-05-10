import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { router } from './router';
import { queryClient } from './lib/api';
import { ToastHost } from './components/Toast';
import { NamePromptModal } from './components/NamePromptModal';
import { TooltipProvider } from './components/Tooltip';
import { ShortcutsPanel } from './components/ShortcutsPanel';
import { SkipLink } from './components/SkipLink';
import { initAnalytics } from './lib/analytics';
import { initSentry } from './lib/sentry';
import './styles/globals.css';

initSentry();
initAnalytics();

// capture ?ref=:slug query param into session storage for later attribution on signup
try {
  const url = new URL(window.location.href);
  const ref = url.searchParams.get('ref');
  if (ref && ref.length > 0 && ref.length <= 60) {
    sessionStorage.setItem('codesense.ref', ref);
  }
} catch {
  // ignore
}

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element #root not found');

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SkipLink />
        <RouterProvider router={router} />
        <ToastHost />
        <NamePromptModal />
        <ShortcutsPanel />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
);

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
