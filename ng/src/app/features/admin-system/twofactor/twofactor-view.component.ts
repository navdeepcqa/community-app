import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { LocalStorageService } from '../../../core/local-storage.service';
import { TabDirective, TabsetComponent } from '../../../shared/ui-bootstrap';
import { ADMIN_IMPORTS } from '../admin-imports';
import { EMAIL_CONFIGS, SMS_CONFIGS, TOKEN_CONFIGS, TwoFactorApi } from './twofactor.api';

interface ConfigValue {
  name: string;
  value: string | number | boolean;
}

/** Route `#/twofactorconfig` (S3-R051). Port of views/administration/viewTwoFactorConfig.html + ViewTwoFactorConfigController.js (tabs with persistence). */
@Component({
  selector: 'mifos-twofactor-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS, TabsetComponent, TabDirective],
  templateUrl: './twofactor-view.component.html',
})
export class TwofactorViewComponent implements OnInit {
  private readonly api = inject(TwoFactorApi);
  private readonly storage = inject(LocalStorageService);
  configurations: ConfigValue[] = [];
  smsConfig: ConfigValue[] = [];
  emailConfig: ConfigValue[] = [];
  tokenConfig: ConfigValue[] = [];
  tabs: Record<string, ConfigValue[]> = {};
  disabledTwoFactor = false;
  activeTab = 0;

  ngOnInit(): void {
    const saved = this.tabPersistence();
    if (saved['configTabset'] !== undefined && saved['configTabset'] !== null) {
      this.activeTab = saved['configTabset'];
    }
    this.api.get().subscribe({
      next: (data) => {
        for (const n of SMS_CONFIGS) this.smsConfig.push({ name: n, value: data[n] });
        for (const n of EMAIL_CONFIGS) this.emailConfig.push({ name: n, value: data[n] });
        for (const n of TOKEN_CONFIGS) this.tokenConfig.push({ name: n, value: data[n] });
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
    const tabs = this.tabPersistence();
    tabs['configTabset'] = index;
    this.storage.set('tabPersistence', tabs);
  }

  /** The `tabPersistence` storage key (tab index per tabset). */
  private tabPersistence(): Record<string, number> {
    const saved = this.storage.get<Record<string, number>>('tabPersistence');
    return saved && typeof saved === 'object' ? saved : {};
  }
}
