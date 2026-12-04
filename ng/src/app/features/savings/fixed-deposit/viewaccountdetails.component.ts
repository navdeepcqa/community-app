import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { AccountDetails } from '../account-details';
import { DepositDetailsBase } from '../deposit-details';
import { SAVINGS_IMPORTS } from '../savings-imports';

/** `#/viewfixeddepositaccount/:id` (S7-R029). Port of `views/deposits/fixed/viewaccountdetails.html` + ViewFixedDepositAccountDetailsController. */
@Component({
  selector: 'mifos-v-deposits-fixed-viewaccountdetails',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewaccountdetails.html',
})
export class ViewaccountdetailsComponent extends DepositDetailsBase {
  protected readonly kind = 'fixeddepositaccounts';
  protected readonly actionPath = 'fixeddepositaccount';
  protected readonly editPath = 'editfixeddepositaccount';

  protected statusButtons(data: AccountDetails, status: string | undefined): void {
    if (status == 'Approved') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.undoapproval', icon: 'fa fa-undo' },
          { name: 'button.activate', icon: 'fa fa-ok-sign' },
        ],
      };
    }
    if (status == 'Active') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.prematureClose', icon: 'fa fa-arrow-left' },
          { name: 'button.calculateInterest', icon: 'fa fa-table' },
        ],
        options: [{ name: 'button.postInterest' }, { name: 'button.addcharge' }],
      };
      const tax = this.withHoldTaxOption(data);
      if (tax) {
        this.buttons.options!.push(tax);
      }
    } else if (status == 'Matured') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.close', icon: 'fa fa-arrow-right' },
          { name: 'button.calculateInterest', icon: 'fa fa-table' },
        ],
        options: [{ name: 'button.postInterest' }, { name: 'button.addcharge' }],
      };
    }
  }

  routeTo(accountId: number | undefined, transactionId: number, accountTransfer: unknown, transferId: number | undefined): void {
    if (accountTransfer) {
      this.nav.go('/viewaccounttransfers/' + transferId);
    } else {
      this.nav.go('/viewfixeddepositaccounttrxn/' + accountId + '/' + transactionId);
    }
  }
}
