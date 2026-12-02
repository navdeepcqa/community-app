import { Component, NO_ERRORS_SCHEMA, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LegacyScreen } from '../features/products/legacy-screen';
import { PRODUCT_IMPORTS } from '../features/products/product-imports';
import { DropdownDirective, DropdownToggleDirective } from '../features/savings/legacy-dropdown';
import { LoginFormComponent, LoginResetPasswordComponent } from '../login/login.components';
import { MainController, MainControllerDeps } from './shell.ctrl';
import { NotificationsController, NotificationsControllerDeps } from './notifications.ctrl';

/**
 * S10: the application shell — port of index.html (login wrapper, top navigation `views/_topnavbar.html`, left
 * navigation, footer) with `MainController` and the notifications bell's `NotificationsController` running on it.
 * Every screen renders in the `<router-outlet>` (was `ng-view`) and inherits the shell scope (searchCriteria, df, …).
 */
@Component({
  selector: 'mifos-shell',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: [...PRODUCT_IMPORTS, RouterOutlet, DropdownDirective, DropdownToggleDirective, LoginFormComponent, LoginResetPasswordComponent],
  templateUrl: './shell.html',
})
export class ShellComponent extends LegacyScreen implements OnDestroy {
  protected readonly controllerDeps = [...MainControllerDeps, ...NotificationsControllerDeps];
  protected readonly controllerFn = (...deps: unknown[]): void => {
    this.bridge.shellScope = this;
    const main = deps.slice(0, MainControllerDeps.length);
    const notif = deps.slice(MainControllerDeps.length);
    (MainController as (...a: unknown[]) => void)(...main);
    (NotificationsController as (...a: unknown[]) => void)(...notif);
  };

  /** index.html read `blockUI` from `$rootScope` (set by the API interceptor while requests run). */
  get blockUI(): boolean {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return !!this.bridge.get<any>('$rootScope')?.blockUI;
  }

  override ngOnDestroy(): void {
    if (this.bridge.shellScope === this) {
      this.bridge.shellScope = null;
    }
    super.ngOnDestroy();
  }
}
