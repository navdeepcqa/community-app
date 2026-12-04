import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, ViewChild, inject, input } from '@angular/core';
import { NgForm } from '@angular/forms';
import { WizardComponent } from '../../../shared/wizard.component';
import {
  ApplicationCharge,
  ApplicationReview,
  DatatableEntry,
  EntityDatatable,
  chargeRequests,
  fieldType,
  formatDatatableDates,
  handleDatatables,
  prepareAddedCharge,
  prepareTemplateCharges,
} from '../account-application';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { Params, run } from '../savings-shared';
import { AccountApplicationForm, ApplicationTemplate, ProductOption, SavingsCharge, StaffOption, formValue } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/**
 * `#/new_client_saving_application/:clientId` (S7-R008), `#/new_group_saving_application/:groupId[/:centerEntity]`
 * (S7-R010/R011) and `#/new_jlg_saving_application/:groupId/:clientId` (S7-R012). Port of
 * `views/savings/new_saving_account_application.html` + CreateSavingAccountController: wizard with details, terms,
 * charges, one step per entity datatable and a review; the product template fills the terms and charges.
 */
@Component({
  selector: 'mifos-v-savings-new-saving-account-application',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './new-saving-account-application.html',
})
export class NewSavingAccountApplicationComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild(WizardComponent) private wizard?: WizardComponent;
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;
  readonly formValue = formValue;
  readonly fieldType = fieldType;
  /** The comparator of the legacy `filter:currency.code:strict` (never defined, so a substring match). */
  readonly strict = undefined;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  products: ProductOption[] = [];
  fieldOfficers: StaffOption[] = [];
  chargeOptions: SavingsCharge[] = [];
  charges: ApplicationCharge[] = [];
  formData: AccountApplicationForm = { datatables: [] };
  formDat: { datatables: DatatableEntry[] } = { datatables: [] };
  savingdetails: AccountApplicationForm & ApplicationReview = {};
  data?: ApplicationTemplate;
  datatables: EntityDatatable[] = [];
  date: { submittedOnDate?: Date | string } = { submittedOnDate: new Date() };
  clientId?: string;
  groupId?: string;
  centerEntity = false;
  clientName?: string;
  groupName?: string;
  chargeId?: number;
  disabled = true;
  noOfTabs = 1;
  errorchargeevent = false;
  labelchargeerror?: string;
  private inparams: Params = {};

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.clientId = p['clientId'];
    this.groupId = p['groupId'];
    if (p['centerEntity']) {
      this.centerEntity = true;
    }
    if (this.clientId) {
      this.inparams['clientId'] = this.clientId;
    }
    if (this.groupId) {
      this.inparams['groupId'] = this.groupId;
    }
    this.inparams['staffInSelectedOfficeOnly'] = true;
    run(this.api.template<ApplicationTemplate>({ ...this.inparams }), (data) => {
      this.products = data.productOptions ?? [];
      this.chargeOptions = data.chargeOptions ?? [];
      this.clientName = data.clientName;
      this.groupName = data.groupName;
    });
  }

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
  }

  changeProduct(): void {
    this.inparams['productId'] = this.formData.productId;
    run(this.api.template<ApplicationTemplate>({ ...this.inparams }), (data) => {
      const f = this.formData;
      this.data = data;
      this.charges = prepareTemplateCharges(this.fmt, data.charges);
      this.fieldOfficers = data.fieldOfficerOptions ?? [];
      f.nominalAnnualInterestRate = data.nominalAnnualInterestRate;
      f.minRequiredOpeningBalance = data.minRequiredOpeningBalance;
      f.lockinPeriodFrequency = data.lockinPeriodFrequency;
      f.withdrawalFeeAmount = data.withdrawalFeeAmount;
      f.withdrawalFeeForTransfers = data.withdrawalFeeForTransfers;
      f.allowOverdraft = data.allowOverdraft;
      f.overdraftLimit = data.overdraftLimit;
      f.nominalAnnualInterestRateOverdraft = data.nominalAnnualInterestRateOverdraft;
      f.minOverdraftForInterestCalculation = data.minOverdraftForInterestCalculation;
      f.lienAllowed = data.lienAllowed;
      f.maxAllowedLienLimit = data.maxAllowedLienLimit;
      f.enforceMinRequiredBalance = data.enforceMinRequiredBalance;
      f.minRequiredBalance = data.minRequiredBalance;
      f.withHoldTax = data.withHoldTax;
      if (data.interestCompoundingPeriodType) f.interestCompoundingPeriodType = data.interestCompoundingPeriodType.id;
      if (data.interestPostingPeriodType) f.interestPostingPeriodType = data.interestPostingPeriodType.id;
      if (data.interestCalculationType) f.interestCalculationType = data.interestCalculationType.id;
      if (data.interestCalculationDaysInYearType) f.interestCalculationDaysInYearType = data.interestCalculationDaysInYearType.id;
      if (data.lockinPeriodFrequencyType) f.lockinPeriodFrequencyType = data.lockinPeriodFrequencyType.id;
      if (data.withdrawalFeeType) f.withdrawalFeeType = data.withdrawalFeeType.id;
      this.datatables = data.datatables ?? [];
      this.noOfTabs = handleDatatables(data.datatables, this.fmt.localeCode, this.formData, this.formDat);
      this.disabled = false;
      this.savingdetails = {
        ...structuredClone(this.formData),
        productName: formValue(this.products, f.productId, 'id', 'name'),
        interestCompoundingPeriodTypeValue: formValue(data.interestCompoundingPeriodTypeOptions, f.interestCompoundingPeriodType),
        interestPostingPeriodTypeValue: formValue(data.interestPostingPeriodTypeOptions, f.interestPostingPeriodType),
        interestCalculationTypeValue: formValue(data.interestCalculationTypeOptions, f.interestCalculationType),
        interestCalculationDaysInYearTypeValue: formValue(data.interestCalculationDaysInYearTypeOptions, f.interestCalculationDaysInYearType),
      };
    });
  }

  addCharge(chargeId: number | undefined): void {
    this.errorchargeevent = false;
    if (chargeId) {
      run(this.lookups.chargeTemplate<ApplicationCharge>(chargeId), (data) => {
        this.charges.push(prepareAddedCharge(this.fmt, data));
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

  submit(): void {
    const f = this.formData;
    f.submittedOnDate = this.fmt.date(this.date.submittedOnDate);
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.monthDayFormat = 'dd MMM';
    f.charges = [];
    if (this.clientId) f.clientId = this.clientId;
    if (this.groupId) f.groupId = this.groupId;
    f.charges = chargeRequests(this.fmt, this.charges, true);
    if (this.datatables.length > 0) {
      formatDatatableDates(this.fmt, this.datatables, f, this.formDat);
    } else {
      delete f.datatables;
    }
    run(this.api.save({}, f), (data) => this.nav.go('/viewsavingaccount/' + data.savingsId));
  }

  cancel(): void {
    if (this.clientId) {
      this.nav.go('/viewclient/' + this.clientId);
    } else if (this.centerEntity) {
      this.nav.go('/viewcenter/' + this.groupId);
    } else {
      this.nav.go('/viewgroup/' + this.groupId);
    }
  }
}
