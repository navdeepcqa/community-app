import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { run } from '../savings-shared';
import { AccountTransfer } from '../savings.models';

/** `#/viewaccounttransfers/:id` (S7-R025). Port of `views/accounttransfers/view_accounttransfer.html` + ViewAccountTransferDetailsController. */
@Component({
  selector: 'mifos-v-accounttransfers-view-accounttransfer',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-accounttransfer.html',
})
export class ViewAccounttransferComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(TransfersApi);
  transferData?: AccountTransfer;

  ngOnInit(): void {
    run(this.api.transfer<AccountTransfer>(this.routeParams()?.['id'] ?? ''), (data) => (this.transferData = data));
  }
}
