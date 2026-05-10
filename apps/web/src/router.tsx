import { createRootRoute, createRoute, createRouter, Outlet } from '@tanstack/react-router';
import { Home } from './pages/Home';
import { Play } from './pages/Play';
import { Result } from './pages/Result';
import { Battle } from './pages/Battle';
import { BattleResult } from './pages/BattleResult';
import { History } from './pages/History';
import { Landing } from './pages/Landing';
import { DocsScoring } from './pages/DocsScoring';
import { SignIn } from './pages/SignIn';
import { AuthVerify } from './pages/AuthVerify';
import { Daily } from './pages/Daily';
import { Profile } from './pages/Profile';
import { Leaderboard } from './pages/Leaderboard';
import { Pricing } from './pages/Pricing';
import { SettingsBilling } from './pages/SettingsBilling';
import { Sidebar } from './components/Sidebar';
import { MarketingNav } from './components/marketing/MarketingNav';
import { Footer } from './components/marketing/Footer';

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const marketingLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_marketing',
  component: () => (
    <div className="min-h-screen flex flex-col">
      <MarketingNav />
      <main id="main" className="flex-1 px-6 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  ),
});

const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_app',
  component: () => (
    <div className="min-h-screen flex">
      <Sidebar />
      <main id="main" className="flex-1 overflow-y-auto">
        <div className="px-8 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  ),
});

const landingRoute = createRoute({
  getParentRoute: () => marketingLayoutRoute,
  path: '/',
  component: Landing,
});

const docsScoringRoute = createRoute({
  getParentRoute: () => marketingLayoutRoute,
  path: '/docs/scoring',
  component: DocsScoring,
});

const dashboardRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/dashboard',
  component: Home,
});

const playRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/play/$source/$problemId',
  component: Play,
});

const resultRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/result/$submissionId',
  component: Result,
});

const battleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/battle/$battleId',
  component: Battle,
});

const battleResultRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/battle/$battleId/result',
  component: BattleResult,
});

const historyRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/history',
  component: History,
});

const dailyRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/daily',
  component: Daily,
});

const profileRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/u/$slug',
  component: Profile,
});

const leaderboardRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/leaderboard',
  component: Leaderboard,
});

const billingRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/settings/billing',
  component: SettingsBilling,
});

const pricingRoute = createRoute({
  getParentRoute: () => marketingLayoutRoute,
  path: '/pricing',
  component: Pricing,
});

const signInRoute = createRoute({
  getParentRoute: () => marketingLayoutRoute,
  path: '/sign-in',
  component: SignIn,
});

const authVerifyRoute = createRoute({
  getParentRoute: () => marketingLayoutRoute,
  path: '/auth/verify',
  component: AuthVerify,
});

const routeTree = rootRoute.addChildren([
  marketingLayoutRoute.addChildren([
    landingRoute,
    docsScoringRoute,
    signInRoute,
    authVerifyRoute,
    pricingRoute,
  ]),
  appLayoutRoute.addChildren([
    dashboardRoute,
    playRoute,
    resultRoute,
    battleRoute,
    battleResultRoute,
    historyRoute,
    dailyRoute,
    profileRoute,
    leaderboardRoute,
    billingRoute,
  ]),
]);

// Vite injects BASE_URL based on `base` in vite.config.ts. Strip trailing slash
// so TanStack Router treats `/codesense` (Pages) and `/` (single-host) the same.
const basepath = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

export const router = createRouter({ routeTree, defaultPreload: 'intent', basepath });
