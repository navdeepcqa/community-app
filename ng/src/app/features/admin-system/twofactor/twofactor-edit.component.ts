import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/twofactorconfig/edit/:configType` (S3-R052). Port of views/administration/editTwoFactorConfig.html + EditTwoFactorConfigController.js. */
@Component({
  selector: 'mifos-twofactor-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './twofactor-edit.component.html',
})
export class TwofactorEditComponent extends LegacyScreen implements OnInit {
  @Input() configType?: string;
  configs: Any[] = [];
  disabledTwoFactor = false;

  ngOnInit(): void {
    const groups: Record<string, string[]> = {
      sms: ['otp-delivery-sms-enable', 'otp-delivery-sms-provider', 'otp-delivery-sms-text'],
      email: ['otp-delivery-email-enable', 'otp-delivery-email-subject', 'otp-delivery-email-body'],
      token: ['otp-token-length', 'access-token-live-time-extended', 'otp-token-live-time', 'access-token-live-time'],
    };
    const boolConfigs = ['otp-delivery-sms-enable', 'otp-delivery-email-enable'];
    const multiLineConfigs = ['otp-delivery-sms-text', 'otp-delivery-email-body'];
    const typeOf = (name: string) => (boolConfigs.includes(name) ? 'BOOLEAN' : multiLineConfigs.includes(name) ? 'MULTILINE' : 'TEXT');
    this.resourceFactory.twoFactorConfigResource.getAllConfigs().subscribe({
      next: (data: Any) => {
        for (const k of Object.keys(data)) {
          if ((groups[this.configType ?? ''] ?? []).includes(k)) {
            this.configs.push({ name: k, value: data[k].toString(), type: typeOf(k) });
          }
        }
      },
      error: () => (this.disabledTwoFactor = true),
    });
  }

  cancel(): void {
    this.location.path('/twofactorconfig');
  }

  submit(): void {
    const formData: Any = {};
    for (const c of this.configs) formData[c.name] = c.value;
    this.resourceFactory.twoFactorConfigResource.put({}, formData).subscribe(() => this.location.path('/twofactorconfig'));
  }
}
