import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { DialogContext } from '../../loans/loans.models';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { GlAccountTemplate, NamedItem } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

/** Header accounts of each account type, to show the parent account's name. */
const HEADER_OPTIONS: Record<string, keyof GlAccountTemplate> = {
  ASSET: 'assetHeaderAccountOptions',
  LIABILITY: 'liabilityHeaderAccountOptions',
  EQUITY: 'equityHeaderAccountOptions',
  INCOME: 'incomeHeaderAccountOptions',
  EXPENSE: 'expenseHeaderAccountOptions',
};

/** `#/viewglaccount/:id` (S8-R004). Port of `viewglaccounting.html` + AccViewGLAccountContoller. */
@Component({
  selector: 'mifos-a-viewglaccounting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './viewglaccounting.html',
})
export class ViewglaccountingComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_deleteglacc');
  glaccountdata: unknown[] = [];
  accountOptions: NamedItem[] = [];
  glaccount: GlAccountTemplate | undefined;

  ngOnInit(): void {
    this.api.glAccount({ glAccountId: this.id(), template: 'true' }).subscribe((data) => {
      const key = HEADER_OPTIONS[data.type?.value ?? ''];
      if (key) {
        this.accountOptions = (data[key] as NamedItem[] | undefined) || [];
        for (const option of this.accountOptions) {
          if (option.id == data.parentId) {
            data.parentName = option.name;
          }
        }
      }
      this.glaccount = data;
    });
  }

  deleteGLAccount(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.deleteGlAccount({ glAccountId: this.id() }).subscribe(() => {
            ref.close('delete');
            this.nav.navigate('/accounting_coa');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  changeState(disabled: boolean | undefined): void {
    this.api.updateGlAccount({ glAccountId: this.id() }, { disabled: !disabled }).subscribe(() => this.nav.reload());
  }
}
