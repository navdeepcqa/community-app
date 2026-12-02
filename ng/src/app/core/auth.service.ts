import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { LegacyBridgeService } from './legacy-bridge.service';
import { LocalStorageService } from './local-storage.service';
import { SECURITY } from './session.service';

export interface Credentials {
  username?: string;
  password?: string;
}

interface TwoFactorToken {
  token: string;
  validTo: number;
}

/**
 * BR-2: sign-in. Port of app/scripts/services/AuthenticationService.js.
 *
 * - `POST /authentication {username, password}` (basic auth) or the OAuth token flow when SECURITY is `oauth`;
 * - on success stores `userData` (mifosX. key) and broadcasts `UserAuthenticationSuccessEvent` on `$rootScope`, so the
 *   legacy shell (MainController/SessionManager) builds the session exactly as before (sessionData, Authorization);
 * - two-factor: a remembered, still-valid token (`twofactor` key) is reused; otherwise
 *   `UserAuthenticationTwoFactorRequired` is broadcast; OTP validation via `POST /twofactor/validate?token=`;
 * - failures broadcast `UserAuthenticationFailureEvent` / `TwoFactorAuthenticationFailureEvent` with data and status.
 *
 * Logout (OnUserPreLogout) is handled in app.config.ts: it removes userData and the two-factor token, as the legacy service did.
 */
@Injectable()
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);
  private userData: Record<string, unknown> | null = null;
  private rememberMeRequest = false;

  authenticate(credentials: Credentials): void {
    this.bridge.broadcast('UserAuthenticationStartEvent');
    if (SECURITY === 'oauth') {
      this.api
        .post<Record<string, unknown>>('../oauth/token', null, {
          username: credentials.username,
          password: credentials.password,
          client_id: 'community-app',
          grant_type: 'password',
          client_secret: '123',
        })
        .subscribe({
          next: (token) => {
            this.storage.set('tokendetails', token);
            this.api
              .get<Record<string, unknown>>('userdetails', { access_token: String(token['access_token']) })
              .subscribe({ next: (d) => this.onLoginSuccess(d), error: (e) => this.onLoginFailure(e) });
          },
          error: (e) => this.onLoginFailure(e),
        });
      return;
    }
    this.api
      .post<Record<string, unknown>>('authentication', { username: credentials.username, password: credentials.password })
      .subscribe({ next: (d) => this.onLoginSuccess(d), error: (e) => this.onLoginFailure(e) });
  }

  validateOTP(token: string, rememberMe: boolean): void {
    this.rememberMeRequest = rememberMe;
    this.api.post<TwoFactorToken>('twofactor/validate', null, { token }).subscribe({
      next: (data) => {
        if (this.rememberMeRequest && this.userData) {
          this.saveTwoFactorToken(String(this.userData['username']), data);
        }
        this.useTwoFactorToken(data.token);
        this.succeed(this.userData ?? {});
      },
      error: (e: HttpErrorResponse) => this.bridge.broadcast('TwoFactorAuthenticationFailureEvent', e.error, e.status),
    });
  }

  private onLoginSuccess(data: Record<string, unknown>): void {
    if (data['isTwoFactorAuthenticationRequired'] === true) {
      const username = String(data['username']);
      const stored = this.twoFactorToken(username);
      if (stored && Date.now() + 7200000 < stored.validTo) {
        this.useTwoFactorToken(stored.token);
        this.succeed(data);
      } else {
        this.userData = data;
        this.bridge.broadcast('UserAuthenticationTwoFactorRequired', data);
      }
      return;
    }
    this.succeed(data);
  }

  private succeed(data: Record<string, unknown>): void {
    this.bridge.broadcast('UserAuthenticationSuccessEvent', data);
    this.storage.set('userData', data);
  }

  private onLoginFailure(error: HttpErrorResponse): void {
    this.bridge.broadcast('UserAuthenticationFailureEvent', error.error, error.status);
  }

  private useTwoFactorToken(token: string): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.bridge.get<any>('HttpService')?.setTwoFactorAccessToken(token);
  }

  private twoFactorToken(username: string): TwoFactorToken | null {
    const store = this.storage.get<Record<string, TwoFactorToken>>('twofactor');
    return store && typeof store === 'object' ? (store[username] ?? null) : null;
  }

  private saveTwoFactorToken(username: string, token: TwoFactorToken): void {
    const store = this.storage.get<Record<string, TwoFactorToken>>('twofactor');
    const data = store && typeof store === 'object' ? store : {};
    data[username] = token;
    this.storage.set('twofactor', data);
  }
}
