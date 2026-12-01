import { ChangeDetectorRef, OnDestroy, Pipe, PipeTransform, inject } from '@angular/core';
import { LegacyBridgeService } from '../core/legacy-bridge.service';

/** angular-translate events after which a key can translate differently (table loaded, language changed, refresh). */
export const LEGACY_TRANSLATE_EVENTS = ['$translateLoadingSuccess', '$translateChangeSuccess', '$translateRefreshEnd'];

/** How long to keep re-checking a key that is still untranslated while the table loads (ms). */
const RETRY_INTERVAL_MS = 100;
const RETRY_LIMIT = 100;

/**
 * `legacyTranslate`: translation through the legacy angular-translate filter, for the few Angular components that
 * render at start-up (sign-in). ngx-translate and its loader are part of the lazily loaded feature bundle, so using
 * them here would delay the login form; the legacy filter is already loaded and gives exactly the baseline text.
 *
 * Impure, and it also marks its view for check when angular-translate reports a loaded table or a language change:
 * components default to OnPush, so without this the first render (before `locale-xx.json` arrives) would keep showing
 * the raw key (`label.button.signin`) — the S1 regression seen in ContextQA run 917 (case 570).
 */
@Pipe({ name: 'legacyTranslate', standalone: true, pure: false })
export class LegacyTranslatePipe implements PipeTransform, OnDestroy {
  private readonly bridge = inject(LegacyBridgeService);
  // Optional: absent when the pipe is used outside a view (unit tests, programmatic use).
  private readonly cdr = inject(ChangeDetectorRef, { optional: true });
  private unsubscribe: Array<() => void> = [];
  private listening = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;

  transform(key: string | null | undefined, params?: unknown): string {
    if (!key) {
      return '';
    }
    this.listen();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter = this.bridge.get<any>('$filter');
    const text: string = filter ? filter('translate')(key, params) : key;
    if (text === key) {
      this.scheduleRecheck();
    }
    return text;
  }

  ngOnDestroy(): void {
    this.unsubscribe.forEach((off) => off());
    this.unsubscribe = [];
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private listen(): void {
    if (this.listening || !this.bridge.attached) {
      return;
    }
    this.listening = true;
    this.unsubscribe = LEGACY_TRANSLATE_EVENTS.map((event) => this.bridge.on(event, () => this.cdr?.markForCheck()));
  }

  /** Covers the window before the bridge is attached or before the first translate event reaches us. */
  private scheduleRecheck(): void {
    if (!this.cdr || this.retryTimer || this.retries >= RETRY_LIMIT) {
      return;
    }
    this.retries++;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.cdr?.markForCheck();
      this.cdr?.detectChanges();
    }, RETRY_INTERVAL_MS);
  }
}
