import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { fieldType } from '../account-application';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { Params, SavingsHttp, run } from '../savings-shared';
import { PaymentType, SavingsCharge, SavingsTransaction, TransactionTemplate } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** The action form (request body); `modelName` picks the date field the action shows. */
interface SavingsActionForm {
  approvedOnDate?: Date | string;
  rejectedOnDate?: Date | string;
  withdrawnOnDate?: Date | string;
  activatedOnDate?: Date | string;
  closedOnDate?: Date | string;
  transactionDate?: Date | string;
  dueDate?: Date | string;
  inactivationOnDate?: Date | string;
  feeOnMonthDayFullDate?: Date | string;
  feeOnMonthDay?: string;
  monthDayFormat?: string;
  amount?: number | string;
  transactionAmount?: number | string;
  note?: string;
  paymentTypeId?: number;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
  withdrawBalance?: boolean;
  postInterestValidationOnClosure?: boolean;
  isPostInterestAsOn?: boolean;
  locale?: string;
  dateFormat?: string;
}

type DateField = 'approvedOnDate' | 'rejectedOnDate' | 'withdrawnOnDate' | 'activatedOnDate' | 'closedOnDate' | 'transactionDate' | 'dueDate' | 'feeOnMonthDayFullDate' | 'amount';

/** An entity datatable that must be filled before the action (entity datatable checks). */
interface EntityDatatableForm {
  registeredTableName: string;
  columnHeaders: { columnName: string; columnDisplayType?: string; isColumnNullable?: boolean; columnValues?: { id: number; value?: string }[] }[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- datatable rows depend on the datatable definition
  data: any[];
  noData?: boolean;
}

interface EntityDatatableCheck {
  entity?: string;
  status?: { value?: string };
  productId?: number;
  datatableName: string;
}

/** Action → [title, date label, date field, show date, show note, permission, entity datatable check status]. */
const SIMPLE: Record<string, [string | undefined, string | undefined, DateField | undefined, boolean, boolean, string, string | undefined]> = {
  approve: ['label.heading.approvesavingaccount', 'label.input.savingaccountapprovedOnDate', 'approvedOnDate', true, true, 'APPROVE_SAVINGSACCOUNT', 'APPROVE'],
  reject: ['label.heading.rejectsavingaccount', 'label.input.rejectedon', 'rejectedOnDate', true, true, 'REJECT_SAVINGSACCOUNT', 'REJECT'],
  withdrawnByApplicant: ['label.heading.withdrawsavingaccount', 'label.input.withdrawnon', 'withdrawnOnDate', true, true, 'WITHDRAW_SAVINGSACCOUNT', undefined],
  undoapproval: ['label.heading.undoapprovesavingaccount', undefined, undefined, false, true, 'APPROVALUNDO_SAVINGSACCOUNT', undefined],
  activate: ['label.heading.activatesavingaccount', 'label.input.activatedon', 'activatedOnDate', true, false, 'ACTIVATE_SAVINGSACCOUNT', 'ACTIVATE'],
};

/**
 * `#/savingaccount/:id/:action` (S7-R021) and `#/savingaccountcharge/:id/:action/:chargeId` (S7-R023). Port of
 * `views/savings/saving_account_actions.html` + SavingAccountActionsController: approve, reject, withdraw, undo
 * approval, activate, deposit, withdrawal, post interest as on, annual fee, close, modify transaction and the account
 * charge actions; entity datatables required by an entity datatable check are filled in extra wizard steps first.
 */
@Component({
  selector: 'mifos-v-savings-saving-account-actions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './saving-account-actions.html',
})
export class SavingAccountActionsComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly http = inject(SavingsHttp);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;
  readonly fieldType = fieldType;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  action = '';
  accountId = '';
  formData: SavingsActionForm = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- datatable values depend on the datatable definition
  entityformData: { datatables: Record<number, { data: Record<string, any>; registeredTableName?: string }> } = { datatables: {} };
  datatables: EntityDatatableForm[] = [];
  submittedDatatables: string[] = [];
  isEntityDatatables = false;
  paymentTypes: PaymentType[] = [];
  title?: string;
  labelName?: string;
  modelName?: DateField;
  taskPermissionName?: string;
  showDateField = false;
  showNoteField = false;
  showAmountField = false;
  showAnnualAmountField = false;
  showAccountNumber = false;
  showDelete = false;
  showPaymentDetails = false;
  isTransaction: boolean | undefined = false;
  transactionAmountField = false;
  paymentDatefield = false;
  inactivateCharge = false;
  waiveCharge = false;
  withdrawBalance = false;
  postInterestValidationOnClosure = false;
  /** Never set by the legacy controller. */
  readonly showwaiveforspecicficduedate = undefined;
  accountnumber?: string;
  accountBalance?: number;
  isCenter = false;
  private p: Record<string, string> = {};
  private submitStatus: ('save' | 'update')[] = [];

  ngOnInit(): void {
    this.p = this.routeParams() ?? {};
    this.action = this.p['action'] || '';
    this.accountId = this.p['id'];
    const chargeParams = { accountId: this.p['id'], resourceType: 'charges', chargeId: this.p['chargeId'] };
    const paymentTypes = () => run(this.api.transactionTemplate<TransactionTemplate>({ savingsId: this.accountId }), (data) => (this.paymentTypes = data.paymentTypeOptions ?? []));
    const simple = SIMPLE[this.action];
    if (simple) {
      [this.title, this.labelName, this.modelName, this.showDateField, this.showNoteField, this.taskPermissionName] = simple;
      if (simple[6]) {
        this.fetchEntities('m_savings_account', simple[6]);
      }
      return;
    }
    switch (this.action) {
      case 'deposit':
      case 'withdrawal':
        paymentTypes();
        this.title = this.action == 'deposit' ? 'label.heading.depositmoneytosavingaccount' : 'label.heading.withdrawmoneyfromsavingaccount';
        this.labelName = 'label.input.transactiondate';
        this.modelName = 'transactionDate';
        this.showDateField = true;
        this.showNoteField = true;
        this.isTransaction = true;
        this.transactionAmountField = true;
        this.showPaymentDetails = false;
        this.taskPermissionName = this.action == 'deposit' ? 'DEPOSIT_SAVINGSACCOUNT' : 'WITHDRAWAL_SAVINGSACCOUNT';
        if (this.action == 'withdrawal') {
          this.fetchEntities('m_savings_account', 'WITHDRAWN');
        }
        break;
      case 'postInterestAsOn':
        run(this.api.transactionTemplate<TransactionTemplate>({ savingsId: this.accountId }), (data) => (this.accountnumber = data.accountNo));
        this.labelName = 'label.input.transactiondate';
        this.modelName = 'transactionDate';
        this.showDateField = true;
        this.showAccountNumber = true;
        this.taskPermissionName = 'POSTINTEREST_SAVINGSACCOUNT';
        break;
      case 'applyAnnualFees':
        run(this.api.get<SavingsCharge>(chargeParams), (data) => {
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
        this.taskPermissionName = 'APPLYANNUALFEE_SAVINGSACCOUNT';
        break;
      case 'close':
        paymentTypes();
        run(this.api.get<{ summary?: { accountBalance?: number } }>({ accountId: this.p['id'], fields: 'summary' }), (accountData) => {
          this.accountBalance = accountData.summary?.accountBalance;
        });
        this.title = 'label.heading.closesavingaccount';
        this.labelName = 'label.input.closedon';
        this.modelName = 'closedOnDate';
        this.showDateField = true;
        this.showNoteField = true;
        this.withdrawBalance = true;
        this.postInterestValidationOnClosure = true;
        this.formData.postInterestValidationOnClosure = true;
        this.taskPermissionName = 'CLOSE_SAVINGSACCOUNT';
        this.fetchEntities('m_savings_account', 'CLOSE');
        break;
      case 'modifytransaction':
        run(this.api.transaction<SavingsTransaction>({ savingsId: this.accountId, transactionId: this.p['transactionId'], template: 'true' }), (data) => {
          this.title = 'label.heading.editsavingaccounttransaction';
          this.labelName = 'label.input.transactiondate';
          this.modelName = 'transactionDate';
          this.formData.transactionDate = new Date(String(data.date)) || new Date();
          this.paymentTypes = data.paymentTypeOptions ?? [];
          this.formData.transactionAmount = data.amount;
          const pd = data.paymentDetailData;
          if (pd) {
            if (pd.paymentType) {
              this.formData.paymentTypeId = pd.paymentType.id;
            }
            this.formData.accountNumber = pd.accountNumber;
            this.formData.checkNumber = pd.checkNumber;
            this.formData.routingCode = pd.routingCode;
            this.formData.receiptNumber = pd.receiptNumber;
            this.formData.bankNumber = pd.bankNumber;
          }
        });
        this.showDateField = true;
        this.showNoteField = false;
        this.isTransaction = true;
        this.transactionAmountField = true;
        this.showPaymentDetails = false;
        this.taskPermissionName = 'ADJUSTTRANSACTION_SAVINGSACCOUNT';
        break;
      case 'editsavingcharge':
        run(this.api.get<SavingsCharge>(chargeParams), (data) => {
          this.formData.amount = data.amount;
          if (data.feeOnMonthDay) {
            this.formData.feeOnMonthDayFullDate = new Date(String(this.fmt.date([2013, ...data.feeOnMonthDay])));
            this.labelName = 'label.heading.savingaccounttransactionDate';
            this.modelName = 'feeOnMonthDayFullDate';
            this.showDateField = true;
            this.showAnnualAmountField = true;
            this.showAmountField = false;
          } else {
            this.labelName = 'label.input.amount';
            this.modelName = 'amount';
            this.showDateField = false;
            this.showAnnualAmountField = false;
            this.showAmountField = true;
          }
        });
        this.taskPermissionName = 'UPDATE_SAVINGSACCOUNTCHARGE';
        break;
      case 'deletesavingcharge':
        this.showDelete = true;
        this.taskPermissionName = 'DELETE_SAVINGSACCOUNTCHARGE';
        break;
      case 'paycharge':
        this.formData.dueDate = new Date();
        run(this.api.get<SavingsCharge>({ ...chargeParams, command: 'paycharge' }), (data) => (this.formData.amount = data.amountOutstanding));
        this.labelName = 'label.input.amount';
        this.showAmountField = true;
        this.paymentDatefield = true;
        this.modelName = 'dueDate';
        this.taskPermissionName = 'PAY_SAVINGSACCOUNTCHARGE';
        this.showNoteField = true;
        break;
      case 'inactivate':
        this.inactivateCharge = true;
        this.taskPermissionName = 'INACTIVATE_SAVINGSACCOUNTCHARGE';
        break;
      case 'waive':
        this.waiveCharge = true;
        this.taskPermissionName = 'WAIVE_SAVINGSACCOUNTCHARGE';
        break;
    }
  }

  /** `fetchEntities` + `RequestEntities`: the datatables an entity datatable check requires for this action and product. */
  private fetchEntities(entity: string, status: string): void {
    run(this.api.get<{ savingsProductId?: number }>({ accountId: this.p['id'], associations: 'all' }), (data) => {
      run(this.lookups.entityDatatableChecks<{ pageItems: EntityDatatableCheck[] }>({ limit: -1 }), (response) => {
        const names = response.pageItems
          .filter((d) => (d.productId ? d.entity == entity && d.status?.value == status && d.productId == data.savingsProductId : d.entity == entity && d.status?.value == status))
          .map((d) => d.datatableName);
        this.datatables = [];
        let k = 0;
        for (const name of names) {
          run(this.lookups.dataTable<EntityDatatableForm>({ datatablename: name, entityId: this.p['id'], genericResultSet: 'true' }), (table) => {
            table.registeredTableName = name;
            if (table.columnHeaders[0]?.columnName == 'id') {
              table.columnHeaders.splice(0, 1);
            }
            const colName = table.columnHeaders[0]?.columnName;
            if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
              table.columnHeaders.splice(0, 1);
              this.isCenter = colName == 'center_id';
            }
            table.noData = table.data.length == 0;
            if (table.noData) {
              this.datatables.push(table);
              const data: Record<string, unknown> = {};
              for (const header of table.columnHeaders) {
                data[header.columnName] = header.columnDisplayType == 'DATETIME' ? {} : '';
              }
              this.entityformData.datatables[k] = { data };
              this.submitStatus[k] = 'save';
              k++;
              this.isEntityDatatables = true;
            }
          });
        }
      });
    });
  }

  /** ng-model write into an entity datatable value (creating `dateType`/`dateTimeType` holders like `$parse` assign). */
  setEntityValue(datatable: EntityDatatableForm, column: string, value: unknown, holder?: 'dateType' | 'dateTimeType', field?: 'date' | 'time'): void {
    const data = this.entityformData.datatables[this.datatables.indexOf(datatable)].data;
    if (!holder) {
      data[column] = value;
      return;
    }
    let cell = data[column] as Record<string, Record<string, unknown>>;
    if (cell === null || typeof cell !== 'object') {
      cell = {};
      data[column] = cell;
    }
    cell[holder] ??= {};
    cell[holder][field!] = value;
  }

  cancel(): void {
    this.nav.go('/viewsavingaccount/' + this.p['id']);
  }

  /** Saves the required entity datatables one after the other, then the action (`submitDatatable`). */
  submitDatatable(): void {
    const count = Object.keys(this.entityformData.datatables).length;
    const step = (cnt: number) => {
      if (cnt >= count) {
        this.submit();
        return;
      }
      const entry = this.entityformData.datatables[cnt];
      entry.registeredTableName = this.datatables[cnt].registeredTableName;
      const params: Params = { datatablename: entry.registeredTableName, entityId: this.p['id'], genericResultSet: 'true' };
      Object.assign(entry.data, { dateFormat: this.fmt.dateFormat, locale: this.fmt.localeCode });
      const url = '/datatables/:datatablename/:entityId/:resourceId';
      const request = this.submitStatus[cnt] == 'save' ? this.http.post(url, params, entry.data) : this.http.put(url, params, entry.data);
      request.subscribe({
        next: () => {
          this.submitStatus[cnt] = 'update';
          this.submittedDatatables.push(this.datatables[cnt].registeredTableName);
          step(cnt + 1);
        },
        // the legacy controller also listed the datatable in `$rootScope.errorDetails` (shown by <mifos-api-validate>)
        error: () => undefined,
      });
    };
    step(0);
  }

  submit(): void {
    const f = this.formData;
    const id = this.p['id'];
    const chargeParams = { accountId: id, resourceType: 'charges', chargeId: this.p['chargeId'] };
    const toAccount = (data: { savingsId?: number }) => this.nav.go('/viewsavingaccount/' + data.savingsId);
    const action = this.action;
    if (action != 'undoapproval') {
      f.locale = this.fmt.localeCode;
      f.dateFormat = this.fmt.dateFormat;
    }
    if (action == 'deposit' || action == 'withdrawal' || action == 'modifytransaction' || action == 'postInterestAsOn') {
      const params: Params = { command: action };
      if (f.transactionDate) {
        f.transactionDate = this.fmt.date(f.transactionDate);
      }
      if (action == 'modifytransaction') {
        params['command'] = 'modify';
        params['transactionId'] = this.p['transactionId'];
      }
      if (action == 'postInterestAsOn') {
        f.isPostInterestAsOn = true;
      }
      params['savingsId'] = this.accountId;
      run(this.api.saveTransaction(params, f), toAccount);
    } else if (action == 'editsavingcharge') {
      if (f.feeOnMonthDayFullDate) {
        const day = this.fmt.date(f.feeOnMonthDayFullDate);
        f.monthDayFormat = 'dd MMM';
        f.feeOnMonthDay = day.substring(0, day.length - 5);
        delete f.feeOnMonthDayFullDate;
      }
      run(this.api.update(chargeParams, f), toAccount);
    } else if (action == 'deletesavingcharge') {
      run(this.api.delete(chargeParams, f), toAccount);
    } else if (action == 'paycharge' || action == 'waive' || action == 'inactivate') {
      if (f.dueDate) {
        f.dueDate = this.fmt.date(f.dueDate);
      } else if (f.inactivationOnDate) {
        f.inactivationOnDate = this.fmt.date(f.inactivationOnDate);
      }
      run(this.api.save({ ...chargeParams, command: action }, f), toAccount);
    } else {
      let params: Params = { command: action, accountId: this.accountId };
      const dateField: Record<string, DateField> = {
        approve: 'approvedOnDate',
        withdrawnByApplicant: 'withdrawnOnDate',
        reject: 'rejectedOnDate',
        activate: 'activatedOnDate',
        close: 'closedOnDate',
      };
      if (action == 'applyAnnualFees') {
        params = { ...chargeParams, command: 'paycharge' };
        if (f.dueDate) {
          f.dueDate = this.fmt.date(f.dueDate);
        }
      } else if (dateField[action]) {
        const key = dateField[action] as Exclude<DateField, 'amount'>;
        if (f[key]) {
          f[key] = this.fmt.date(f[key]);
        }
      }
      run(this.api.save(params, f), toAccount);
    }
  }
}
