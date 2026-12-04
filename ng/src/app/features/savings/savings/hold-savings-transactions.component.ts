import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { run } from '../savings-shared';
import { CodeValue, SavingsTransaction } from '../savings.models';
import { NavigationService } from '../../../core/navigation.service';

/**
 * `#/viewsavingsholdtransactions/:savingsId` (S7-R017). Port of `views/savings/hold_savings_transactions.html` +
 * HoldSavingsTransactionController: the account's unreleased amount holds, each with a "release" button.
 */
@Component({
  selector: 'mifos-v-savings-hold-savings-transactions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './hold-savings-transactions.html',
})
export class HoldSavingsTransactionsComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);

  savingsId = '';
  savingaccountdetails?: { transactions?: (SavingsTransaction & { releaseTransactionId?: number; reasonForBlock?: string })[] };
  reasons: CodeValue[] = [];
  showrefunded = false;

  ngOnInit(): void {
    this.savingsId = this.routeParams()?.['savingsId'] ?? '';
    run(this.api.get<NonNullable<HoldSavingsTransactionsComponent['savingaccountdetails']>>({ accountId: this.savingsId, associations: 'all' }), (data) => {
      this.savingaccountdetails = data;
    });
    run(this.lookups.codeValues<CodeValue[]>(38), (data) => (this.reasons = data));
  }

  cancel(): void {
    this.nav.go('/viewsavingaccount/' + this.savingsId);
  }

  releasefund(transactionId: number): void {
    run(this.api.releaseAmount(this.savingsId, transactionId), () => {
      this.showrefunded = true;
      this.nav.reload();
    });
  }
}
