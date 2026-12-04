import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_VERSION_PATH } from './api-config';
import { LoggedInUser, ShellSession, UserData } from './session.models';

/** Mirrors `modules/configurations.js`. */
export const SECURITY: 'basicauth' | 'oauth' = 'basicauth';

/** The stored session (`sessionData` key, no prefix, as on the original app). */
export interface StoredSession {
  userId?: number;
  authenticationKey?: string;
  userPermissions?: string[];
}

const SESSION_KEY = 'sessionData';

/**
 * BR-2: the signed-in session and the credentials every API call carries.
 *
 * Port of SessionManager.js + HttpService's header handling: builds the session from the sign-in response, stores
 * `sessionData`, keeps the `Authorization` (and two-factor `Fineract-Platform-TFA-Token`) header values the API
 * interceptor sends, clears them on sign-out, and restores the session after a reload (GET /users/:id).
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private authorization: string | null = null;
  private twoFactorToken: string | null = null;

  /** `{user}` for a normal sign-in; undefined when the password must be renewed (only the header is set). */
  start(data: UserData): ShellSession | undefined {
    const isOauth = SECURITY === 'oauth';
    const key = (isOauth ? data.accessToken : data.base64EncodedAuthenticationKey) as string;
    if (data.shouldRenewPassword) {
      this.setAuthorization(key, false);
      return undefined;
    }
    const stored: StoredSession = { userId: data.userId, authenticationKey: key, userPermissions: data.permissions };
    localStorage.setItem(SESSION_KEY, JSON.stringify(stored));
    this.setAuthorization(key, isOauth);
    return { user: new LoggedInUser(data) };
  }

  /** Sign-out: the stored session and both headers are removed; the new session is `{}`. */
  clear(): ShellSession {
    localStorage.removeItem(SESSION_KEY);
    this.cancelAuthorization();
    return {};
  }

  /** After a reload: the stored session's header, then the user record; `{}` when nobody is signed in. */
  restore(handler: (session: ShellSession) => void): void {
    const stored = this.sessionData();
    if (stored !== null) {
      this.setAuthorization(stored.authenticationKey as string, SECURITY === 'oauth');
      this.http.get<UserData>(`${API_VERSION_PATH}/users/${stored.userId}`).subscribe({
        next: (userData) => {
          userData.userPermissions = stored.userPermissions;
          handler({ user: new LoggedInUser(userData) });
        },
        error: () => undefined,
      });
    } else {
      handler({});
    }
  }

  /** The stored `sessionData`, or null. */
  sessionData(): StoredSession | null {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw === null || raw === '') {
      return null;
    }
    try {
      return JSON.parse(raw) as StoredSession;
    } catch {
      return null;
    }
  }

  /** HttpService.setAuthorization: `Basic <key>` (or `bearer <token>` for OAuth). */
  setAuthorization(key: string, isOauth = false): void {
    this.authorization = (isOauth ? 'bearer ' : 'Basic ') + key;
  }

  /** HttpService.cancelAuthorization: both headers are dropped. */
  cancelAuthorization(): void {
    this.authorization = null;
    this.twoFactorToken = null;
  }

  /** HttpService.setTwoFactorAccessToken. */
  setTwoFactorAccessToken(token: string): void {
    this.twoFactorToken = token;
  }

  /** The `Authorization` header value, or null when signed out. */
  authorizationHeader(): string | null {
    return this.authorization;
  }

  /** The two-factor token header value, when present. */
  twoFactorHeader(): string | null {
    return this.twoFactorToken;
  }
}
