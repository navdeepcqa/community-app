import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, inject } from '@angular/core';
import { DepositApplicationBase, idOrEmpty } from '../deposit-application';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { Params, SavingsHttp, run } from '../savings-shared';
import { ApplicationTemplate } from '../savings.models';
import { legacyDate } from '../account-application';

/** `#/editfixeddepositaccount/:id` (S7-R030). Port of `views/deposits/fixed/edit_account_application.html` + EditDepositAccountController. */
@Component({
  selector: 'mifos-v-deposits-fixed-edit-account-application',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-account-application.html',
})
export class EditAccountApplicationComponent extends DepositApplicationBase {
  protected readonly kind = 'fixeddepositaccounts';
  private readonly http = inject(SavingsHttp);

  accountId = '';
  clientName?: string;
  groupName?: string;
  linkAccountId?: number;

  ngOnInit(): void {
    this.accountId = this.routeParams()?.['id'] ?? '';
    run(this.deposits.get<ApplicationTemplate & { onAccountClosure?: { id?: number }; transferToSavingsId?: number }>(this.kind, { accountId: this.accountId, template: 'true', associations: 'charges, linkedAccount' }), (data) => {
      const f = this.formData;
      this.data = data;
      this.accountCharges(data);
      const inparams: Params = {};
      if (data.clientId) {
        f.clientId = data.clientId;
        this.clientName = data.clientName;
        inparams['clientId'] = data.clientId;
      }
      if (data.groupId) {
        f.groupId = data.groupId;
        this.groupName = data.groupName;
        inparams['groupId'] = data.groupId;
      }
      f.productId = data.depositProductId;
      inparams['productId'] = f.productId;
      run(this.deposits.template<ApplicationTemplate>(this.kind, inparams), (template) => (this.depositRolloverOptions = template.maturityInstructionOptions ?? []));
      this.products = data.productOptions ?? [];
      this.savingsAccounts = data.savingsAccounts ?? [];
      if (data.linkedAccount) {
        f.linkAccountId = data.linkedAccount.id;
      }
      if (data.fieldOfficerId != 0) f.fieldOfficerId = data.fieldOfficerId;
      if (data.timeline) {
        f.submittedOnDate = legacyDate(this.fmt, data.timeline.submittedOnDate);
      }
      f.externalId = data.externalId;
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      f.nominalAnnualInterestRate = data.nominalAnnualInterestRate;
      f.depositAmount = data.depositAmount;
      f.depositPeriod = data.depositPeriod;
      f.lockinPeriodFrequency = data.lockinPeriodFrequency;
      f.withHoldTax = data.withHoldTax;
      if (!data.onAccountClosure) {
        // The legacy controller read `data.onAccountClosure.id` here and stopped with a TypeError for accounts without a
        // maturity instruction, so nothing below was filled in (interest types, chart, deposit terms); kept for parity.
        return;
      }
      f.maturityInstructionId = data.onAccountClosure.id;
      f.transferToSavingsId = data.transferToSavingsId;
      this.applyInterestTypes(data, false);
      this.setChart(data.accountChart);
      f.depositPeriodFrequencyId = idOrEmpty(data.depositPeriodFrequency);
      this.applyDepositTerms(data, true);
      f.transferInterestToSavings = data.transferInterestToSavings ? 'true' : 'false';
    });
  }

  /** The legacy controller read the savings product template here (not the fixed deposit one). */
  changeProduct(): void {
    const inparams: Params = { productId: this.formData.productId };
    if (this.formData.clientId) inparams['clientId'] = this.formData.clientId;
    if (this.formData.groupId) inparams['groupId'] = this.formData.groupId;
    run(this.http.get<ApplicationTemplate & { linkAccountId?: number }>('/savingsaccounts/template', inparams), (data) => {
      const f = this.formData;
      this.data = data;
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      f.nominalAnnualInterestRate = data.nominalAnnualInterestRate;
      f.depositAmount = data.depositAmount;
      f.depositPeriod = data.depositPeriod;
      f.lockinPeriodFrequency = data.lockinPeriodFrequency;
      f.withHoldTax = data.withHoldTax;
      this.applyInterestTypes(data, false);
      this.chart = data.accountChart as typeof this.chart;
      this.setChart(this.chart);
      f.depositPeriodFrequencyId = idOrEmpty(data.depositPeriodFrequency);
      this.applyDepositTerms(data, true);
      this.linkAccountId = data.linkAccountId;
    });
  }

  changeMaturityInstruction(): void {
    this.formData.transferToSavingsId = null;
  }

  override addCharge(chargeId: number | undefined): void {
    super.addCharge(chargeId, true);
  }

  submit(): void {
    const f = this.formData;
    if (f.submittedOnDate) f.submittedOnDate = this.fmt.date(f.submittedOnDate);
    this.requestBody(false);
    const body = this.finishBody(['linkAccountId']);
    run(this.deposits.update(this.kind, { accountId: this.accountId }, body), (data) => this.nav.go('/viewfixeddepositaccount/' + data.savingsId));
  }

  cancel(): void {
    // the legacy controller returned to the savings account view
    this.nav.go('/viewsavingaccount/' + this.accountId);
  }
}
