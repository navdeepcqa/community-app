import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { CloseTemplate, DepositActionsBase } from '../deposit-actions';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { run } from '../savings-shared';
import { SavingsCharge } from '../savings.models';

interface DepositTransactionTemplate {
  amount?: number;
  outstandingChargeAmount?: number;
  date?: number[];
  paymentTypeOptions?: { id: number; name?: string }[];
}

/**
 * `#/recurringdepositaccount/:id/:action` (S7-R039) and `#/recurringdepositaccountcharge/:id/:action/:chargeId` (S7-R040).
 * Port of `views/deposits/recurring/recurring_deposit_account_actions.html` + RecurringDepositAccountActionsController
 * (adds deposit, withdrawal and annual fees; the close title depends on the maturity amount).
 */
@Component({
  selector: 'mifos-v-deposits-recurring-recurring-deposit-account-actions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './recurring-deposit-account-actions.html',
})
export class RecurringDepositAccountActionsComponent extends DepositActionsBase {
  protected readonly kind = 'recurringdepositaccounts';
  protected readonly titleKind = 'recurring';
  protected readonly accountView = '/viewrecurringdepositaccount/';

  amount?: number;
  outstandingChargeAmount?: number;

  protected override otherAction(action: string): void {
    if (action == 'deposit' || action == 'withdrawal') {
      run(this.deposits.transactionTemplate<DepositTransactionTemplate>(this.kind, { savingsId: this.accountId, command: action }), (data) => {
        if (action == 'deposit') {
          this.amount = data.amount;
          this.formData.transactionAmount = data.amount;
          if (data.outstandingChargeAmount && data.outstandingChargeAmount > 0) {
            this.outstandingChargeAmount = data.outstandingChargeAmount;
            this.formData.transactionAmount = (data.amount as number) + this.outstandingChargeAmount;
          }
          this.paymentTypes = data.paymentTypeOptions ?? [];
        } else {
          this.paymentTypes = data.paymentTypeOptions ?? [];
          this.formData.transactionAmount = data.amount;
        }
        this.formData.transactionDate = new Date(String(this.fmt.date(data.date)));
      });
      this.title = action == 'deposit' ? 'label.heading.depositmoneytorecurringaccount' : 'label.heading.withdrawmoneyfromsavingaccount';
      this.labelName = 'label.input.transactiondate';
      this.modelName = 'transactionDate';
      this.showDateField = true;
      this.showNoteField = false;
      this.isTransaction = true;
      this.showPaymentDetails = false;
      this.showPaymentType = true;
      this.showAmount = true;
    } else if (action == 'applyAnnualFees') {
      run(this.savings.get<SavingsCharge>({ accountId: this.p['id'], resourceType: 'charges', chargeId: this.p['chargeId'] }), (data) => {
        this.formData.amount = data.amount;
        if (data.dueDate) {
          this.formData.dueDate = new Date(String(this.fmt.date(data.dueDate)));
        }
      });
      this.title = 'label.heading.savingaccountapplyannualFee';
      this.labelName = 'label.input.annualfeetransactiondate';
      this.modelName = 'dueDate';
      this.showDateField = true;
      this.showAnnualAmountField = true;
      this.showAmountField = false;
      this.showNoteField = false;
    }
  }

  /** The title comes with the close template (open vs. matured account). */
  protected override closeTitle(): void {
    return;
  }

  protected override onCloseTemplate(data: CloseTemplate): void {
    this.title = data.maturityAmount ? 'label.heading.closerecurringdepositaccount' : 'label.heading.closeopenrecurringdepositaccount';
  }

  protected override onClose(): void {
    this.showPaymentType = true;
  }

  protected override onPrematureClose(): void {
    this.showPaymentType = false;
  }

  protected override onPrematureAmountRequested(): void {
    this.showPaymentType = true;
  }
}
