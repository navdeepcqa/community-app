import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { DepositApplicationBase } from '../deposit-application';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { EnumOption, Params, run } from '../savings-shared';
import { AccountOption, ApplicationTemplate, formValue } from '../savings.models';

/**
 * `#/newclientfixeddepositaccount/:clientId` (S7-R028). Port of `views/deposits/fixed/newapplication.html` +
 * CreateFixedDepositAccountController: wizard with the product's terms, interest chart, charges, maturity instruction
 * and a review.
 */
@Component({
  selector: 'mifos-v-deposits-fixed-newapplication',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './newapplication.html',
})
export class NewapplicationComponent extends DepositApplicationBase {
  protected readonly kind = 'fixeddepositaccounts';

  clientId?: string;
  groupId?: string;
  centerEntity = false;
  clientName?: string;
  groupName?: string;
  disabled = true;
  date: { submittedOnDate?: Date | string } = { submittedOnDate: new Date() };
  maturityDetails: { maturityInstructionId?: number; onAccountClosure?: EnumOption; transferToSavingsAccount?: AccountOption } = {};
  private inparams: Params = {};

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.clientId = p['clientId'];
    this.groupId = p['groupId'];
    if (p['centerEntity']) {
      this.centerEntity = true;
    }
    if (this.clientId) this.inparams['clientId'] = this.clientId;
    if (this.groupId) this.inparams['groupId'] = this.groupId;
    run(this.deposits.template<ApplicationTemplate>(this.kind, { ...this.inparams }), (data) => {
      this.products = data.productOptions ?? [];
      this.chargeOptions = data.chargeOptions ?? [];
      this.clientName = data.clientName;
      this.groupName = data.groupName;
      this.savingsAccounts = data.savingsAccounts ?? [];
    });
  }

  changeProduct(): void {
    this.inparams['productId'] = this.formData.productId;
    run(this.deposits.template<ApplicationTemplate>(this.kind, { ...this.inparams }), (data) => {
      const f = this.formData;
      this.depositRolloverOptions = data.maturityInstructionOptions ?? [];
      this.savingsAccounts = data.savingsAccounts ?? [];
      this.data = data;
      this.templateCharges(data);
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      f.nominalAnnualInterestRate = data.nominalAnnualInterestRate;
      f.minRequiredOpeningBalance = data.minRequiredOpeningBalance;
      f.lockinPeriodFrequency = data.lockinPeriodFrequency;
      f.withHoldTax = data.withHoldTax;
      this.applyInterestTypes(data, true);
      if (data.interestFreePeriodApplicable) f.interestFreePeriodApplicable = data.interestFreePeriodApplicable;
      if (data.preClosurePenalApplicable) f.preClosurePenalApplicable = data.preClosurePenalApplicable;
      this.disabled = false;
      this.fixedDetails = { ...structuredClone(f), productName: formValue(this.products, f.productId, 'id', 'name') };
      this.setChart(data.accountChart);
      this.applyDepositTerms(data, true);
      f.transferInterestToSavings = 'false';
    });
  }

  changeMaturityInstruction(): void {
    this.maturityDetails.maturityInstructionId = this.formData.maturityInstructionId;
    this.maturityDetails.onAccountClosure = this.depositRolloverOptions.find((item) => item.id == this.formData.maturityInstructionId);
    this.maturityDetails.transferToSavingsAccount = this.savingsAccounts.find((item) => item.id == this.formData.transferToSavingsId);
  }

  submit(): void {
    const f = this.formData;
    f.submittedOnDate = this.fmt.date(this.date.submittedOnDate);
    this.requestBody(true);
    if (this.clientId) f.clientId = this.clientId;
    if (this.groupId) f.groupId = this.groupId;
    const body = this.finishBody();
    run(this.deposits.save(this.kind, {}, body), (data) => this.nav.go('/viewfixeddepositaccount/' + data.savingsId));
  }

  cancel(): void {
    this.cancelTo(this.clientId, this.centerEntity, this.groupId);
  }
}
