import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { Page, Paginator } from '../savings-shared';
import { StandingInstruction, StandingInstructionTransfer } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';

/** `#/listaccounttransactions/:instructionId` (S7-R005). Port of `views/accounttransfers/list_transactions.html` + ListTransactionsController. */
@Component({
  selector: 'mifos-v-accounttransfers-list-transactions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './list-transactions.html',
})
export class ListTransactionsComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(TransfersApi);
  private readonly fmt = inject(FormatService);

  attempted: Record<string, boolean> = {};
  standingInstructionId = '';
  details: Pick<StandingInstruction, 'fromAccount' | 'toAccount' | 'fromAccountType' | 'toAccountType' | 'toClient' | 'name' | 'id'> = {};
  transactions?: Paginator<StandingInstructionTransfer>;

  ngOnInit(): void {
    this.standingInstructionId = this.routeParams()?.['instructionId'] ?? '';
    this.transactions = new Paginator<StandingInstructionTransfer>((offset, limit, done) => {
      const params = {
        offset,
        limit,
        locale: this.fmt.localeCode,
        dateFormat: this.fmt.dateFormat,
        standingInstructionId: this.standingInstructionId,
        associations: 'transactions',
      };
      this.api.standingInstruction<StandingInstruction & { transactions: Page<StandingInstructionTransfer> }>(params).subscribe({
        next: (data) => {
          this.details.fromAccount = data.fromAccount;
          this.details.toAccount = data.toAccount;
          this.details.fromAccountType = data.fromAccountType;
          this.details.toAccountType = data.toAccountType;
          this.details.toClient = data.toClient;
          this.details.name = data.name;
          this.details.id = data.id;
          done(data.transactions);
        },
        error: () => undefined,
      });
    }, 14);
  }
}
