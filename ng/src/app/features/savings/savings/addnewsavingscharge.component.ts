import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { AccountChargeFormBase } from '../account-charge-form';
import { SAVINGS_IMPORTS } from '../savings-imports';

/** `#/savingaccounts/:id/charges` (S7-R024), savings/addnewsavingscharge.html + AddNewSavingsChargeController. */
@Component({
  selector: 'mifos-v-savings-addnewsavingscharge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './addnewsavingscharge.html',
})
export class AddnewsavingschargeComponent extends AccountChargeFormBase {
  protected readonly accountView = '/viewsavingaccount/';
  protected readonly noDueDateFees = ['Withdrawal Fee', 'Saving No Activity Fee'];
}
