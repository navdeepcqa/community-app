import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LegacyFormat, ScreenNav } from '../../loans/common/screen-support';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';

/** `#/run_periodic_accrual` (S8-R016). Port of `periodic_accrual_accounting.html` + PeriodicAccrualAccountingController. */
@Component({
  selector: 'mifos-a-periodic-accrual-accounting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './periodic-accrual-accounting.html',
})
export class PeriodicAccrualAccountingComponent {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(ScreenNav);
  private readonly fmt = inject(LegacyFormat);
  attempted: Record<string, boolean> = {};
  first: Record<string, never> = {};
  formData: { locale?: string; dateFormat?: string; tillDate?: string | Date } = {};
  accrueTill: Date | undefined = new Date();
  restrictDate = new Date();

  submit(): void {
    const reqDate = this.fmt.date(this.accrueTill, this.fmt.df);
    this.formData.locale = this.fmt.locale;
    this.formData.dateFormat = this.fmt.df;
    this.formData.tillDate = reqDate;
    this.api.runAccruals(this.formData).subscribe(() => this.nav.go('/accounting'));
  }
}
