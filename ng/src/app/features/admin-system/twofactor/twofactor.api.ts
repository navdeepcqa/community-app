import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

/** Two-factor settings: setting name → value (booleans, numbers or text). */
export type TwoFactorConfig = Record<string, string | number | boolean>;

/** `/twofactor/configure` (legacy `twoFactorConfigResource`). */
@Injectable({ providedIn: 'root' })
export class TwoFactorApi {
  private readonly http = inject(ApiHttp);

  get(): QuietObservable<TwoFactorConfig> {
    return this.http.get<TwoFactorConfig>(['twofactor', 'configure']);
  }

  update(body: Record<string, string>): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['twofactor', 'configure'], body);
  }
}

export const SMS_CONFIGS = ['otp-delivery-sms-enable', 'otp-delivery-sms-provider', 'otp-delivery-sms-text'];
export const EMAIL_CONFIGS = ['otp-delivery-email-enable', 'otp-delivery-email-subject', 'otp-delivery-email-body'];
export const TOKEN_CONFIGS = ['otp-token-length', 'access-token-live-time-extended', 'otp-token-live-time', 'access-token-live-time'];
