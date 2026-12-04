import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { AccountDetails } from '../account-details';
import { DepositDetailsBase } from '../deposit-details';
import { SAVINGS_IMPORTS } from '../savings-imports';

/**
 * `#/viewrecurringdepositaccount/:id` (S7-R036). Port of `views/deposits/recurring/viewaccountdetails.html` +
 * ViewRecurringDepositAccountDetailsController (its view has no `routeTo`, so transaction rows do not navigate).
 */
@Component({
  selector: 'mifos-v-deposits-recurring-viewaccountdetails',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewaccountdetails.html',
})
export class ViewaccountdetailsComponent extends DepositDetailsBase {
  protected readonly kind = 'recurringdepositaccounts';
  protected readonly actionPath = 'recurringdepositaccount';
  protected readonly editPath = 'editrecurringdepositaccount';

  isprematureAllowed = false;

  protected statusButtons(data: AccountDetails, status: string | undefined): void {
    this.isprematureAllowed = data.maturityDate != null;
    if (status == 'Approved') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.undoapproval', icon: 'fa fa-undo' },
          { name: 'button.activate', icon: 'fa fa-check' },
        ],
      };
    }
    if (status == 'Active') {
      const buttons = {
        singlebuttons: [
          { name: 'button.deposit', icon: 'fa fa-arrow-right' },
          { name: 'button.prematureClose', icon: 'fa fa-arrow-left' },
          { name: 'button.calculateInterest', icon: 'fa fa-table' },
        ],
        options: [{ name: 'button.postInterest' }, { name: 'button.addcharge' }],
      };
      this.buttons = buttons;
      if (data.allowWithdrawal == true) {
        buttons.options.push({ name: 'button.withdraw' });
      }
      this.annualFeeOption(data, buttons);
      if (!this.isprematureAllowed) {
        buttons.singlebuttons[1] = { name: 'button.close', icon: 'fa fa-arrow-right' };
      }
      const tax = this.withHoldTaxOption(data);
      if (tax) {
        buttons.options.push(tax as { name: string });
      }
    }
    if (status == 'Matured') {
      const buttons = {
        singlebuttons: [
          { name: 'button.close', icon: 'fa fa-arrow-right' },
          { name: 'button.calculateInterest', icon: 'fa fa-table' },
          { name: 'button.postInterest', icon: 'fa fa-table' },
        ],
        options: [{ name: 'button.addcharge' }],
      };
      this.buttons = buttons;
      if (data.clientId) {
        buttons.options.push({ name: 'button.transferFunds' });
      }
      this.annualFeeOption(data, buttons);
    }
  }

  /** Not defined by the legacy controller: clicking a transaction does nothing. */
  routeTo(..._args: unknown[]): void {
    return;
  }
}
