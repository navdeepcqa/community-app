import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { ApplicationCharge, chargeRequests, legacyDate, prepareAccountCharges, prepareAddedCharge } from '../account-application';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { Params, run } from '../savings-shared';
import { AccountApplicationForm, ApplicationTemplate, ProductOption, StaffOption } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** `#/editsavingaccount/:id` (S7-R018). Port of `views/savings/edit_saving_account_application.html` + EditSavingAccountController. */
@Component({
  selector: 'mifos-v-savings-edit-saving-account-application',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-saving-account-application.html',
})
export class EditSavingAccountApplicationComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;
  /** The comparator of the legacy `filter:currency.code:strict` (never defined, so a substring match). */
  readonly strict = undefined;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  accountId = '';
  products: ProductOption[] = [];
  fieldOfficers: StaffOption[] = [];
  charges: ApplicationCharge[] = [];
  formData: AccountApplicationForm = {};
  data?: ApplicationTemplate;
  clientName?: string;
  groupName?: string;
  chargeId?: number;
  errorchargeevent = false;
  labelchargeerror?: string;

  ngOnInit(): void {
    this.accountId = this.routeParams()?.['id'] ?? '';
    run(this.api.get<ApplicationTemplate>({ accountId: this.accountId, template: 'true', associations: 'charges', staffInSelectedOfficeOnly: 'true' }), (data) => {
      const f = this.formData;
      this.data = data;
      this.charges = prepareAccountCharges(this.fmt, data.charges || [], true);
      if (data.clientId) {
        f.clientId = data.clientId;
        this.clientName = data.clientName;
      }
      if (data.groupId) {
        f.groupId = data.groupId;
        this.groupName = data.groupName;
      }
      f.productId = data.savingsProductId;
      this.products = data.productOptions ?? [];
      if (data.fieldOfficerId != 0) f.fieldOfficerId = data.fieldOfficerId;
      if (data.timeline) {
        f.submittedOnDate = legacyDate(this.fmt, data.timeline.submittedOnDate);
      }
      f.externalId = data.externalId;
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      this.applyProductTerms(data, true);
    });
  }

  /** The product's terms (`overdraft` = also the overdraft, lien and balance settings, which only the initial load copies). */
  private applyProductTerms(data: ApplicationTemplate, overdraft: boolean): void {
    const f = this.formData;
    f.nominalAnnualInterestRate = data.nominalAnnualInterestRate;
    f.minRequiredOpeningBalance = data.minRequiredOpeningBalance;
    f.lockinPeriodFrequency = data.lockinPeriodFrequency;
    f.withdrawalFeeAmount = data.withdrawalFeeAmount;
    f.withdrawalFeeForTransfers = data.withdrawalFeeForTransfers;
    if (overdraft) {
      f.allowOverdraft = data.allowOverdraft;
      f.overdraftLimit = data.overdraftLimit;
      f.nominalAnnualInterestRateOverdraft = data.nominalAnnualInterestRateOverdraft;
      f.minOverdraftForInterestCalculation = data.minOverdraftForInterestCalculation;
      f.lienAllowed = data.lienAllowed;
      f.maxAllowedLienLimit = data.maxAllowedLienLimit;
      f.enforceMinRequiredBalance = data.enforceMinRequiredBalance;
      f.minRequiredBalance = data.minRequiredBalance;
    }
    f.withHoldTax = data.withHoldTax;
    if (data.interestCompoundingPeriodType) f.interestCompoundingPeriodType = data.interestCompoundingPeriodType.id;
    if (data.interestPostingPeriodType) f.interestPostingPeriodType = data.interestPostingPeriodType.id;
    if (data.interestCalculationType) f.interestCalculationType = data.interestCalculationType.id;
    if (data.interestCalculationDaysInYearType) f.interestCalculationDaysInYearType = data.interestCalculationDaysInYearType.id;
    if (data.lockinPeriodFrequencyType) f.lockinPeriodFrequencyType = data.lockinPeriodFrequencyType.id;
    if (data.withdrawalFeeType) f.withdrawalFeeType = data.withdrawalFeeType.id;
  }

  changeProduct(): void {
    const inparams: Params = { productId: this.formData.productId };
    if (this.formData.clientId) inparams['clientId'] = this.formData.clientId;
    if (this.formData.groupId) inparams['groupId'] = this.formData.groupId;
    run(this.api.template<ApplicationTemplate>(inparams), (data) => {
      this.data = data;
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      this.applyProductTerms(data, false);
    });
  }

  addCharge(chargeId: number | undefined): void {
    this.errorchargeevent = false;
    if (chargeId) {
      run(this.lookups.chargeTemplate<ApplicationCharge>(chargeId), (data) => {
        prepareAddedCharge(this.fmt, data);
        delete data.id;
        this.charges.push(data);
        this.chargeId = undefined;
      });
    } else {
      this.errorchargeevent = true;
      this.labelchargeerror = 'selectcharge';
    }
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  cancel(): void {
    this.nav.go('/viewsavingaccount/' + this.accountId);
  }

  submit(): void {
    const f = this.formData;
    if (f.submittedOnDate) f.submittedOnDate = this.fmt.date(f.submittedOnDate);
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.monthDayFormat = 'dd MMM';
    f.charges = chargeRequests(this.fmt, this.charges, true);
    run(this.api.update({ accountId: this.accountId }, f), (data) => this.nav.go('/viewsavingaccount/' + data.savingsId));
  }
}
