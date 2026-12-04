import { Injectable } from '@angular/core';

/** The sign-in response (or failure body) carried by the authentication events. */
export type AuthEventData = Record<string, unknown>;

/**
 * Application-wide events (formerly `$rootScope` broadcasts), with their arguments:
 * - sign-in: `UserAuthenticationStartEvent`, `UserAuthenticationSuccessEvent(data)`,
 *   `UserAuthenticationFailureEvent(body, status)`, `UserAuthenticationTwoFactorRequired(data)`,
 *   `TwoFactorAuthenticationFailureEvent(body, status)`;
 * - `OnUserPreLogout`: the user signs out (stored user data and two-factor token are dropped);
 * - `permissionsChanged`: the stored permissions changed (`[mifosHasPermission]` re-evaluates);
 * - `eventFired(notificationStatus)`: an API response arrived with its `X-Notification-Refresh` header (the bell);
 * - `languageChanged(code)`: the user chose another language.
 */
export interface AppEventMap {
  UserAuthenticationStartEvent: [];
  UserAuthenticationSuccessEvent: [data: AuthEventData];
  UserAuthenticationFailureEvent: [data: unknown, status: number];
  UserAuthenticationTwoFactorRequired: [data: AuthEventData];
  TwoFactorAuthenticationFailureEvent: [data: unknown, status: number];
  OnUserPreLogout: [];
  permissionsChanged: [];
  eventFired: [notificationStatus: string | null | undefined];
  languageChanged: [code: string];
}

export type AppEventName = keyof AppEventMap;
type Handler<K extends AppEventName> = (...args: AppEventMap[K]) => void;

/** A typed, synchronous event bus: `emit` calls every current listener in subscription order. */
@Injectable({ providedIn: 'root' })
export class AppEvents {
  private readonly listeners = new Map<AppEventName, Set<Handler<AppEventName>>>();

  /** Listens to `event`; returns the function that stops listening. */
  on<K extends AppEventName>(event: K, handler: Handler<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const h = handler as unknown as Handler<AppEventName>;
    set.add(h);
    return () => {
      set.delete(h);
    };
  }

  emit<K extends AppEventName>(event: K, ...args: AppEventMap[K]): void {
    for (const handler of [...(this.listeners.get(event) ?? [])]) {
      (handler as unknown as Handler<K>)(...args);
    }
  }
}
