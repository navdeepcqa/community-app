import { recoverFromStaleChunk } from './core/stale-chunk';
import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  EnvironmentInjector,
  OnChanges,
  OnDestroy,
  Type,
  ViewContainerRef,
  createEnvironmentInjector,
  inject,
  input,
} from '@angular/core';

/**
 * Loads a migrated screen on demand.
 *
 * Every migrated route renders `<mifos-route [screen]="…">`. The first time any migrated screen opens, the feature
 * providers (HttpClient with the API interceptor, ngx-translate, screen services) are loaded and an environment
 * injector is created for them; each screen's code is fetched the first time its route opens. This keeps the start-up
 * bundle small so the login form appears as early as on the baseline (S0a lesson: a bigger start-up bundle delayed the
 * first screen and failed existing login tests).
 */
export const SCREENS: Record<string, () => Promise<Type<unknown>>> = {
  'office-list': () => import('./features/offices/office-list.component').then((m) => m.OfficeListComponent),
  'office-edit': () => import('./features/offices/office-edit.component').then((m) => m.OfficeEditComponent),
  'office-view': () => import('./features/offices/office-view.component').then((m) => m.OfficeViewComponent),
  home: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  'rich-dashboard': () => import('./features/dashboard/rich-dashboard.component').then((m) => m.RichDashboardComponent),
  tasks: () => import('./features/tasks/tasks.component').then((m) => m.TasksComponent),
  'nav-offices': () => import('./features/navigation/nav-offices.component').then((m) => m.NavOfficesComponent),
  profile: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent),
  help: () => import('./features/help/help.component').then((m) => m.HelpComponent),
  notifications: () => import('./features/notifications/notifications.component').then((m) => m.NotificationsComponent),
  login: () => import('./features/login/login-route.component').then((m) => m.LoginRouteComponent),
};

let featureInjector: Promise<EnvironmentInjector> | null = null;

/** The shared injector for all migrated screens, created once. */
/** S10: the feature providers live in the root injector (standalone bootstrap), so screens use it directly. */
let rootHasFeatures = false;
export function useRootFeatureInjector(): void {
  rootHasFeatures = true;
}

export function loadFeatureInjector(parent: EnvironmentInjector): Promise<EnvironmentInjector> {
  if (rootHasFeatures) {
    return Promise.resolve(parent);
  }
  featureInjector ??= Promise.all([import('./features/feature-providers'), import('./core/i18n')]).then(
    ([{ featureProviders }, { LanguageSyncService }]) => {
      const injector = createEnvironmentInjector(featureProviders(), parent, 'mifos-features');
      injector.get(LanguageSyncService).start();
      return injector;
    },
    (error: unknown) => {
      // Do not cache a failed load: a later attempt (after recovery) must be able to retry.
      featureInjector = null;
      throw error;
    },
  );
  return featureInjector;
}

/**
 * Fetches the screens' code once the page is idle after start-up, so the first visit to a
 * migrated route does not wait for downloads, while start-up downloads stay exactly as on the baseline.
 */
export function prefetchScreens(parent: EnvironmentInjector, win: Window = window, signedIn: Promise<unknown> = Promise.resolve()): void {
  // After start-up (idle): fetch the screens' code and create the shared feature injector, so the first visit to
  // a migrated route renders as fast as the baseline (case 126: #officeId on #/createuser over the tunnel took
  // p50 1.4 s vs 0.6 s on the baseline when the injector was created on that first visit).
  const run = () => {
    loadFeatureInjector(parent).catch(() => undefined);
    Object.values(SCREENS).forEach((load) => load().catch(() => undefined));
  };
  const idle = () =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (win as any).requestIdleCallback ? (win as any).requestIdleCallback(run, { timeout: 3000 }) : win.setTimeout(run, 500);
  // S10: the sign-in services and the home screen come first (login → home within baseline + 10%). The bulk prefetch
  // of every screen waits until a user is signed in (and those are in): before that it only competes with sign-in.
  const priority = () =>
    Promise.all([
      import('./core/auth.service'),
      import('./core/api.service'),
      loadFeatureInjector(parent),
      SCREENS['home']?.(),
    ]).catch(() => undefined);
  const start = () => {
    priority()
      .then(() => signedIn)
      .then(() => win.setTimeout(idle, 1000));
  };
  if (win.document.readyState === 'complete') {
    start();
  } else {
    win.addEventListener('load', start, { once: true });
  }
}

/** Test hook: forget the cached injector. */
export function resetFeatureInjector(): void {
  featureInjector = null;
}

@Component({
  selector: 'mifos-route',
  // Angular 22 defaults to OnPush; Eager lets the migrated screen inside (also Eager) refresh on every digest-driven
  // check, like the legacy views (same fix as S5).
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  template: '',
})
export class LazyRouteComponent implements OnChanges, OnDestroy {
  /** Key in SCREENS. */
  readonly screen = input.required<string>();
  /** Route `:id`, passed to the screen as `officeId` when present. */
  readonly routeId = input<string | null>(null);
  /** All route parameters (`$routeParams`), for screens that take more than an office id (slice S2 onwards). */
  readonly params = input<Record<string, unknown> | null>(null);
  /** Screen input name → route parameter name, e.g. `{tellerId: 'tellerId', cashierId: 'id'}`; `'*'` = all parameters. */
  readonly inputs = input<Record<string, string> | null>(null);
  /** Fixed screen inputs, e.g. `{path: '/bulkimportclients'}` for a screen that serves several routes. */
  readonly statics = input<Record<string, unknown> | null>(null);

  private readonly vcr = inject(ViewContainerRef);
  private readonly parentInjector = inject(EnvironmentInjector);
  private ref: ComponentRef<unknown> | null = null;
  private loadedFor: string | null = null;

  ngOnChanges(): void {
    const screen = this.screen();
    if (this.loadedFor === screen) {
      this.applyInputs();
      return;
    }
    this.loadedFor = screen;
    const load = SCREENS[screen];
    if (!load) {
      console.error('[mifos-ng] unknown screen', screen);
      return;
    }
    Promise.all([loadFeatureInjector(this.parentInjector), load()])
      .then(([environmentInjector, type]) => {
        if (this.loadedFor !== screen) {
          return;
        }
        this.vcr.clear();
        this.ref = this.vcr.createComponent(type, { environmentInjector });
        this.applyInputs();
        this.ref.changeDetectorRef.detectChanges();
      })
      .catch((error: unknown) => {
        this.loadedFor = null;
        try {
          recoverFromStaleChunk(error);
        } catch (unrecovered) {
          console.error('[mifos-ng] could not load screen', screen, unrecovered);
        }
      });
  }

  ngOnDestroy(): void {
    this.ref?.destroy();
  }

  private applyInputs(): void {
    if (!this.ref) {
      return;
    }
    const id = this.routeId();
    if (id !== null && id !== undefined) {
      this.ref.setInput('officeId', id);
    }
    for (const [name, value] of Object.entries(this.statics() ?? {})) {
      this.ref.setInput(name, value);
    }
    const params = this.params() ?? {};
    for (const [name, param] of Object.entries(this.inputs() ?? {})) {
      this.ref.setInput(name, param === '*' ? params : (params[param] ?? null));
    }
  }
}
