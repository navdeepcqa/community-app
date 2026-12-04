import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { legacyDate } from '../account-application';
import { DepositApplicationBase, idOrEmpty } from '../deposit-application';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { Params, run } from '../savings-shared';
import { ApplicationTemplate } from '../savings.models';

/** `#/editrecurringdepositaccount/:id` (S7-R037). Port of `views/deposits/recurring/edit_account_application.html` + EditRecurringDepositAccountController. */
@Component({
  selector: 'mifos-v-deposits-recurring-edit-account-application',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-account-application.html',
})
export class EditAccountApplicationComponent extends DepositApplicationBase {
  protected readonly kind = 'recurringdepositaccounts';

  accountId = '';
  clientName?: string;
  groupName?: string;

  ngOnInit(): void {
    this.accountId = this.routeParams()?.['id'] ?? '';
    // the legacy form starts with an empty object here, which is sent as such unless the account has a date
    this.formData.expectedFirstDepositOnDate = {} as unknown as string;
    run(this.deposits.get<ApplicationTemplate>(this.kind, { accountId: this.accountId, template: 'true', associations: 'charges' }), (data) => {
      const f = this.formData;
      this.data = data;
      this.accountCharges(data);
      if (data.clientId) {
        f.clientId = data.clientId;
        this.clientName = data.clientName;
      }
      if (data.groupId) {
        f.groupId = data.groupId;
        this.groupName = data.groupName;
      }
      f.productId = data.depositProductId;
      this.products = data.productOptions ?? [];
      if (data.fieldOfficerId != 0) f.fieldOfficerId = data.fieldOfficerId;
      if (data.timeline) {
        f.submittedOnDate = legacyDate(this.fmt, data.timeline.submittedOnDate);
      }
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      f.nominalAnnualInterestRate = data.nominalAnnualInterestRate;
      f.mandatoryRecommendedDepositAmount = data.mandatoryRecommendedDepositAmount;
      f.depositPeriod = data.depositPeriod;
      f.recurringDepositFrequency = data.recurringDepositFrequency;
      f.lockinPeriodFrequency = data.lockinPeriodFrequency;
      const depositPeriodFrequencyId = idOrEmpty(data.depositPeriodFrequency);
      this.applyInterestTypes(data, false);
      this.setChart(data.accountChart);
      if (data.expectedFirstDepositOnDate) {
        f.expectedFirstDepositOnDate = legacyDate(this.fmt, data.expectedFirstDepositOnDate);
      }
      f.depositPeriodFrequencyId = depositPeriodFrequencyId;
      this.applyDepositTerms(data, false);
      this.applyRecurringFlags(data);
      f.recurringFrequency = data.recurringFrequency;
      f.recurringFrequencyType = data.recurringFrequencyType?.id;
      f.withHoldTax = data.withHoldTax;
    });
  }

  private applyRecurringFlags(data: ApplicationTemplate): void {
    const f = this.formData;
    f.isMandatoryDeposit = data.isMandatoryDeposit;
    f.allowWithdrawal = data.allowWithdrawal;
    f.adjustAdvanceTowardsFuturePayments = data.adjustAdvanceTowardsFuturePayments;
    f.isCalendarInherited = data.isCalendarInherited;
  }

  changeProduct(): void {
    const inparams: Params = { productId: this.formData.productId };
    if (this.formData.clientId) inparams['clientId'] = this.formData.clientId;
    if (this.formData.groupId) inparams['groupId'] = this.formData.groupId;
    run(this.deposits.template<ApplicationTemplate>(this.kind, inparams), (data) => {
      const f = this.formData;
      this.data = data;
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      f.nominalAnnualInterestRate = data.nominalAnnualInterestRate;
      f.mandatoryRecommendedDepositAmount = data.mandatoryRecommendedDepositAmount;
      f.depositPeriod = data.depositPeriod;
      f.recurringDepositFrequency = data.recurringDepositFrequency;
      f.lockinPeriodFrequency = data.lockinPeriodFrequency;
      f.withHoldTax = data.withHoldTax;
      this.applyInterestTypes(data, false);
      this.setChart(data.accountChart);
      f.depositPeriodFrequencyId = idOrEmpty(data.depositPeriodFrequency);
      this.applyDepositTerms(data, false);
      this.applyRecurringFlags(data);
    });
  }

  override addCharge(chargeId: number | undefined): void {
    super.addCharge(chargeId, true);
  }

  submit(): void {
    const f = this.formData;
    if (f.submittedOnDate) f.submittedOnDate = this.fmt.date(f.submittedOnDate);
    if (f.expectedFirstDepositOnDate) f.expectedFirstDepositOnDate = this.fmt.date(f.expectedFirstDepositOnDate);
    this.requestBody(false);
    const body = this.finishBody();
    run(this.deposits.update(this.kind, { accountId: this.accountId }, body), (data) => this.nav.go('/viewrecurringdepositaccount/' + data.savingsId));
  }

  cancel(): void {
    // the legacy controller returned to the savings account view
    this.nav.go('/viewsavingaccount/' + this.accountId);
  }
}
