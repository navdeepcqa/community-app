import { Injectable, NgZone, OnDestroy, inject } from '@angular/core';

/** modules/configurations.js: idle after 30 minutes, then a 10 second warning before the timeout. */
export const IDLE_SECONDS = 30 * 60;
export const WARN_SECONDS = 10;
const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'DOMMouseScroll', 'mousewheel', 'mousedown', 'touchstart'];

/**
 * ng-idle 0.3.5 `$idle` as the shell used it: `watch()` starts the idle timer (reset by any user activity), and after
 * IDLE_SECONDS + WARN_SECONDS without activity `onTimeout` runs (the shell logs out). Timers run outside Angular.
 */
@Injectable({ providedIn: 'root' })
export class ShellIdle implements OnDestroy {
  private readonly zone = inject(NgZone);
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private warnTimer: ReturnType<typeof setInterval> | null = null;
  private watching = false;
  private readonly onActivity = () => {
    if (this.watching) {
      this.reset();
    }
  };
  onTimeout: () => void = () => undefined;

  constructor() {
    this.zone.runOutsideAngular(() => {
      for (const evt of ACTIVITY_EVENTS) {
        document.addEventListener(evt, this.onActivity, { passive: true });
      }
    });
  }

  watch(): void {
    this.watching = true;
    this.reset();
  }

  unwatch(): void {
    this.watching = false;
    this.clear();
  }

  running(): boolean {
    return this.watching;
  }

  private clear(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.warnTimer) clearInterval(this.warnTimer);
    this.idleTimer = this.warnTimer = null;
  }

  private reset(): void {
    this.clear();
    this.zone.runOutsideAngular(() => {
      this.idleTimer = setTimeout(() => this.startWarning(), IDLE_SECONDS * 1000);
    });
  }

  private startWarning(): void {
    let countdown = WARN_SECONDS;
    this.warnTimer = setInterval(() => {
      countdown--;
      if (countdown <= 0) {
        this.clear();
        this.zone.run(() => this.onTimeout());
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    this.unwatch();
    for (const evt of ACTIVITY_EVENTS) {
      document.removeEventListener(evt, this.onActivity);
    }
  }
}
