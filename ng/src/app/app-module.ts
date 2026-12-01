import { DoBootstrap, EnvironmentInjector, Injector, NgModule, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { setAngularJSGlobal, UpgradeModule } from '@angular/upgrade/static';
import { LegacyBridgeService } from './core/legacy-bridge.service';
import { HybridWindow, LEGACY_ANGULARJS_MODULE, legacyAngularJs, loadLegacyApp } from './legacy-loader';
import { prefetchScreens } from './lazy-route.component';
import { registerS1 } from './s1-registration';
import { registerS2 } from './s2-registration';
import { registerS5 } from './s5-registration';

/**
 * Hybrid root module (spec MIFOS-NG-MIGRATION §5).
 * Angular 22 starts first, loads the AngularJS 1.8 app, registers the migrated Angular screens and shared services into
 * it (slice S1: Offices), then boots it through UpgradeModule. HttpClient, ngx-translate and the screens themselves are
 * loaded when the first migrated screen opens (lazy-route.component.ts, features/feature-providers.ts). Screens not yet migrated are still rendered by AngularJS.
 */
@NgModule({
  imports: [BrowserModule, UpgradeModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
  ],
})
export class AppModule implements DoBootstrap {
  constructor(
    private readonly upgrade: UpgradeModule,
    private readonly injector: Injector,
  ) {}

  ngDoBootstrap(): void {
    loadLegacyApp(document, window as HybridWindow)
      .then(() => {
        // @angular/upgrade captures the AngularJS global when it is imported; AngularJS is loaded later by
        // RequireJS, so hand it over explicitly (official API) before bootstrapping.
        const angularjs = legacyAngularJs(window as HybridWindow);
        setAngularJSGlobal(angularjs);
        registerS1(angularjs, LEGACY_ANGULARJS_MODULE, (injector) => this.injector.get(LegacyBridgeService).attach(injector));
        registerS2(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS5(angularjs, LEGACY_ANGULARJS_MODULE);
        // Same root and options as the legacy `angular.bootstrap(document, ['MifosX_Application'])`
        // (document element so bindings in <head>, such as the page title, keep working).
        this.upgrade.bootstrap(document.documentElement, [LEGACY_ANGULARJS_MODULE], { strictDi: false });
        prefetchScreens(this.injector.get(EnvironmentInjector));
      })
      .catch((error: unknown) => console.error('[mifos-ng] hybrid bootstrap failed', error));
  }
}
