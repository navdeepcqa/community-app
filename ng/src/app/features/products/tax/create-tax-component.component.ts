import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { NamedOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { GlAccountOptions, TaxApi, TaxComponentForm, TaxComponentTemplate } from './tax.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** `#/createtaxcomponent` (S4-R043), CreateTaxComponentController.js. */
@Component({
  selector: 'mifos-p-create-tax-component',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './create-tax-component.html',
})
export class CreateTaxComponentComponent implements OnInit {
  private readonly api = inject(TaxApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  data: TaxComponentTemplate | null = null;
  private accounts: GlAccountOptions = {};
  debitaccounts: NamedOption[] = [];
  creditaccounts: NamedOption[] = [];
  private tempAccounts: NamedOption[] = [];
  start: { date?: Date | string } = { date: new Date() };
  formData: TaxComponentForm = {};

  ngOnInit(): void {
    this.api.componentTemplate().subscribe((data) => {
      this.data = data;
      this.accounts = data.glAccountOptions ?? {};
    });
  }

  populateDebitAccount(): void {
    this.populateAccounts(this.formData.debitAccountType);
    this.debitaccounts = this.tempAccounts;
  }

  populateCreditAccount(): void {
    this.populateAccounts(this.formData.creditAccountType);
    this.creditaccounts = this.tempAccounts;
  }

  /** GL account type 1–5 → its account list; any other value keeps the last list chosen. */
  private populateAccounts(type: number | undefined): void {
    const byType: Record<number, NamedOption[] | undefined> = {
      1: this.accounts.assetAccountOptions,
      2: this.accounts.liabilityAccountOptions,
      3: this.accounts.equityAccountOptions,
      4: this.accounts.incomeAccountOptions,
      5: this.accounts.expenseAccountOptions,
    };
    if (type !== undefined && type in byType) {
      this.tempAccounts = byType[type] ?? [];
    }
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    const reqDate = this.fmt.date(this.start.date);
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.startDate = reqDate;
    this.api.createComponent(this.formData).subscribe((data) => this.nav.go('/viewtaxcomponent/' + data.resourceId));
  }
}
