import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { TabDirective, TabsetComponent } from '../../../shared/ui-bootstrap';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/twofactorconfig` (S3-R051). Port of views/administration/viewTwoFactorConfig.html + ViewTwoFactorConfigController.js (tabs with persistence). */
@Component({
  selector: 'mifos-twofactor-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS, TabsetComponent, TabDirective],
  templateUrl: './twofactor-view.component.html',
})
export class TwofactorViewComponent extends LegacyScreen implements OnInit {
  configurations: Any[] = [];
  smsConfig: Any[] = [];
  emailConfig: Any[] = [];
  tokenConfig: Any[] = [];
  tabs: Any = {};
  disabledTwoFactor = false;
  activeTab = 0;

  ngOnInit(): void {
    const saved = this.storage.get<Any>('tabPersistence');
    if (saved && typeof saved === 'object' && saved['configTabset'] !== undefined && saved['configTabset'] !== null) {
      this.activeTab = saved['configTabset'];
    }
    const smsConfigs = ['otp-delivery-sms-enable', 'otp-delivery-sms-provider', 'otp-delivery-sms-text'];
    const emailConfigs = ['otp-delivery-email-enable', 'otp-delivery-email-subject', 'otp-delivery-email-body'];
    const tokenConfigs = ['otp-token-length', 'access-token-live-time-extended', 'otp-token-live-time', 'access-token-live-time'];
    this.resourceFactory.twoFactorConfigResource.getAllConfigs().subscribe({
      next: (data: Any) => {
        for (const n of smsConfigs) this.smsConfig.push({ name: n, value: data[n] });
        for (const n of emailConfigs) this.emailConfig.push({ name: n, value: data[n] });
        for (const n of tokenConfigs) this.tokenConfig.push({ name: n, value: data[n] });
        this.tabs['sms'] = this.smsConfig;
        this.tabs['email'] = this.emailConfig;
        this.tabs['token'] = this.tokenConfig;
        for (const k of Object.keys(data)) this.configurations.push({ name: k, value: data[k] });
      },
      error: () => (this.disabledTwoFactor = true),
    });
  }

  /** uib-tabset select + tabs-persistence (`tabPersistence[configTabset] = index`). */
  selectTab(index: number): void {
    this.activeTab = index;
    const saved = this.storage.get<Any>('tabPersistence');
    const tabs = saved && typeof saved === 'object' ? saved : {};
    tabs['configTabset'] = index;
    this.storage.set('tabPersistence', tabs);
  }
}
