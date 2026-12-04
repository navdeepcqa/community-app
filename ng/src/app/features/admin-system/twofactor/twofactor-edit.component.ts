import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { EMAIL_CONFIGS, SMS_CONFIGS, TOKEN_CONFIGS, TwoFactorApi } from './twofactor.api';
import { NavigationService } from '../../../core/navigation.service';

interface ConfigField {
  name: string;
  value: string;
  type: 'BOOLEAN' | 'MULTILINE' | 'TEXT';
}

const GROUPS: Record<string, string[]> = { sms: SMS_CONFIGS, email: EMAIL_CONFIGS, token: TOKEN_CONFIGS };
const BOOLEAN_CONFIGS = ['otp-delivery-sms-enable', 'otp-delivery-email-enable'];
const MULTILINE_CONFIGS = ['otp-delivery-sms-text', 'otp-delivery-email-body'];

/** Route `#/twofactorconfig/edit/:configType` (S3-R052). Port of views/administration/editTwoFactorConfig.html + EditTwoFactorConfigController.js. */
@Component({
  selector: 'mifos-twofactor-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './twofactor-edit.component.html',
})
export class TwofactorEditComponent implements OnInit {
  @Input() configType?: string;
  private readonly api = inject(TwoFactorApi);
  private readonly nav = inject(NavigationService);
  configs: ConfigField[] = [];
  disabledTwoFactor = false;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    const typeOf = (name: string): ConfigField['type'] =>
      BOOLEAN_CONFIGS.includes(name) ? 'BOOLEAN' : MULTILINE_CONFIGS.includes(name) ? 'MULTILINE' : 'TEXT';
    this.api.get().subscribe({
      next: (data) => {
        for (const k of Object.keys(data)) {
          if ((GROUPS[this.configType ?? ''] ?? []).includes(k)) {
            this.configs.push({ name: k, value: data[k].toString(), type: typeOf(k) });
          }
        }
      },
      error: () => (this.disabledTwoFactor = true),
    });
  }

  cancel(): void {
    this.nav.go('/twofactorconfig');
  }

  submit(): void {
    const formData: Record<string, string> = {};
    for (const c of this.configs) formData[c.name] = c.value;
    this.api.update(formData).subscribe(() => this.nav.go('/twofactorconfig'));
  }
}
