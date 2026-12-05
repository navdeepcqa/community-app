import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { switchMap } from 'rxjs';
import { ApiService } from './api.service';
import { AppEvents } from './app-events.service';
import { LocalStorageService } from './local-storage.service';
import { SECURITY, SessionService } from './session.service';
import { UiConfigService } from './ui-config.service';

/** Default OAuth client secret, as in the original app. Override with `oauthClientSecret` in scripts/config/UIconfig.json. */
export const DEFAULT_OAUTH_CLIENT_SECRET = '123';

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
 * - on success stores `userData` (mifosX. key) and emits `UserAuthenticationSuccessEvent` (AppEvents), so the shell
 *   builds the session exactly as before (sessionData, Authorization);
 * - two-factor: a remembered, still-valid token (`twofactor` key) is reused; otherwise
 *   `UserAuthenticationTwoFactorRequired` is emitted; OTP validation via `POST /twofactor/validate?token=`;
 * - failures emit `UserAuthenticationFailureEvent` / `TwoFactorAuthenticationFailureEvent` with data and status.
 *
 * Logout (OnUserPreLogout) is handled in app.config.ts: it removes userData and the two-factor token, as the legacy service did.
 */
@Injectable()
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly events = inject(AppEvents);
  private readonly session = inject(SessionService);
  private readonly storage = inject(LocalStorageService);
  private readonly uiConfig = inject(UiConfigService);
  private userData: Record<string, unknown> | null = null;
  private rememberMeRequest = false;

  authenticate(credentials: Credentials): void {
    this.events.emit('UserAuthenticationStartEvent');
    if (SECURITY === 'oauth') {
      this.uiConfig
        .load()
        .pipe(
          switchMap((config) =>
            this.api.post<Record<string, unknown>>('../oauth/token', null, {
              username: credentials.username,
              password: credentials.password,
              client_id: 'community-app',
              grant_type: 'password',
              client_secret: config?.oauthClientSecret || DEFAULT_OAUTH_CLIENT_SECRET,
            }),
          ),
        )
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
      error: (e: HttpErrorResponse) => this.events.emit('TwoFactorAuthenticationFailureEvent', e.error, e.status),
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
        this.events.emit('UserAuthenticationTwoFactorRequired', data);
      }
      return;
    }
    this.succeed(data);
  }

  private succeed(data: Record<string, unknown>): void {
    this.events.emit('UserAuthenticationSuccessEvent', data);
    this.storage.set('userData', data);
  }

  private onLoginFailure(error: HttpErrorResponse): void {
    this.events.emit('UserAuthenticationFailureEvent', error.error, error.status);
  }

  private useTwoFactorToken(token: string): void {
    this.session.setTwoFactorAccessToken(token);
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
