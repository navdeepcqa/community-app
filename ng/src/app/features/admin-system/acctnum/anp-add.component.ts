import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AccountNumberApi, AccountNumberForm, AccountNumberTemplate, EnumOption } from './acctnum.api';
import { PrefixState } from './prefix-options';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Prefix type option keys of the template, by account type id. */
const PREFIX_OPTION_KEYS: Record<number, string> = {
  1: 'accountType.client',
  2: 'accountType.loan',
  3: 'accountType.savings',
  4: 'accountType.center',
  5: 'accountType.group',
};

/** Route `#/addaccountnumberpreferences` (S3-R038). Port of views/system/addaccountnumberpreferences.html + AddAccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './anp-add.component.html',
})
export class AnpAddComponent implements OnInit {
  private readonly api = inject(AccountNumberApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  readonly prefix = new PrefixState();
  formData: AccountNumberForm = {};
  addPrefix = true;
  data: AccountNumberTemplate | undefined;
  accountTypeOptions: EnumOption[] | undefined;
  resourceId: number | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.template().subscribe((data) => {
      this.data = data;
      this.accountTypeOptions = data.accountTypeOptions;
    });
    this.prefix.loadMaxLength();
  }

  getPrefixTypeOptions(accountType: number | undefined): void {
    const key = accountType !== undefined ? PREFIX_OPTION_KEYS[accountType] : undefined;
    if (key) {
      this.prefix.prefixTypeOptions = this.data?.prefixTypeOptions[key];
    }
  }

  submit(): void {
    this.api.create(this.formData).subscribe((data) => {
      this.resourceId = data.resourceId;
      this.nav.go('/viewaccountnumberpreferences/' + this.resourceId);
    });
  }

  cancel(): void {
    this.nav.go('/accountnumberpreferences');
  }
}
