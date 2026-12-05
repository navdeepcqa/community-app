import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, shareReplay } from 'rxjs';

/** One screen section of the UI display configuration (hidden / read-only / mandatory fields by name). */
export interface UiDisplaySection {
  isHiddenField?: Record<string, boolean>;
  isReadOnlyField?: Record<string, boolean>;
  isMandatory?: Record<string, boolean>;
}

/** scripts/config/UIconfig.json: white-label options and per-screen field rules. */
export interface UiConfig {
  enableUIDisplayConfiguration?: boolean;
  /** OAuth client secret used by the OAuth sign-in (SECURITY === 'oauth'); default '123' when absent. */
  oauthClientSecret?: string;
  uiDisplayConfigurations?: {
    whiteLabel?: { loginPage?: { hideCommunityDetails?: boolean; releaseDetails?: boolean; companyName?: string } };
    loanAccount?: UiDisplaySection;
    [section: string]: unknown;
  };
}

/**
 * UIConfigService.js: `scripts/config/UIconfig.json` is read once per page load (the shell asks for it at start-up)
 * and every screen gets the same copy.
 */
@Injectable({ providedIn: 'root' })
export class UiConfigService {
  private readonly http = inject(HttpClient);
  private config$: Observable<UiConfig | null> | null = null;

  /** The configuration (null when the file cannot be read). */
  load(): Observable<UiConfig | null> {
    this.config$ ??= this.http.get<UiConfig>('scripts/config/UIconfig.json').pipe(
      catchError(() => of(null)),
      shareReplay(1),
    );
    return this.config$;
  }

  /** `uiConfigService.appendConfigToScope(scope)`: `apply` runs with the configuration when it enables itself. */
  whenEnabled(apply: (config: UiConfig) => void): void {
    this.load().subscribe((data) => {
      if (data && data.enableUIDisplayConfiguration === true) {
        apply(data);
      }
    });
  }
}
