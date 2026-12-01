import { DoBootstrap, NgModule, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { setAngularJSGlobal, UpgradeModule } from '@angular/upgrade/static';
import { HybridWindow, LEGACY_ANGULARJS_MODULE, legacyAngularJs, loadLegacyApp } from './legacy-loader';

/**
 * Hybrid root module (spec MIFOS-NG-MIGRATION §5, phase P1).
 * Angular 22 starts first, then boots the existing AngularJS 1.8 app through UpgradeModule.
 * No Angular component is bootstrapped yet: every screen is still rendered by AngularJS (slice S0a).
 */
@NgModule({
  imports: [BrowserModule, UpgradeModule],
  providers: [provideBrowserGlobalErrorListeners(), provideZoneChangeDetection({ eventCoalescing: true })],
})
export class AppModule implements DoBootstrap {
  constructor(private readonly upgrade: UpgradeModule) {}

  ngDoBootstrap(): void {
    loadLegacyApp(window as HybridWindow)
      .then(() => {
        // @angular/upgrade looks for the AngularJS global when it is imported, inside the main bundle; hand over the
        // instance loaded by scripts.js explicitly (official API) before bootstrapping.
        setAngularJSGlobal(legacyAngularJs(window as HybridWindow));
        // Same root and options as the legacy `angular.bootstrap(document, ['MifosX_Application'])`
        // (document element so bindings in <head>, such as the page title, keep working).
        this.upgrade.bootstrap(document.documentElement, [LEGACY_ANGULARJS_MODULE], { strictDi: false });
      })
      .catch((error: unknown) => console.error('[mifos-ng] hybrid bootstrap failed', error));
  }
}
