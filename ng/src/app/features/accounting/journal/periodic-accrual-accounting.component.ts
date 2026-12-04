import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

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
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  attempted: Record<string, boolean> = {};
  first: Record<string, never> = {};
  formData: { locale?: string; dateFormat?: string; tillDate?: string | Date } = {};
  accrueTill: Date | undefined = new Date();
  restrictDate = new Date();

  submit(): void {
    const reqDate = this.fmt.dateOrValue(this.accrueTill, this.fmt.dateFormat);
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.tillDate = reqDate;
    this.api.runAccruals(this.formData).subscribe(() => this.nav.navigate('/accounting'));
  }
}
