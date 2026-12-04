import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { DialogContext } from '../../loans/loans.models';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccountingRule } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

/** `#/viewaccrule/:id` (S8-R013). Port of `view_acc_rule.html` + ViewAccRuleController. */
@Component({
  selector: 'mifos-a-view-acc-rule',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-acc-rule.html',
})
export class ViewAccRuleComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_deleteaccrule');
  rule: AccountingRule | undefined;

  ngOnInit(): void {
    this.api.rule({ accountingRuleId: this.id() }).subscribe((data) => (this.rule = data));
  }

  deleteRule(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.deleteRule({ accountingRuleId: this.id() }).subscribe(() => {
            ref.close('delete');
            this.nav.navigate('/accounting_rules');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
