import { Directive, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { Observable } from 'rxjs';
import { ChartSlab, InterestRateChart, incentivesDialog } from './account-application';
import { LookupApi, SavingsApi, TransfersApi } from './savings.api';
import { EnumOption, Page, Paginator, SavingsDialogs, run } from './savings-shared';
import { AccountOption, Currency, FineractDate, SavingsCharge, SavingsTransaction, StandingInstruction, Timeline } from './savings.models';
import { FormatService } from '../../shared/format/format.service';
import { NavigationService } from '../../core/navigation.service';
import { sameValue } from '../../shared/forms';

/** `/savingsaccounts/:id?associations=all` (and the fixed / recurring deposit equivalents). */
export interface AccountDetails {
  id?: number;
  accountNo?: string;
  externalId?: string;
  clientId?: number;
  clientName?: string;
  groupId?: number;
  groupName?: string;
  savingsProductId?: number;
  savingsProductName?: string;
  depositProductId?: number;
  depositProductName?: string;
  fieldOfficerId?: number;
  fieldOfficerName?: string;
  staffId?: number;
  status?: EnumOption & { submittedAndPendingApproval?: boolean; approved?: boolean; rejected?: boolean; active?: boolean; closed?: boolean; matured?: boolean; prematureClosed?: boolean };
  subStatus?: EnumOption;
  timeline?: Timeline;
  currency?: Currency;
  summary?: {
    accountBalance?: number;
    availableBalance?: number;
    totalDeposits?: number;
    totalWithdrawals?: number;
    totalWithdrawalFees?: number;
    totalAnnualFees?: number;
    totalInterestEarned?: number;
    totalInterestPosted?: number;
    totalOverdraftInterestDerived?: number;
    interestNotPosted?: number;
    earnedInterestNotPosted?: number;
    lastInterestCalculationDate?: FineractDate;
    totalPenaltyCharges?: number;
    totalFeeCharge?: number;
  };
  availableBalance?: number;
  nominalAnnualInterestRate?: number;
  interestCompoundingPeriodType?: EnumOption;
  interestPostingPeriodType?: EnumOption;
  interestCalculationType?: EnumOption;
  interestCalculationDaysInYearType?: EnumOption;
  minRequiredOpeningBalance?: number;
  minRequiredBalance?: number;
  enforceMinRequiredBalance?: boolean;
  minBalanceForInterestCalculation?: number;
  allowOverdraft?: boolean;
  overdraftLimit?: number;
  minOverdraftForInterestCalculation?: number;
  lienAllowed?: boolean;
  maxAllowedLienLimit?: number;
  withHoldTax?: boolean;
  taxGroup?: { id?: number; name?: string };
  onHoldFunds?: number;
  savingsAmountOnHold?: number;
  reasonForBlock?: string;
  lastActiveTransactionDate?: FineractDate;
  daysToInactive?: number;
  daysToDormancy?: number;
  daysToEscheat?: number;
  annualFee?: { amount?: number; feeOnMonthDay?: number[]; currency?: Currency };
  withdrawalFee?: { amount?: number; currency?: Currency };
  transactions?: (SavingsTransaction & { isReversal?: boolean })[];
  charges?: SavingsCharge[];
  // deposits
  accountChart?: InterestRateChart;
  depositAmount?: number;
  maturityAmount?: number;
  maturityDate?: FineractDate;
  depositPeriod?: number;
  depositPeriodFrequency?: EnumOption;
  onAccountClosure?: EnumOption;
  transferToSavingsAccount?: AccountOption;
  preClosurePenalApplicable?: boolean;
  preClosurePenalInterest?: number;
  preClosurePenalInterestOnType?: EnumOption;
  mandatoryRecommendedDepositAmount?: number;
  recurringFrequency?: number;
  recurringFrequencyType?: EnumOption;
  expectedFirstDepositOnDate?: FineractDate;
  allowWithdrawal?: boolean;
  totalOverdueAmount?: number;
  noOfOverdueInstallments?: number;
}

/** `/datatables/:name/:entityId?genericResultSet=true`. */
export interface DatatableDetails {
  columnHeaders: { columnName: string; columnCode?: string; columnValues?: { id: number; value: string }[] }[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- datatable cell values depend on the datatable definition
  data: { row: any[] }[];
  isData?: boolean;
  isMultirow?: boolean;
}

export interface ActionButton {
  name: string;
  icon?: string;
  taskPermissionName?: string;
}

export interface AccountButtons {
  singlebuttons: ActionButton[];
  options?: ActionButton[];
}

/**
 * What the savings, fixed deposit and recurring deposit account views share (View*DetailsController): the account's
 * standing instructions (14 per page, delete dialog), its datatables tab, the transactions tab helpers and the commands
 * that reload the view.
 */
@Directive()
export abstract class AccountDetailsBase implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild('deleteInstructionDialog') private deleteInstructionDialog?: TemplateRef<unknown>;
  @ViewChild('incentiveDialog') private incentiveDialog?: TemplateRef<unknown>;

  protected readonly savings = inject(SavingsApi);
  protected readonly lookups = inject(LookupApi);
  protected readonly transfers = inject(TransfersApi);
  protected readonly nav = inject(NavigationService);
  protected readonly fmt = inject(FormatService);
  protected readonly dialogs = inject(SavingsDialogs);
  readonly cmp = sameValue;

  savingaccountdetails?: AccountDetails;
  buttons?: AccountButtons;
  status?: string;
  choice = false;
  chargeAction = false;
  charges: SavingsCharge[] = [];
  chargeTableShow = false;
  annualChargeId?: number;
  standinginstruction?: StandingInstruction;
  instructions?: Paginator<StandingInstruction>;
  displayResults = false;
  isCollapsed = true;
  savingdatatables: { registeredTableName: string }[] = [];
  datatabledetails?: DatatableDetails;
  singleRow: { key: string; value: unknown }[] = [];
  transactionSort: { column: string; descending: boolean; ascending?: boolean } = { column: 'date', descending: true };
  protected accountId = '';

  /** GET of the account with all associations. */
  protected abstract loadAccount(id: string): Observable<AccountDetails>;
  /** The view's own handling of the loaded account (buttons, flags). */
  protected abstract onAccount(data: AccountDetails): void;

  ngOnInit(): void {
    this.accountId = this.routeParams()?.['id'] ?? '';
    run(this.loadAccount(this.accountId), (data) => {
      this.savingaccountdetails = data;
      this.onAccount(data);
      run(this.transfers.standingInstructionTemplate<StandingInstruction>({ fromClientId: data.clientId, fromAccountType: 2, fromAccountId: this.accountId }), (response) => {
        this.standinginstruction = response;
        this.searchTransaction();
      });
    });
    run(this.lookups.dataTables<{ registeredTableName: string }[]>('m_savings_account'), (data) => (this.savingdatatables = data));
  }

  /** Common account flags: status, `choice`, charge actions and the charges tab. */
  protected readStatus(data: AccountDetails): void {
    this.status = data.status?.value;
    if (this.status == 'Submitted and pending approval' || this.status == 'Active' || this.status == 'Approved') {
      this.choice = true;
    }
    this.chargeAction = data.status?.value == 'Submitted and pending approval';
    if (data.charges) {
      this.charges = data.charges;
      this.chargeTableShow = true;
    } else {
      this.chargeTableShow = false;
    }
  }

  /** `withHoldTax` enable/disable option when the account has a tax group. */
  protected withHoldTaxOption(data: AccountDetails): ActionButton | undefined {
    if (!data.taxGroup) {
      return undefined;
    }
    return { name: data.withHoldTax ? 'button.disableWithHoldTax' : 'button.enableWithHoldTax', taskPermissionName: 'UPDATEWITHHOLDTAX_SAVINGSACCOUNT' };
  }

  /** The transactions' `date` arrays as Date objects, for sorting. */
  convertDateArrayToObject(dateFieldName: 'date'): void {
    for (const t of this.savingaccountdetails?.transactions ?? []) {
      (t as unknown as Record<string, unknown>)[dateFieldName] = new Date(String(t.date));
    }
  }

  changeTransactionSort(column: string): void {
    const sort = this.transactionSort;
    if (sort.column == column) {
      sort.descending = !sort.descending;
    } else {
      sort.column = column;
      sort.descending = true;
    }
  }

  searchTransaction(): void {
    this.displayResults = true;
    this.instructions = new Paginator<StandingInstruction>((offset, limit, done) => {
      const params = {
        offset,
        limit,
        locale: this.fmt.localeCode,
        fromAccountId: this.accountId,
        fromAccountType: 2,
        clientId: this.savingaccountdetails?.clientId,
        clientName: this.savingaccountdetails?.clientName,
        dateFormat: this.fmt.dateFormat,
      };
      this.transfers.standingInstruction<Page<StandingInstruction>>(params).subscribe({ next: done, error: () => undefined });
    }, 14);
    this.isCollapsed = false;
  }

  deletestandinginstruction(id: number | undefined): void {
    this.dialogs.open(this.deleteInstructionDialog, (dialog) => ({
      delete: () =>
        run(this.transfers.cancelStandingInstruction(id ?? ''), () => {
          this.searchTransaction();
          dialog.close('delete');
        }),
      cancel: () => dialog.dismiss('cancel'),
    }));
  }

  /** Read-only incentives of a chart slab (deposit views). */
  incentives(index: number): void {
    const chartSlab: ChartSlab | undefined = this.savingaccountdetails?.accountChart?.chartSlabs?.[index];
    if (chartSlab) {
      this.dialogs.open(this.incentiveDialog, (dialog) => incentivesDialog({}, chartSlab, () => dialog.dismiss('cancel')));
    }
  }

  dataTableChange(datatable: { registeredTableName: string }): void {
    run(this.lookups.dataTable<DatatableDetails>({ datatablename: datatable.registeredTableName, entityId: this.accountId, genericResultSet: 'true' }), (data) => {
      this.datatabledetails = data;
      data.isData = data.data.length > 0;
      data.isMultirow = data.columnHeaders[0]?.columnName == 'id';
      this.onDatatable(data);
      this.singleRow = [];
      data.columnHeaders.forEach((header, i) => {
        if (header.columnCode) {
          for (const value of header.columnValues ?? []) {
            for (const entry of data.data) {
              if (entry.row[i] == value.id) {
                entry.row[i] = value.value;
              }
            }
          }
        }
      });
      if (data.isData && !data.isMultirow) {
        data.columnHeaders.forEach((header, i) => this.singleRow.push({ key: header.columnName, value: data.data[0].row[i] }));
      }
    });
  }

  /** Hook for the view's datatable flags. */
  protected onDatatable(_data: DatatableDetails): void {
    return;
  }

  viewDataTable(registeredTableName: string, data: { row: unknown[] }): void {
    if (this.datatabledetails?.isMultirow) {
      this.nav.go('/viewdatatableentry/' + registeredTableName + '/' + this.savingaccountdetails?.id + '/' + data.row[0]);
    } else {
      this.nav.go('/viewsingledatatableentry/' + registeredTableName + '/' + this.savingaccountdetails?.id);
    }
  }

  deleteAll(apptableName: string, entityId: number): void {
    run(this.lookups.deleteDataTableEntry({ datatablename: apptableName, entityId, genericResultSet: 'true' }), () => this.nav.reload());
  }

  /** `updateWithHoldTax` then reload. */
  protected setWithHoldTax(accountId: number, withHoldTax: boolean): void {
    run(this.savings.update({ accountId, command: 'updateWithHoldTax' }, { withHoldTax }), () => this.nav.reload());
  }
}
