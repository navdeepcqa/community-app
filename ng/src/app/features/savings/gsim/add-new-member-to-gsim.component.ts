import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { ApplicationCharge, chargeRequests, legacyDate, prepareAccountCharges } from '../account-application';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { run } from '../savings-shared';
import { AccountApplicationForm, ApplicationTemplate, ClientOption, GsimAccount, ProductOption, StaffOption } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

type GroupClient = ClientOption & { isSelected?: boolean };

/**
 * `#/addnewmember/:groupId/:parentGSIMAccounNo/:gsimChildAccountId` (S7-R020). Port of
 * `views/savings/add_new_member_to_gsim.html` + AddNewMemberToGSIMController: the GSIM member application form plus the
 * group members who have no GSIM account yet (compared position by position with the child accounts, as the legacy
 * controller did).
 */
@Component({
  selector: 'mifos-v-savings-add-new-member-to-gsim',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './add-new-member-to-gsim.html',
})
export class AddNewMemberToGsimComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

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
  clientsNotPresentInGSIM: GroupClient[] = [];
  isAllClientSelected = false;
  private groupId = '';
  private gsimAccountNo = '';

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.accountId = p['gsimChildAccountId'] ?? '';
    this.groupId = p['groupId'];
    this.gsimAccountNo = p['parentGSIMAccounNo'];
    run(this.api.get<ApplicationTemplate>({ accountId: this.accountId, template: 'true', associations: 'charges', staffInSelectedOfficeOnly: 'true' }), (data) => {
      const f = this.formData;
      this.data = data;
      this.charges = prepareAccountCharges(this.fmt, data.charges || [], false);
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
    });
    run(this.lookups.groupWithAssociations<{ activeClientMembers?: GroupClient[] }>(this.groupId, 'activeClientMembers'), (group) => {
      const clients = group.activeClientMembers ?? [];
      run(this.lookups.gsimAccounts<GsimAccount[]>({ groupId: this.groupId, parentGSIMAccountNo: this.gsimAccountNo }), (accounts) => {
        const children = accounts[0]?.childGSIMAccounts ?? [];
        clients.forEach((client, i) => {
          const child = children[i];
          if (child == null || child.clientId != client.id) {
            this.clientsNotPresentInGSIM.push(client);
          }
        });
      });
    });
  }

  checkerInboxAllCheckBoxesMet(): boolean {
    this.isAllClientSelected = this.clientsNotPresentInGSIM.length == this.clientsNotPresentInGSIM.filter((c) => c.isSelected).length;
    return this.isAllClientSelected;
  }

  checkerInboxAllCheckBoxesClicked(): void {
    this.isAllClientSelected = !this.isAllClientSelected;
    for (const client of this.clientsNotPresentInGSIM) {
      client.isSelected = this.isAllClientSelected;
    }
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
    f.charges = chargeRequests(this.fmt, this.charges, false);
    run(this.api.update({ accountId: this.accountId }, f), (data) => this.nav.go('/viewsavingaccount/' + data.savingsId));
  }
}
