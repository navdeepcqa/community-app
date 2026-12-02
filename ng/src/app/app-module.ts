import { DoBootstrap, EnvironmentInjector, Injector, NgModule, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { setAngularJSGlobal, UpgradeModule } from '@angular/upgrade/static';
import { LegacyBridgeService } from './core/legacy-bridge.service';
import { prefetchScreens } from './lazy-route.component';
import { HybridWindow, LEGACY_ANGULARJS_MODULE, legacyAngularJs, loadLegacyApp } from './legacy-loader';
import { registerS1 } from './s1-registration';
import { registerS2 } from './s2-registration';
import { registerS3 } from './s3-registration';
import { registerS4 } from './s4-registration';
import { registerS5 } from './s5-registration';
import { registerS6 } from './s6-registration';
import { registerS7 } from './s7-registration';
import { registerS8 } from './s8-registration';
import { registerS9 } from './s9-registration';

/**
 * Hybrid root module (spec MIFOS-NG-MIGRATION §5, phase P1).
 * Angular 22 starts first, then boots the existing AngularJS 1.8 app through UpgradeModule.
 * Slice S1: the sign-in forms and the S1 screens are Angular components registered into the AngularJS app
 * (s1-registration.ts); HttpClient, ngx-translate and the screens load lazily on the first migrated route
 * (lazy-route.component.ts). Screens not yet migrated are still rendered by AngularJS.
 */
@NgModule({
  imports: [BrowserModule, UpgradeModule],
  providers: [provideBrowserGlobalErrorListeners(), provideZoneChangeDetection({ eventCoalescing: true })],
})
export class AppModule implements DoBootstrap {
  constructor(
    private readonly upgrade: UpgradeModule,
    private readonly injector: Injector,
  ) {}

  ngDoBootstrap(): void {
    loadLegacyApp(window as HybridWindow)
      .then(() => {
        // @angular/upgrade looks for the AngularJS global when it is imported, inside the main bundle; hand over the
        // instance loaded by scripts.js explicitly (official API) before bootstrapping.
        const angularjs = legacyAngularJs(window as HybridWindow);
        setAngularJSGlobal(angularjs);
        registerS1(angularjs, LEGACY_ANGULARJS_MODULE, (injector) => this.injector.get(LegacyBridgeService).attach(injector));
        registerS2(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS3(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS4(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS5(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS6(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS7(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS8(angularjs, LEGACY_ANGULARJS_MODULE);
        registerS9(angularjs, LEGACY_ANGULARJS_MODULE);
        // Same root and options as the legacy `angular.bootstrap(document, ['MifosX_Application'])`
        // (document element so bindings in <head>, such as the page title, keep working).
        this.upgrade.bootstrap(document.documentElement, [LEGACY_ANGULARJS_MODULE], { strictDi: false });
        prefetchScreens(this.injector.get(EnvironmentInjector));
      })
      .catch((error: unknown) => console.error('[mifos-ng] hybrid bootstrap failed', error));
  }
}
