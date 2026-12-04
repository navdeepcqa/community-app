import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingsApi } from '../savings.api';
import { LegacyFormat, Page, Paginator } from '../savings-shared';
import { OnHoldTransaction } from '../savings.models';

/**
 * `#/viewonholdtransactions/:savingsId/:fromPath/:fromPathId` (S7-R015) and
 * `#/viewguarantortransactions/:savingsId/:fundingId/:fromPath/:fromPathId` (S7-R042). Port of
 * `views/savings/list_onhold_transactions.html` + ListOnHoldTransactionController: on-hold transactions, 14 per page.
 */
@Component({
  selector: 'mifos-v-savings-list-onhold-transactions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './list-onhold-transactions.html',
})
export class ListOnholdTransactionsComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly fmt = inject(LegacyFormat);

  fromPath = '';
  fromPathId = '';
  transactions?: Paginator<OnHoldTransaction>;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.fromPath = p['fromPath'];
    this.fromPathId = p['fromPathId'];
    this.transactions = new Paginator<OnHoldTransaction>((offset, limit, done) => {
      const params = {
        offset,
        limit,
        locale: this.fmt.locale(),
        dateFormat: this.fmt.df(),
        guarantorFundingId: p['fundingId'],
        savingsId: p['savingsId'],
      };
      this.api.onHoldTransactions<Page<OnHoldTransaction>>(params).subscribe({ next: done, error: () => undefined });
    }, 14);
  }
}
