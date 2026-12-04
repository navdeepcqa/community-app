import { Directive, OnInit, inject, input } from '@angular/core';
import { DepositApi, DepositKind } from './savings.api';
import { LegacyFormat, SavingsNav, run } from './savings-shared';
import { SavingsTransaction } from './savings.models';

/**
 * A fixed or recurring deposit transaction (ViewFixedDepositTransactionController / ViewRecurringDepositTransactionController):
 * the transaction and its undo (`command=undo`, back to the account).
 */
@Directive()
export abstract class DepositTransactionBase implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(DepositApi);
  private readonly nav = inject(SavingsNav);
  private readonly fmt = inject(LegacyFormat);

  protected abstract readonly kind: DepositKind;
  protected abstract readonly accountView: string;

  flag = false;
  transaction?: SavingsTransaction;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    run(this.api.transaction<SavingsTransaction>(this.kind, { savingsId: p['accountId'], transactionId: p['transactionId'] }), (data) => {
      this.transaction = data;
      if (data.transactionType?.value == 'Transfer' || data.reversed == 'true') {
        this.flag = true;
      }
    });
  }

  undoTransaction(accountId: number | undefined, transactionId: number): void {
    const body = { dateFormat: this.fmt.df(), locale: this.fmt.locale(), transactionAmount: 0, transactionDate: this.fmt.date(new Date()) };
    run(this.api.saveTransaction<{ savingsId?: number }>(this.kind, { savingsId: accountId, transactionId, command: 'undo' }, body), (data) => {
      this.nav.go(this.accountView + data.savingsId);
    });
  }
}
