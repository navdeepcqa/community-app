import { ChangeDetectionStrategy, Component, EnvironmentInjector, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '../../core/auth.service';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';

/**
 * Route `#/login` (S1-R002). Port of views/login.html + LoginFormController (its own sign-in state): a minimal form
 * (`#login-form`, `#uid`, `#pwd`, `#loginButton`) that signs in through AuthService and shows the translated error.
 * The main sign-in form on the start page is `<mifos-login-form>` (login/login.components.ts).
 */
@Component({
  selector: 'mifos-login-route',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TranslatePipe],
  template: `
    <div id="login-form">
      <div>
        <input type="text" name="username" placeholder="username" id="uid" [value]="username()" (input)="username.set($any($event.target).value)" />
        <input type="password" name="password" placeholder="password" id="pwd" [value]="password()" (input)="password.set($any($event.target).value)" />
      </div>
      <div>
        <button id="loginButton" (click)="login()">{{ 'label.button.login' | translate }}</button>
      </div>
      <div [class.ng-hide]="!authenticationFailed()">
        <p>{{ authenticationErrorMessage() | translate }}</p>
      </div>
    </div>
  `,
})
export class LoginRouteComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly bridge = inject(LegacyBridgeService);
  readonly env = inject(EnvironmentInjector);
  readonly username = signal('');
  readonly password = signal('');
  readonly authenticationFailed = signal(false);
  readonly authenticationErrorMessage = signal('');
  private offs: (() => void)[] = [];

  ngOnInit(): void {
    this.offs.push(
      this.bridge.on('UserAuthenticationFailureEvent', (_e: unknown, _d: unknown, status: number) => {
        this.password.set('');
        this.authenticationFailed.set(true);
        this.authenticationErrorMessage.set(status != 401 ? 'error.connection.failed' : 'error.login.failed');
      }),
      this.bridge.on('UserAuthenticationSuccessEvent', () => {
        this.authenticationFailed.set(false);
        setTimeout(() => this.password.set(''), 2000);
      }),
    );
  }

  ngOnDestroy(): void {
    this.offs.forEach((off) => off());
  }

  login(): void {
    this.authenticationFailed.set(false);
    this.auth.authenticate({ username: this.username() || undefined, password: this.password() || undefined });
  }
}
