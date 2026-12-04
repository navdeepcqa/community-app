import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { AccountChargeFormBase } from '../account-charge-form';
import { SAVINGS_IMPORTS } from '../savings-imports';

/** `#/recurringdepositaccount/:id/charges` (S7-R038), deposits/recurring/addnewrecurringdepositcharge.html + AddNewRecurringDepositChargeController. */
@Component({
  selector: 'mifos-v-deposits-recurring-add-new-recurring-deposit-charge',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './add-new-recurring-deposit-charge.html',
})
export class AddNewRecurringDepositChargeComponent extends AccountChargeFormBase {
  protected readonly accountView = '/viewrecurringdepositaccount/';
  protected readonly noDueDateFees = ['Withdrawal Fee'];
}
