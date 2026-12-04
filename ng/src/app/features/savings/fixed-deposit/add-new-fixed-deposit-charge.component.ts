import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { AccountChargeFormBase } from '../account-charge-form';
import { SAVINGS_IMPORTS } from '../savings-imports';

/** `#/fixeddepositaccount/:id/charges` (S7-R031), deposits/fixed/addnewfixeddepositcharge.html + AddNewFixedDepositChargeController. */
@Component({
  selector: 'mifos-v-deposits-fixed-add-new-fixed-deposit-charge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './add-new-fixed-deposit-charge.html',
})
export class AddNewFixedDepositChargeComponent extends AccountChargeFormBase {
  protected readonly accountView = '/viewfixeddepositaccount/';
  protected readonly noDueDateFees = ['Withdrawal Fee'];
}
