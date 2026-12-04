import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS, optionEq } from '../accounting-imports';
import { FinancialActivityMappingTemplate, GlAccountOptionsByType, NamedItem } from '../accounting.models';
import { accountOptionsFor } from './mapping-options';
import { NavigationService } from '../../../core/navigation.service';

/** `#/editfinancialactivitymapping/:mappingId` (S8-R023). Port of `edit_financial_activity_mapping.html` + EditFinancialActivityMappingController. */
@Component({
  selector: 'mifos-a-edit-financial-activity-mapping',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './edit-financial-activity-mapping.html',
})
export class EditFinancialActivityMappingComponent implements OnInit {
  readonly mappingId = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};

  formData: { financialActivityId?: number; glAccountId?: number } = {};
  accountOptions: NamedItem[] | undefined = [];
  mapping: FinancialActivityMappingTemplate | undefined;
  glAccountOptions: GlAccountOptionsByType = {};
  financialActivityOptions: NamedItem[] | undefined;

  ngOnInit(): void {
    this.api.mappingWithTemplate({ mappingId: this.mappingId() }).subscribe((data) => {
      this.mapping = data;
      this.glAccountOptions = data.glAccountOptions ?? {};
      this.formData.financialActivityId = data.financialActivityData?.id;
      this.formData.glAccountId = data.glAccountData?.id;
      this.financialActivityOptions = data.financialActivityOptions;
      this.updateActivityOptions(this.formData.financialActivityId);
    });
  }

  updateActivityOptions(activityId: number | undefined): void {
    const options = accountOptionsFor(activityId, this.glAccountOptions);
    if (options) {
      this.accountOptions = options.list;
    }
  }

  submit(): void {
    this.api.updateMapping({ mappingId: this.mappingId() }, this.formData).subscribe((data) => this.nav.navigate('/viewfinancialactivitymapping/' + data.resourceId));
  }
}
