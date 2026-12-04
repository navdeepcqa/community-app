import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingsApi } from '../savings.api';
import { SavingsDialogs, run } from '../savings-shared';
import { SavingsTransaction } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/**
 * `#/viewsavingtrxn/:accountId/trxnId/:id` (S7-R027). Port of `views/savings/view_saving_transaction.html` +
 * ViewSavingsTransactionController: the transaction, its edit link and the undo dialog.
 */
@Component({
  selector: 'mifos-v-savings-view-saving-transaction',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-saving-transaction.html',
})
export class ViewSavingTransactionComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild('undoDialog') private undoDialog?: TemplateRef<unknown>;

  private readonly api = inject(SavingsApi);
  private readonly nav = inject(NavigationService);
  private readonly dialogs = inject(SavingsDialogs);
  private readonly fmt = inject(FormatService);

  flag = false;
  transaction?: SavingsTransaction;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    run(this.api.transaction<SavingsTransaction>({ savingsId: p['accountId'], transactionId: p['id'] }), (data) => {
      this.transaction = data;
      const type = data.transactionType;
      if (type?.value == 'Transfer' || data.reversed == 'true' || type?.id == 3 || type?.id == 17) {
        this.flag = true;
      }
    });
  }

  undo(accountId: number | undefined, transactionId: number): void {
    this.dialogs.open(this.undoDialog, (dialog) => ({
      undoTransaction: () => {
        const body = { dateFormat: this.fmt.dateFormat, locale: this.fmt.localeCode, transactionAmount: 0, transactionDate: this.fmt.date(new Date()) };
        run(this.api.saveTransaction<{ savingsId?: number }>({ savingsId: accountId, transactionId, command: 'undo' }, body), (data) => {
          dialog.close('delete');
          this.nav.go('/viewsavingaccount/' + data.savingsId);
        });
      },
      cancel: () => dialog.dismiss('cancel'),
    }));
  }
}
