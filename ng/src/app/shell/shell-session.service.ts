import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_VERSION_PATH } from '../core/api-config';
import { SECURITY } from '../core/session.service';
import { ShellBridge } from './shell-bridge';
import { LoggedInUser, ShellSession, UserData } from './shell-models';

/** The stored session (`sessionData`, no prefix, as the baseline). */
export interface StoredSession {
  userId?: number;
  authenticationKey?: string;
  userPermissions?: string[];
}

const SESSION_KEY = 'sessionData';

/**
 * Port of app/scripts/services/SessionManager.js: builds the session from the sign-in response, stores `sessionData`,
 * sets/clears the API `Authorization` header, and restores the session after a reload (GET /users/:id).
 */
@Injectable({ providedIn: 'root' })
export class ShellSessionManager {
  private readonly http = inject(HttpClient);
  private readonly bridge = inject(ShellBridge);

  /** `{user}` for a normal sign-in; undefined when the password must be renewed (only the header is set). */
  get(data: UserData): ShellSession | undefined {
    const isOauth = SECURITY === 'oauth';
    const key = (isOauth ? data.accessToken : data.base64EncodedAuthenticationKey) as string;
    if (data.shouldRenewPassword) {
      this.bridge.setAuthorization(key, false);
      return undefined;
    }
    const stored: StoredSession = { userId: data.userId, authenticationKey: key, userPermissions: data.permissions };
    localStorage.setItem(SESSION_KEY, JSON.stringify(stored));
    this.bridge.setAuthorization(key, isOauth);
    return { user: new LoggedInUser(data) };
  }

  clear(): ShellSession {
    localStorage.removeItem(SESSION_KEY);
    this.bridge.cancelAuthorization();
    return {};
  }

  restore(handler: (session: ShellSession) => void): void {
    const stored = this.stored();
    if (stored !== null) {
      this.bridge.setAuthorization(stored.authenticationKey as string, SECURITY === 'oauth');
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

  private stored(): StoredSession | null {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw === null) {
      return null;
    }
    try {
      return JSON.parse(raw) as StoredSession;
    } catch {
      return null;
    }
  }
}
