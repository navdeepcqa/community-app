import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { DialogContext } from '../../loans/loans.models';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { FinancialActivityMapping } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

/** `#/viewfinancialactivitymapping/:mappingId` (S8-R024). Port of `view_financial_activity.html` + ViewFinancialActivityController. */
@Component({
  selector: 'mifos-a-view-financial-activity',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-financial-activity.html',
})
export class ViewFinancialActivityComponent implements OnInit {
  readonly mappingId = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_deletemapping');
  mapping: FinancialActivityMapping | undefined;

  ngOnInit(): void {
    this.api.mapping({ mappingId: this.mappingId() }).subscribe((data) => (this.mapping = data));
  }

  deletemapping(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.deleteMapping({ mappingId: this.mappingId() }).subscribe(() => {
            ref.close('delete');
            this.nav.navigate('/financialactivityaccountmappings');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
