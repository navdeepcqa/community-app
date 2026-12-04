import { Injectable, signal } from '@angular/core';

/**
 * The loading overlay state (`blockUI`): true from the start of an API request until that request finishes, as the
 * original request pipeline set it (every finishing request clears it, even while others still run).
 */
@Injectable({ providedIn: 'root' })
export class BlockUiService {
  private readonly state = signal(false);
  /** Requests in flight. */
  private pending = 0;

  /** True while an API request runs. */
  readonly active = this.state.asReadonly();

  /** A request starts. */
  start(): void {
    this.pending++;
    this.state.set(true);
  }

  /** A request finished; returns true when it was the last one in flight. */
  stop(): boolean {
    this.pending = Math.max(0, this.pending - 1);
    this.state.set(false);
    return this.pending === 0;
  }
}
