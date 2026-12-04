import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS, optionEq } from '../accounting-imports';
import { GlAccountOptionsByType, NamedItem } from '../accounting.models';
import { accountOptionsFor } from './mapping-options';
import { NavigationService } from '../../../core/navigation.service';

/** `#/addfinancialmapping` (S8-R026). Port of `add_financial_accounting_mapping.html` + AddFinancialMappingController. */
@Component({
  selector: 'mifos-a-add-financial-accounting-mapping',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './add-financial-accounting-mapping.html',
})
export class AddFinancialAccountingMappingComponent implements OnInit {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};

  formData: { financialActivityId?: number; glAccountId?: number } = {};
  glAccountOptions: GlAccountOptionsByType = {};
  financialActivityOptions: NamedItem[] | undefined;
  accountOptions: NamedItem[] | undefined;

  ngOnInit(): void {
    this.api.mapping<{ glAccountOptions: GlAccountOptionsByType; financialActivityOptions: NamedItem[] }>({ mappingId: 'template' }).subscribe((data) => {
      this.formData.financialActivityId = 100;
      this.glAccountOptions = data.glAccountOptions;
      this.financialActivityOptions = data.financialActivityOptions;
      this.accountOptions = this.glAccountOptions.assetAccountOptions;
    });
  }

  updateActivityOptions(activityId: number | undefined): void {
    const options = accountOptionsFor(activityId, this.glAccountOptions);
    if (options) {
      this.accountOptions = options.list;
    }
  }

  submit(): void {
    this.api.createMapping(this.formData).subscribe((data) => this.nav.navigate('/viewfinancialactivitymapping/' + data.resourceId));
  }
}
