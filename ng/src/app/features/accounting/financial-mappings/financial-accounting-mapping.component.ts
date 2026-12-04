import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ScreenNav } from '../../loans/common/screen-support';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { FinancialActivityMapping } from '../accounting.models';

/** `#/financialactivityaccountmappings` (S8-R025). Port of `financial_accounting_mapping.html` + FinancialActivityMappingsController. */
@Component({
  selector: 'mifos-a-financial-accounting-mapping',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './financial-accounting-mapping.html',
})
export class FinancialAccountingMappingComponent implements OnInit {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(ScreenNav);
  mappings: FinancialActivityMapping[] | undefined;

  ngOnInit(): void {
    this.api.mappings().subscribe((data) => (this.mappings = data));
  }

  routeTo(resourceId: number | undefined): void {
    this.nav.go('/viewfinancialactivitymapping/' + resourceId);
  }
}
