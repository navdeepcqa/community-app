import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, ViewChild, inject, input } from '@angular/core';
import { NgForm } from '@angular/forms';
import { WizardComponent } from '../../../shared/wizard.component';
import {
  ApplicationCharge,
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
import { AccountApplicationForm, ApplicationTemplate, ClientOption, ProductOption, SavingsCharge, StaffOption } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** One GSIM member application (the shared form plus the GSIM flags). */
interface GsimApplication extends AccountApplicationForm {
  isGSIM?: boolean;
  applicationId?: number;
  lastApplication?: boolean;
  isParentAccount?: boolean;
}

type GroupClient = ClientOption & { isSelected?: boolean };

/**
 * `#/new_gsim_application/:groupId` (S7-R009). Port of `views/savings/gsimapplication.html` + CreateGSIMAccountController:
 * one savings application per selected group member, posted together to `/savingsaccounts/gsim` (the first selected
 * member's application is the parent account, the last one is flagged as the last application).
 */
@Component({
  selector: 'mifos-v-savings-gsimapplication',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './gsimapplication.html',
})
export class GsimapplicationComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild(WizardComponent) private wizard?: WizardComponent;
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;
  readonly fieldType = fieldType;
  /** The comparator of the legacy `filter:currency.code:strict` (never defined, so a substring match). */
  readonly strict = undefined;
  /** Not set by the legacy controller. */
  readonly blockUI = undefined;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  products: ProductOption[] = [];
  fieldOfficers: StaffOption[] = [];
  chargeOptions: SavingsCharge[] = [];
  charges: ApplicationCharge[] = [];
  formData: { clientArray?: GsimApplication[] } = {};
  formData1: GsimApplication = { datatables: [] };
  formDat: { datatables: DatatableEntry[] } = { datatables: [] };
  data?: ApplicationTemplate;
  /** The product's datatables; undefined when the product has none (the form then shows Cancel/Save, not Proceed). */
  datatables?: EntityDatatable[] = [];
  date: { submittedOnDate?: Date | string } = { submittedOnDate: new Date() };
  group: { clients?: GroupClient[]; activeClientMembers?: GroupClient[] } = { clients: [] };
  isAllClientSelected = false;
  clientId?: string;
  groupId?: string;
  centerEntity = false;
  clientName?: string;
  groupName?: string;
  chargeId?: number;
  noOfTabs = 1;
  errorchargeevent = false;
  labelchargeerror?: string;
  private inparams: Params = {};
  private readonly applicationId = Math.floor(Math.random() * 9999999999 + 1);

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.clientId = p['clientId'];
    this.groupId = p['groupId'];
    if (p['centerEntity']) {
      this.centerEntity = true;
    }
    if (this.clientId) this.inparams['clientId'] = this.clientId;
    if (this.groupId) this.inparams['groupId'] = this.groupId;
    this.inparams['staffInSelectedOfficeOnly'] = true;
    run(this.lookups.groupWithAssociations<{ activeClientMembers?: GroupClient[] }>(this.groupId ?? '', 'activeClientMembers'), (data) => {
      this.group = data;
      this.group.clients = data.activeClientMembers;
    });
    run(this.api.template<ApplicationTemplate>({ ...this.inparams }), (data) => {
      this.products = data.productOptions ?? [];
      this.chargeOptions = data.chargeOptions ?? [];
      this.clientName = data.clientName;
      this.groupName = data.groupName;
      this.setDatatables(data.datatables);
    });
  }

  private setDatatables(datatables: EntityDatatable[] | undefined): void {
    this.datatables = datatables;
    this.noOfTabs = handleDatatables(datatables, this.fmt.localeCode, this.formData1, this.formDat);
  }

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
  }

  /** `checkerInboxAllCheckBoxesMet`: whether every member is selected. */
  checkerInboxAllCheckBoxesMet(): boolean | undefined {
    const clients = this.group.clients;
    if (clients !== undefined) {
      this.isAllClientSelected = clients.length == clients.filter((c) => c.isSelected).length;
      return this.isAllClientSelected;
    }
    return undefined;
  }

  checkerInboxAllCheckBoxesClicked(): void {
    this.isAllClientSelected = !this.isAllClientSelected;
    for (const client of this.group.clients ?? []) {
      client.isSelected = this.isAllClientSelected;
    }
  }

  changeProduct(): void {
    this.wizard?.removeSteps(1, (this.datatables ?? []).length);
    this.inparams['productId'] = this.formData1.productId;
    run(this.api.template<ApplicationTemplate>({ ...this.inparams }), (data) => {
      const f = this.formData1;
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
      f.enforceMinRequiredBalance = data.enforceMinRequiredBalance;
      f.minRequiredBalance = data.minRequiredBalance;
      f.withHoldTax = data.withHoldTax;
      if (data.interestCompoundingPeriodType) f.interestCompoundingPeriodType = data.interestCompoundingPeriodType.id;
      if (data.interestPostingPeriodType) f.interestPostingPeriodType = data.interestPostingPeriodType.id;
      if (data.interestCalculationType) f.interestCalculationType = data.interestCalculationType.id;
      if (data.interestCalculationDaysInYearType) f.interestCalculationDaysInYearType = data.interestCalculationDaysInYearType.id;
      if (data.lockinPeriodFrequencyType) f.lockinPeriodFrequencyType = data.lockinPeriodFrequencyType.id;
      if (data.withdrawalFeeType) f.withdrawalFeeType = data.withdrawalFeeType.id;
      this.setDatatables(data.datatables);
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
    const f = this.formData1;
    f.submittedOnDate = this.fmt.date(this.date.submittedOnDate);
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.monthDayFormat = 'dd MMM';
    f.charges = chargeRequests(this.fmt, this.charges, true);
    if (this.datatables && this.datatables.length > 0) {
      formatDatatableDates(this.fmt, this.datatables, f, this.formDat);
    } else {
      delete f.datatables;
    }
    const clients = this.group.clients ?? [];
    const applicationCount = clients.filter((c) => c.isSelected).length;
    f.isGSIM = true;
    this.formData.clientArray = [];
    f.groupId = this.groupId;
    f.applicationId = this.applicationId;
    f.lastApplication = true;
    let z = 0;
    for (const client of clients) {
      if (client.isSelected) {
        if (z === 0) {
          f.isParentAccount = true;
        }
        z++;
        const temp: GsimApplication = JSON.parse(JSON.stringify(f));
        temp.clientId = client.id;
        if (z != applicationCount) {
          delete temp.lastApplication;
        }
        this.formData.clientArray.push(temp);
        if (z == 1) {
          delete f.isParentAccount;
        }
      }
    }
    run(this.api.createGsim(this.formData), () => this.nav.go('/viewgroup/' + this.groupId));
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
