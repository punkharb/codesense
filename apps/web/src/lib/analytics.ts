type EventName =
  | 'landed'
  | 'cta_hero_primary'
  | 'cta_dashboard'
  | 'viewed_problem'
  | 'started_problem'
  | 'submitted_first'
  | 'submitted'
  | 'score_seen'
  | 'battle_created'
  | 'battle_joined'
  | 'tour_seen'
  | 'tour_dismissed';

interface Plausible {
  (event: string, options?: { props?: Record<string, unknown> }): void;
}

declare global {
  interface Window {
    plausible?: Plausible;
    posthog?: {
      capture: (event: string, props?: Record<string, unknown>) => void;
      identify: (id: string, props?: Record<string, unknown>) => void;
    };
  }
}

let initialized = false;

export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const plausibleDomain = import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined;
  if (plausibleDomain) {
    const script = document.createElement('script');
    script.defer = true;
    script.dataset.domain = plausibleDomain;
    script.src =
      (import.meta.env.VITE_PLAUSIBLE_SRC as string | undefined) ??
      'https://plausible.io/js/script.js';
    document.head.appendChild(script);
  }

  // PostHog is optional. To enable: `pnpm --filter web add posthog-js`,
  // then dynamically import here and call posthog.init(key) on VITE_POSTHOG_KEY.
}

export function trackEvent(event: EventName, props?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    window.plausible?.(event, props ? { props } : undefined);
    window.posthog?.capture(event, props);
  } catch {
    // analytics must never throw
  }
}

export function identifyUser(id: string, props?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    window.posthog?.identify(id, props);
  } catch {
    // ignore
  }
}
