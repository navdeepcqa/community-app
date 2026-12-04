import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { Params, run } from '../savings-shared';
import { GsimAccount, PaymentType, SavingsCharge, SavingsTransaction, TransactionTemplate } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

interface GsimActionForm {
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
  voucherNumber?: string;
  paymentDescription?: string;
  withdrawBalance?: boolean;
  postInterestValidationOnClosure?: boolean;
  isPostInterestAsOn?: boolean;
  savingsArray?: GsimDepositRequest[];
  childAccounts?: number[];
  locale?: string;
  dateFormat?: string;
}

type DateField = 'approvedOnDate' | 'rejectedOnDate' | 'withdrawnOnDate' | 'activatedOnDate' | 'closedOnDate' | 'transactionDate' | 'dueDate' | 'feeOnMonthDayFullDate' | 'amount';

/** One child account row of the GSIM deposit table. */
interface GsimDepositRow {
  childAccountId: number;
  accountNo?: string;
  accountBalance?: number;
  transactionAmount?: number | string;
  voucherNumber?: string;
  paymentDescription?: string;
  paymentTypeId?: number;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
}

interface GsimDepositRequest {
  locale: string;
  dateFormat: string;
  transactionDate: string;
  transactionAmount?: number | string;
  childAccountId: number;
  voucherNumber?: string;
  paymentDescription?: string;
  paymentTypeId?: number;
}

/** Action → [title, date label, date field, show date, show note, permission]. */
const SIMPLE: Record<string, [string, string | undefined, DateField | undefined, boolean, boolean, string]> = {
  approve: ['label.heading.approvesavingaccount', 'label.input.savingaccountapprovedOnDate', 'approvedOnDate', true, true, 'APPROVE_SAVINGSACCOUNT'],
  reject: ['label.heading.rejectsavingaccount', 'label.input.rejectedon', 'rejectedOnDate', true, true, 'REJECT_SAVINGSACCOUNT'],
  withdrawnByApplicant: ['label.heading.withdrawsavingaccount', 'label.input.withdrawnon', 'withdrawnOnDate', true, true, 'WITHDRAW_SAVINGSACCOUNT'],
  undoapproval: ['label.heading.undoapprovesavingaccount', undefined, undefined, false, true, 'APPROVALUNDO_SAVINGSACCOUNT'],
  activate: ['label.heading.activatesavingaccount', 'label.input.activatedon', 'activatedOnDate', true, false, 'ACTIVATE_SAVINGSACCOUNT'],
};

/**
 * `#/gsimaccount/:parentId/:childId/:action/:groupId/:gsimAccountNumber` (S7-R022). Port of
 * `views/savings/gsim_account_actions.html` + GSIMAccountActionsController: the GSIM commands (approve, reject, undo
 * approval, activate, close through `/savingsaccounts/gsimcommands`), the GSIM deposit to several child accounts, and
 * the single-account transaction and charge actions.
 */
@Component({
  selector: 'mifos-v-savings-gsim-account-actions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './gsim-account-actions.html',
})
export class GsimAccountActionsComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  action = '';
  accountId = '';
  formData: GsimActionForm = {};
  paymentTypes: PaymentType[] = [];
  gsimAccounts: NonNullable<GsimAccount['childGSIMAccounts']> = [];
  depositArray: GsimDepositRow[] = [];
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
  showDepositTable = false;
  showPaymentDetails = false;
  showvoucherNumberField = false;
  showpaymentDescriptionField = false;
  isTransaction: boolean | undefined = false;
  transactionAmountField = false;
  paymentDatefield = false;
  inactivateCharge = false;
  waiveCharge = false;
  withdrawBalance = false;
  postInterestValidationOnClosure = false;
  accountnumber?: string;
  accountBalance?: number;
  private parentGSIM?: GsimAccount;
  private p: Record<string, string> = {};

  ngOnInit(): void {
    const p = (this.p = this.routeParams() ?? {});
    this.action = p['action'] || '';
    this.accountId = p['childId'];
    const chargeParams = { accountId: p['id'], resourceType: 'charges', chargeId: p['chargeId'] };
    const paymentTypes = () => run(this.api.transactionTemplate<TransactionTemplate>({ savingsId: this.accountId }), (data) => (this.paymentTypes = data.paymentTypeOptions ?? []));
    const transactionForm = (title: string, permission: string) => {
      this.title = title;
      this.labelName = 'label.input.transactiondate';
      this.modelName = 'transactionDate';
      this.showDateField = true;
      this.showNoteField = false;
      this.isTransaction = true;
      this.transactionAmountField = true;
      this.showPaymentDetails = false;
      this.taskPermissionName = permission;
    };
    const simple = SIMPLE[this.action];
    if (simple) {
      [this.title, this.labelName, this.modelName, this.showDateField, this.showNoteField, this.taskPermissionName] = simple;
      return;
    }
    switch (this.action) {
      case 'deposit':
        paymentTypes();
        transactionForm('label.heading.depositmoneytosavingaccount', 'DEPOSIT_SAVINGSACCOUNT');
        break;
      case 'gsimDeposit':
        this.depositArray = [];
        this.showDepositTable = true;
        paymentTypes();
        // the legacy controller always asked for group 2
        run(this.lookups.gsimAccounts<GsimAccount[]>({ groupId: 2, parentGSIMId: p['parentId'] }), (data) => {
          this.gsimAccounts = data[0].childGSIMAccounts ?? [];
          this.parentGSIM = data[0];
          this.depositArray = this.gsimAccounts.map((a) => ({ childAccountId: a.id, accountNo: a.accountNo, accountBalance: a.accountBalance }));
        });
        transactionForm('label.heading.depositmoneytosavingaccount', 'DEPOSIT_SAVINGSACCOUNT');
        this.showvoucherNumberField = false;
        this.showpaymentDescriptionField = false;
        break;
      case 'postInterestAsOn':
        run(this.api.transactionTemplate<TransactionTemplate>({ savingsId: this.accountId }), (data) => (this.accountnumber = data.accountNo));
        this.labelName = 'label.input.transactiondate';
        this.modelName = 'transactionDate';
        this.showDateField = true;
        this.showAccountNumber = true;
        break;
      case 'withdrawal':
        paymentTypes();
        transactionForm('label.heading.withdrawmoneyfromsavingaccount', 'WITHDRAWAL_SAVINGSACCOUNT');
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
        run(this.api.get<{ summary?: { accountBalance?: number } }>({ accountId: p['id'], fields: 'summary' }), (accountData) => (this.accountBalance = accountData.summary?.accountBalance));
        this.title = 'label.heading.closesavingaccount';
        this.labelName = 'label.input.closedon';
        this.modelName = 'closedOnDate';
        this.showDateField = true;
        this.showNoteField = true;
        this.withdrawBalance = true;
        this.postInterestValidationOnClosure = true;
        this.formData.postInterestValidationOnClosure = true;
        this.taskPermissionName = 'CLOSE_SAVINGSACCOUNT';
        break;
      case 'modifytransaction':
        run(this.api.transaction<SavingsTransaction>({ savingsId: this.accountId, transactionId: p['transactionId'], template: 'true' }), (data) => {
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

  cancel(): void {
    this.nav.go('/viewgsimaccount/' + this.p['groupId'] + '/' + this.p['gsimAccountNumber']);
  }

  submit(): void {
    const f = this.formData;
    const p = this.p;
    const action = this.action;
    const chargeParams = { accountId: p['id'], resourceType: 'charges', chargeId: p['chargeId'] };
    const toAccount = (data: { savingsId?: number }) => this.nav.go('/viewsavingaccount/' + data.savingsId);
    const toParent = () => this.nav.go('/viewgsimaccount/' + this.parentGSIM?.groupId + '/' + this.parentGSIM?.accountNumber);
    let params: Params = { command: action };
    if (action != 'undoapproval' && action != 'gsimDeposit') {
      f.locale = this.fmt.localeCode;
      f.dateFormat = this.fmt.dateFormat;
    }
    if (action == 'gsimDeposit') {
      const savingsArray: GsimDepositRequest[] = [];
      this.gsimAccounts.forEach((_account, j) => {
        const row = this.depositArray[j];
        if (row.transactionAmount) {
          const temp: GsimDepositRequest = {
            locale: this.fmt.localeCode,
            dateFormat: this.fmt.dateFormat,
            transactionDate: this.fmt.date(f.transactionDate),
            transactionAmount: row.transactionAmount,
            childAccountId: row.childAccountId,
            voucherNumber: row.voucherNumber,
            paymentDescription: row.paymentDescription,
            paymentTypeId: row.paymentTypeId,
          };
          if (temp.transactionAmount != 0) {
            savingsArray.push(temp);
          }
        }
      });
      params['savingsId'] = p['parentId'];
      f.savingsArray = savingsArray;
      f.childAccounts = [];
      run(this.api.saveTransaction(params, f), toParent);
    } else if (action == 'deposit' || action == 'withdrawal' || action == 'modifytransaction' || action == 'postInterestAsOn') {
      if (f.transactionDate) {
        f.transactionDate = this.fmt.date(f.transactionDate);
      }
      if (action == 'modifytransaction') {
        params['command'] = 'modify';
        params['transactionId'] = p['transactionId'];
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
      run(this.api.save({ ...chargeParams, command: action }, f), toParent);
    } else {
      params['parentAccountId'] = p['parentId'];
      const dateField: Record<string, Exclude<DateField, 'amount'>> = {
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
        const key = dateField[action];
        if (f[key]) {
          f[key] = this.fmt.date(f[key]);
        }
      }
      run(this.api.gsimCommand(params, f), () => this.nav.go('/viewgsimaccount/' + p['groupId'] + '/' + p['gsimAccountNumber']));
    }
  }
}
