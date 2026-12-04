import { Directive, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { NgForm } from '@angular/forms';
import { WizardComponent } from '../../shared/wizard.component';
import {
  ApplicationCharge,
  ApplicationReview,
  ChartSlab,
  InterestRateChart,
  addChartRow,
  chargeRequests,
  chartRequest,
  incentivesDialog,
  legacyDate,
  prepareAccountCharges,
  prepareAddedCharge,
  prepareTemplateCharges,
  removeEmptyValues,
} from './account-application';
import { DepositApi, DepositKind, LookupApi } from './savings.api';
import { EnumOption, Params, SavingsDialogs, run } from './savings-shared';
import { AccountApplicationForm, AccountOption, ApplicationTemplate, ProductOption, SavingsCharge, StaffOption, formValue } from './savings.models';
import { FormatService } from '../../shared/format/format.service';
import { NavigationService } from '../../core/navigation.service';
import { sameValue } from '../../shared/forms';

/** `(_.isNull(x) || _.isUndefined(x)) ? '' : x.id`. */
export function idOrEmpty(option: EnumOption | null | undefined): number | '' {
  return option === null || option === undefined ? '' : (option.id as number);
}

/** The deposit review step: the application review plus deposit names. */
export interface DepositReview extends AccountApplicationForm, ApplicationReview {
  depositPeriodFrequencyIdValue?: unknown;
  depositPeriodTypeValue?: unknown;
  linkAccountName?: unknown;
  recurringFrequencyTypeValue?: unknown;
}

/** Fields only the deposit forms use. */
export interface DepositApplicationForm extends AccountApplicationForm {
  /** Read by the legacy recurring review step (never set). */
  depositPeriodType?: number;
}

/**
 * Shared state and logic of the fixed / recurring deposit application forms (the Create/Edit fixed and recurring deposit controllers):
 * charges, the interest rate chart with its dates and incentives dialog, and the request clean-up.
 */
@Directive()
export abstract class DepositApplicationBase implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild(WizardComponent) protected wizard?: WizardComponent;
  @ViewChild('incentiveDialog') private incentiveDialog?: TemplateRef<unknown>;
  protected readonly deposits = inject(DepositApi);
  protected readonly lookups = inject(LookupApi);
  protected readonly nav = inject(NavigationService);
  protected readonly fmt = inject(FormatService);
  protected readonly dialogs = inject(SavingsDialogs);
  readonly cmp = sameValue;
  readonly formValue = formValue;
  /** The comparator of the legacy `filter:currency.code:strict` (never defined, so a substring match). */
  readonly strict = undefined;

  protected abstract readonly kind: DepositKind;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  products: ProductOption[] = [];
  fieldOfficers: StaffOption[] = [];
  chargeOptions: SavingsCharge[] = [];
  charges: ApplicationCharge[] = [];
  formData: DepositApplicationForm = {};
  data?: ApplicationTemplate;
  chart: InterestRateChart = {};
  fromDate: { date?: Date } = {};
  endDate: { date?: Date } = {};
  chargeId?: number;
  errorchargeevent = false;
  labelchargeerror?: string;
  savingsAccounts: AccountOption[] = [];
  depositRolloverOptions: EnumOption[] = [];
  /** Review values (the legacy fixed deposit view also wrote to an unset `recurringDetails`). */
  fixedDetails: DepositReview = {};
  recurringDetails: DepositReview = {};

  abstract ngOnInit(): void;

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
  }

  /** The account or product chart, with its from/end dates as Date objects. */
  protected setChart(chart: InterestRateChart | undefined): void {
    this.chart = chart ?? {};
    if (this.chart.fromDate) {
      this.fromDate.date = legacyDate(this.fmt, this.chart.fromDate);
    }
    if (this.chart.endDate) {
      this.endDate.date = legacyDate(this.fmt, this.chart.endDate);
    }
  }

  /** Pre-closure penalty and deposit term settings of the product (`interestFree` = also the interest free period). */
  protected applyDepositTerms(data: ApplicationTemplate, interestFree: boolean): void {
    const f = this.formData;
    if (interestFree) {
      f.interestFreePeriodApplicable = data.interestFreePeriodApplicable;
      f.interestFreeFromPeriod = data.interestFreeFromPeriod;
      f.interestFreeToPeriod = data.interestFreeToPeriod;
      f.interestFreePeriodFrequencyTypeId = idOrEmpty(data.interestFreePeriodFrequencyType);
    }
    f.preClosurePenalApplicable = data.preClosurePenalApplicable;
    f.preClosurePenalInterest = data.preClosurePenalInterest;
    f.preClosurePenalInterestOnTypeId = idOrEmpty(data.preClosurePenalInterestOnType);
    f.minDepositTerm = data.minDepositTerm;
    f.maxDepositTerm = data.maxDepositTerm;
    f.minDepositTermTypeId = idOrEmpty(data.minDepositTermType);
    f.maxDepositTermTypeId = idOrEmpty(data.maxDepositTermType);
    f.inMultiplesOfDepositTerm = data.inMultiplesOfDepositTerm;
    f.inMultiplesOfDepositTermTypeId = idOrEmpty(data.inMultiplesOfDepositTermType);
  }

  /** The interest settings every product template carries. */
  protected applyInterestTypes(data: ApplicationTemplate, withdrawalFeeType: boolean): void {
    const f = this.formData;
    if (data.interestCompoundingPeriodType) f.interestCompoundingPeriodType = data.interestCompoundingPeriodType.id;
    if (data.interestPostingPeriodType) f.interestPostingPeriodType = data.interestPostingPeriodType.id;
    if (data.interestCalculationType) f.interestCalculationType = data.interestCalculationType.id;
    if (data.interestCalculationDaysInYearType) f.interestCalculationDaysInYearType = data.interestCalculationDaysInYearType.id;
    if (data.lockinPeriodFrequencyType) f.lockinPeriodFrequencyType = data.lockinPeriodFrequencyType.id;
    if (withdrawalFeeType && data.withdrawalFeeType) f.withdrawalFeeType = data.withdrawalFeeType.id;
  }

  protected templateCharges(data: ApplicationTemplate): void {
    this.charges = prepareTemplateCharges(this.fmt, data.charges);
  }

  protected accountCharges(data: ApplicationTemplate): void {
    this.charges = prepareAccountCharges(this.fmt, data.charges || [], false);
  }

  /** `deleteId`: the edit forms drop the charge definition id. */
  addCharge(chargeId: number | undefined, deleteId = false): void {
    this.errorchargeevent = false;
    if (chargeId) {
      run(this.lookups.chargeTemplate<ApplicationCharge>(chargeId), (data) => {
        prepareAddedCharge(this.fmt, data);
        if (deleteId) {
          delete data.id;
        }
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

  addNewRow(): void {
    addChartRow(this.chart);
  }

  removeRow(index: number): void {
    this.chart.chartSlabs?.splice(index, 1);
  }

  incentives(index: number): void {
    const chartSlab: ChartSlab | undefined = this.chart.chartSlabs?.[index];
    if (chartSlab) {
      this.dialogs.open(this.incentiveDialog, (dialog) => incentivesDialog(this.chart, chartSlab, () => dialog.dismiss('cancel')));
    }
  }

  /** Locale, formats, charges (`weekly`: weekly fees carry a due date and interval) and the chart; empty values removed. */
  protected requestBody(weekly: boolean, keep: string[] = []): DepositApplicationForm {
    const f = this.formData;
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.monthDayFormat = 'dd MMM';
    f.charges = chargeRequests(this.fmt, this.charges, weekly);
    return f;
  }

  protected finishBody(keep: string[] = []): DepositApplicationForm {
    this.formData.charts = [chartRequest(this.fmt, this.chart, this.fromDate.date, this.endDate.date)];
    return removeEmptyValues(this.formData, keep);
  }

  /** Back to the client, center or group of a new application. */
  protected cancelTo(clientId: string | undefined, centerEntity: boolean, groupId: string | undefined): void {
    if (clientId) {
      this.nav.go('/viewclient/' + clientId);
    } else if (centerEntity) {
      this.nav.go('/viewcenter/' + groupId);
    } else {
      this.nav.go('/viewgroup/' + groupId);
    }
  }

  protected templateParams(base: Params): Params {
    return { ...base };
  }
}
