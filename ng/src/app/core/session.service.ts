import { Injectable, inject } from '@angular/core';
import { LegacyBridgeService } from './legacy-bridge.service';

/** Mirrors `modules/configurations.js`. */
export const SECURITY: 'basicauth' | 'oauth' = 'basicauth';

interface SessionData {
  userId?: number;
  authenticationKey?: string;
  userPermissions?: string[];
}

/**
 * BR-2: the credentials for API calls.
 *
 * During the hybrid the sign-in flow still runs in AngularJS (MainController/AuthenticationService), which sets
 * `Authorization` on the legacy `$http` defaults and stores `sessionData` (no prefix, as the baseline). This service reads the
 * same sources, so Angular requests carry exactly the header the legacy requests carry, including after a reload
 * (SessionManager.restore) and after logout (header removed).
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly bridge = inject(LegacyBridgeService);

  sessionData(): SessionData | null {
    const raw = localStorage.getItem('sessionData');
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as SessionData;
    } catch {
      return null;
    }
  }

  /** The `Authorization` header value, or null when signed out. */
  authorizationHeader(): string | null {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const http = this.bridge.get<any>('$http');
    if (http) {
      const value = http.defaults?.headers?.common?.Authorization;
      return value ? String(value) : null;
    }
    const data = this.sessionData();
    if (!data?.authenticationKey) {
      return null;
    }
    return (SECURITY === 'oauth' ? 'bearer ' : 'Basic ') + data.authenticationKey;
  }

  /** The two-factor token header the legacy HttpService sets, when present. */
  twoFactorHeader(): string | null {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const http = this.bridge.get<any>('$http');
    const value = http?.defaults?.headers?.common?.['Fineract-Platform-TFA-Token'];
    return value ? String(value) : null;
  }
}
