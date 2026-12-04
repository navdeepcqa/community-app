import { LowerCasePipe, UpperCasePipe } from '@angular/common';
import { recoverFromStaleChunk } from '../core/stale-chunk';
import { Component, ElementRef, EnvironmentInjector, Injectable, OnInit, inject, signal } from '@angular/core';
import { AppEvents } from '../core/app-events.service';
import { SessionService } from '../core/session.service';
import { ShellState } from '../shell/shell-state.service';
import { loadFeatureInjector } from '../lazy-route.component';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Sign-in (S1-R002 and the login part of index.html), migrated from LoginFormController.js.
 *
 * These components render at start-up (they are part of index.html, not a route), so they are kept in the start-up
 * bundle and use the legacy translate filter; the HTTP part (AuthService, HttpClient) is loaded on the first submit,
 * so the login form appears exactly as early as on the baseline.
 */

/** The username as the legacy AngularJS form sent it: trimmed (ngTrim), and absent when blank. */
export function trimmedUsername(value: string | null | undefined): string | undefined {
  const trimmed = (value ?? '').trim();
  return trimmed || undefined;
}

@Injectable({ providedIn: 'root' })
export class LoginState {
  readonly username = signal('');
  readonly password = signal('');
  readonly load = signal(false);
  readonly authenticationFailed = signal(false);
  readonly authenticationErrorMessage = signal('');
  readonly twoFactorRequired = signal(false);
  readonly otpRequested = signal(false);
  readonly deliveryMethods = signal<{ name: string; target?: string }[]>([]);
  readonly selectedDeliveryMethodName = signal<string | null>(null);
  readonly rememberMe = signal(false);
  readonly otpToken = signal('');
  readonly otpTokenError = signal(false);
  readonly otpErrorMessage = signal('');
  readonly otpRequestData = signal<{ deliveryMethod?: unknown; expireDate?: Date }>({});

  private readonly events = inject(AppEvents);
  private readonly env = inject(EnvironmentInjector);
  private listening = false;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async services(): Promise<{ auth: any; api: any }> {
    try {
      const injector = await loadFeatureInjector(this.env);
      const [{ AuthService }, { ApiService }] = await Promise.all([import('../core/auth.service'), import('../core/api.service')]);
      return { auth: injector.get(AuthService), api: injector.get(ApiService) };
    } catch (error) {
      // A page opened on the previous release asks for chunks that are gone after a deploy (ContextQA run 953:
      // Sign In stuck on "loading…"). Reload once onto the new build; otherwise surface the error.
      this.load.set(false);
      recoverFromStaleChunk(error);
      throw error;
    }
  }

  listen(): void {
    if (this.listening) {
      return;
    }
    this.listening = true;
    this.events.on('UserAuthenticationFailureEvent', (_data: unknown, status: number) => {
      this.password.set('');
      this.authenticationFailed.set(true);
      this.authenticationErrorMessage.set(status != 401 ? 'error.connection.failed' : 'error.login.failed');
      this.load.set(false);
    });
    this.events.on('UserAuthenticationSuccessEvent', () => {
      this.load.set(false);
      this.authenticationFailed.set(false);
      this.twoFactorRequired.set(false);
      this.otpRequested.set(false);
      setTimeout(() => this.password.set(''), 2000);
      this.otpToken.set('');
      this.otpTokenError.set(false);
      this.rememberMe.set(false);
    });
    this.events.on('UserAuthenticationTwoFactorRequired', () => {
      this.load.set(false);
      this.twoFactorRequired.set(true);
      this.services().then(({ api }) =>
        api.get('twofactor').subscribe({ next: (d: { name: string }[]) => this.deliveryMethods.set(d), error: () => undefined }),
      );
    });
    this.events.on('TwoFactorAuthenticationFailureEvent', (_data: unknown, status: number) => {
      this.load.set(false);
      this.otpToken.set('');
      this.otpErrorMessage.set(status == 403 ? 'error.otp.validate.invalid' : 'error.otp.validate.other');
      this.otpTokenError.set(true);
    });
  }

  login(): void {
    this.authenticationFailed.set(false);
    this.load.set(true);
    // Baseline parity: AngularJS ng-model trims text inputs (ngTrim), so the legacy form sent the username trimmed;
    // passwords were never trimmed (ngTrim is ignored for input[type=password]). ContextQA case 245.
    const credentials = { username: trimmedUsername(this.username()), password: this.password() || undefined };
    this.services().then(({ auth }) => auth.authenticate(credentials));
  }

  requestOTP(): void {
    const method = this.selectedDeliveryMethodName();
    if (method === null) {
      return;
    }
    this.load.set(true);
    this.services().then(({ api }) =>
      api.post('twofactor', null, { deliveryMethod: method, extendedToken: this.rememberMe() }).subscribe({
        next: (data: { deliveryMethod: unknown; reqestTime: number; tokenLiveTimeInSec: number }) => {
          this.load.set(false);
          if (data.deliveryMethod !== null) {
            this.otpRequestData.set({ deliveryMethod: data.deliveryMethod, expireDate: new Date(data.reqestTime + data.tokenLiveTimeInSec * 1000) });
            this.otpRequested.set(true);
          }
        },
        error: () => undefined,
      }),
    );
    this.selectedDeliveryMethodName.set(null);
  }

  validateOTP(): void {
    this.load.set(true);
    this.services().then(({ auth }) => auth.validateOTP(this.otpToken(), this.rememberMe()));
  }
}

/** Login, two-factor and OTP forms (index.html `data-ng-form="loginForm"` block), same ids and markup. */
@Component({
  selector: 'mifos-login-form',
  standalone: true,
  imports: [TranslatePipe, UpperCasePipe, LowerCasePipe],
  template: `
    <div>
      <div class="row" [class.ng-hide]="resetPassword() || s.twoFactorRequired()">
        <div class="col-sm-4 col-sm-offset-4">
          <div class="alert alert-danger" [class.ng-hide]="!s.authenticationFailed()" role="alert">
            {{ s.authenticationErrorMessage() | translate }}
          </div>
          <form class="form" (submit)="$event.preventDefault()">
            <div class="form-group">
              <label for="uid">{{ 'label.input.username' | translate | uppercase }}</label>
              <input type="text" name="username" id="uid" class="form-control" required
                [value]="s.username()" (input)="s.username.set($any($event.target).value)"
                [attr.placeholder]="'label.input.username' | translate | lowercase" />
            </div>
            <div class="form-group">
              <label for="pwd">{{ 'label.input.password' | translate | uppercase }}</label>
              <input type="password" name="password" id="pwd" class="form-control" autocomplete="new-password" required
                [value]="s.password()" (input)="s.password.set($any($event.target).value)"
                [attr.placeholder]="'label.input.password' | translate | lowercase" />
            </div>
            <div class="form-group">
              <button class="btn btn-block btn-primary" type="submit" [class.ng-hide]="s.load()" (click)="s.login()" id="login-button">
                {{ 'label.button.signin' | translate }}
              </button>
              <button class="btn btn-block btn-primary" type="submit" [class.ng-hide]="!s.load()">
                <img src="images/ring.svg" alt="" /> <b>loading...</b>
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="row" [class.ng-hide]="!(s.twoFactorRequired() && !s.otpRequested())">
        <div class="col-sm-4 col-sm-offset-4">
          <h4>{{ 'label.heading.twofactor' | translate }}</h4>
          <hr />
          <p>{{ 'label.otp.delivery.info' | translate }}</p>
          <form class="form" (submit)="$event.preventDefault()">
            <div class="form-group">
              @for (method of s.deliveryMethods(); track method.name) {
                <div class="radio form-group">
                  <label [attr.for]="method.name">
                    <input type="radio" [id]="method.name" name="otpDeliveryMethods" [value]="method.name"
                      [checked]="s.selectedDeliveryMethodName() === method.name" (change)="s.selectedDeliveryMethodName.set(method.name)" />
                    {{ 'label.otp.delivery.select.' + method.name | translate: method }}</label>
                </div>
              }
              <div class="checkbox form-group">
                <label for="twofactorRememberMe">
                  <input type="checkbox" id="twofactorRememberMe" name="twofactorRememberMe"
                    [checked]="s.rememberMe()" (change)="s.rememberMe.set($any($event.target).checked)" />
                  {{ 'label.button.tfa.remember_me' | translate }}
                </label>
              </div>
            </div>
            <div class="form-group">
              <button class="btn btn-block btn-primary" type="submit" [class.ng-hide]="s.load()" (click)="s.requestOTP()" id="otp-request-button">
                {{ 'label.button.otp.request' | translate }}
              </button>
              <button class="btn btn-block btn-primary" type="submit" [class.ng-hide]="!s.load()">
                <img src="images/ring.svg" alt="" /> <b>loading...</b>
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="row" [class.ng-hide]="!s.otpRequested()">
        <div class="col-sm-4 col-sm-offset-4">
          <hr />
          <h4>{{ 'label.heading.twofactor' | translate }}</h4>
          <p>{{ 'label.otp.verify.info' | translate }}</p>
          <div class="alert alert-danger" [class.ng-hide]="!s.otpTokenError()">{{ s.otpErrorMessage() | translate }}</div>
          <form class="form" (submit)="$event.preventDefault()">
            <div class="form-group">
              <label for="otpToken">{{ 'label.otp.token' | translate }}</label>
              <input type="text" id="otpToken" name="otpDeliveryMethods" class="form-control"
                [value]="s.otpToken()" (input)="s.otpToken.set($any($event.target).value)" />
            </div>
            <div class="form-group">
              <button class="btn btn-block btn-primary" type="submit" [class.ng-hide]="s.load()" (click)="s.validateOTP()" id="otp-verify-button">
                {{ 'label.button.signin' | translate }}
              </button>
              <button class="btn btn-block btn-primary" type="submit" [class.ng-hide]="!s.load()">
                <img src="images/ring.svg" alt="" /> <b>loading...</b>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class LoginFormComponent implements OnInit {
  readonly s = inject(LoginState);
  private readonly shell = inject(ShellState);

  ngOnInit(): void {
    this.s.listen();
  }

  /** MainController sets `resetPassword` from `shouldRenewPassword` after sign-in. */
  resetPassword(): boolean {
    return !!this.shell.resetPassword;
  }
}

/** The expired-password form (index.html `ng-show="resetPassword"` block): PUT the new password, then sign in again. */
@Component({
  selector: 'mifos-login-reset-password',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <div [class.ng-hide]="!resetPassword()">
      <form class="form-inline pull-right" role="form" (submit)="$event.preventDefault()">
        <label><strong>{{ 'label.message.password.expired' | translate }}</strong></label>
        <div class="form-group">
          <input type="password" [attr.placeholder]="'label.input.password' | translate" class="input-sm form-control" required id="password"
            [value]="password()" (input)="password.set($any($event.target).value)" />
        </div>
        <div class="form-group">
          <input type="password" [attr.placeholder]="'label.input.repeatpassword' | translate" class="input-sm form-control" required id="repeatPassword"
            [value]="repeatPassword()" (input)="repeatPassword.set($any($event.target).value)" />
        </div>
        <button class="btn btn-success" type="submit" (click)="updatePassword()" id="updatepassword-button">
          {{ 'label.button.resetPassword' | translate }}
        </button>
      </form>
    </div>
  `,
})
export class LoginResetPasswordComponent {
  readonly password = signal('');
  readonly repeatPassword = signal('');
  private readonly s = inject(LoginState);
  private readonly shell = inject(ShellState);
  private readonly session = inject(SessionService);

  resetPassword(): boolean {
    return !!this.shell.resetPassword;
  }

  updatePassword(): void {
    const userId = this.shell.loggedInUserId;
    const body: Record<string, string> = {};
    if (this.password()) body['password'] = this.password();
    if (this.repeatPassword()) body['repeatPassword'] = this.repeatPassword();
    this.s.services().then(({ api, auth }) =>
      api.put(`users/${userId}`, body).subscribe({
        next: () => {
          this.session.cancelAuthorization();
          this.s.authenticationFailed.set(false);
          this.s.password.set(this.password());
          auth.authenticate({ username: trimmedUsername(this.s.username()), password: this.password() || undefined });
        },
        error: () => undefined,
      }),
    );
  }
}
