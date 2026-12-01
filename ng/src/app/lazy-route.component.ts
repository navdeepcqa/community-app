import {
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
};

let featureInjector: Promise<EnvironmentInjector> | null = null;

/** The shared injector for all migrated screens, created once. */
export function loadFeatureInjector(parent: EnvironmentInjector): Promise<EnvironmentInjector> {
  featureInjector ??= Promise.all([import('./features/feature-providers'), import('./core/i18n')]).then(
    ([{ featureProviders }, { LanguageSyncService }]) => {
      const injector = createEnvironmentInjector(featureProviders(), parent, 'mifos-features');
      injector.get(LanguageSyncService).start();
      return injector;
    },
  );
  return featureInjector;
}

/** Test hook: forget the cached injector. */
export function resetFeatureInjector(): void {
  featureInjector = null;
}

@Component({
  selector: 'mifos-route',
  standalone: true,
  template: '',
})
export class LazyRouteComponent implements OnChanges, OnDestroy {
  /** Key in SCREENS. */
  readonly screen = input.required<string>();
  /** Route `:id`, passed to the screen as `officeId` when present. */
  readonly routeId = input<string | null>(null);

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
    Promise.all([loadFeatureInjector(this.parentInjector), load()]).then(([environmentInjector, type]) => {
      if (this.loadedFor !== screen) {
        return;
      }
      this.vcr.clear();
      this.ref = this.vcr.createComponent(type, { environmentInjector });
      this.applyInputs();
      this.ref.changeDetectorRef.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.ref?.destroy();
  }

  private applyInputs(): void {
    const id = this.routeId();
    if (this.ref && id !== null && id !== undefined) {
      this.ref.setInput('officeId', id);
    }
  }
}
