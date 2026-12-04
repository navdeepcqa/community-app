import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { DialogContext } from '../../loans/loans.models';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccountingClosure } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

/** `#/view_close_accounting/:id` (S8-R011). Port of `view_close_accounting.html` + ViewAccountingClosureController. */
@Component({
  selector: 'mifos-a-view-close-accounting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-close-accounting.html',
})
export class ViewCloseAccountingComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_deleteacc');
  accountClosure: AccountingClosure & { lastUpdatedByUsername?: string; lastUpdatedDate?: number[]; createdDate?: number[] } = {};
  choice = 0;

  ngOnInit(): void {
    this.api.closure({ accId: this.id() }).subscribe((data) => (this.accountClosure = data));
  }

  deleteAcc(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.deleteClosure({ accId: this.id() }).subscribe(() => {
            ref.close('delete');
            this.nav.navigate('/accounts_closure');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
