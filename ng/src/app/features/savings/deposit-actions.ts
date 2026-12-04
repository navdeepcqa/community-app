import { Directive, OnInit, inject, input } from '@angular/core';
import { DepositApi, DepositKind, SavingsApi } from './savings.api';
import { EnumOption, Params, run } from './savings-shared';
import { AccountOption, Currency, PaymentType, SavingsCharge, SavingsTransaction, TransactionTemplate } from './savings.models';
import { FormatService } from '../../shared/format/format.service';
import { NavigationService } from '../../core/navigation.service';
import { sameValue } from '../../shared/forms';

export interface DepositActionForm {
  approvedOnDate?: Date | string;
  rejectedOnDate?: Date | string;
  withdrawnOnDate?: Date | string;
  activatedOnDate?: Date | string;
  closedOnDate?: Date | string;
  transactionDate?: Date | string;
  dueDate?: Date | string;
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
  onAccountClosureId?: number | string;
  toSavingsAccountId?: number;
  transferDescription?: string;
  locale?: string;
  dateFormat?: string;
}

export type DepositDateField = 'approvedOnDate' | 'rejectedOnDate' | 'withdrawnOnDate' | 'activatedOnDate' | 'closedOnDate' | 'transactionDate' | 'dueDate' | 'feeOnMonthDayFullDate' | 'amount';

/** The close / premature close template (`resourceType=template&command=close`, `command=calculatePrematureAmount`). */
interface CloseTemplate {
  maturityAmount?: number;
  onAccountClosureOptions?: EnumOption[];
  savingsAccounts?: AccountOption[];
  paymentTypeOptions?: PaymentType[];
  currency?: Currency;
}

/**
 * Fixed and recurring deposit account actions (FixedDepositAccountActionsController, RecurringDepositAccountActionsController):
 * approve, reject, withdraw, undo approval, activate, close, premature close (first calculates the amount), modify
 * transaction and the account charge actions; recurring deposits add deposit, withdrawal and annual fees.
 */
@Directive()
export abstract class DepositActionsBase implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  protected readonly deposits = inject(DepositApi);
  protected readonly savings = inject(SavingsApi);
  protected readonly nav = inject(NavigationService);
  protected readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  protected abstract readonly kind: DepositKind;
  /** `fixed` or `recurring` (title keys) and the account view (`/viewfixeddepositaccount/`). */
  protected abstract readonly titleKind: 'fixed' | 'recurring';
  protected abstract readonly accountView: string;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  action = '';
  accountId = '';
  formData: DepositActionForm = {};
  paymentTypes: PaymentType[] = [];
  title?: string;
  labelName?: string;
  modelName?: DepositDateField;
  actionName?: string;
  showDateField = false;
  showNoteField = false;
  showAmountField = false;
  showAnnualAmountField = false;
  showPaymentDetails = false;
  showPaymentType = false;
  showAmount = false;
  showDelete = false;
  paymentDatefield = false;
  waiveCharge = false;
  isTransaction = false;
  isAccountClose = false;
  retrievePreMatureAmount = false;
  maturityAmount?: number;
  onAccountClosureOptions: EnumOption[] = [];
  savingsAccounts: AccountOption[] = [];
  currency?: Currency;
  protected p: Record<string, string> = {};

  ngOnInit(): void {
    this.p = this.routeParams() ?? {};
    this.action = this.p['action'] || '';
    this.accountId = this.p['id'];
    this.beforeActions();
    const k = this.titleKind == 'fixed' ? 'fixeddepositaccount' : 'recurringdepositaccount';
    const set = (title: string, labelName: string | undefined, modelName: DepositDateField | undefined, date: boolean, note: boolean, actionName: string) => {
      this.title = title;
      this.labelName = labelName;
      this.modelName = modelName;
      this.showDateField = date;
      this.showNoteField = note;
      this.actionName = actionName;
    };
    const chargeParams = { accountId: this.p['id'], resourceType: 'charges', chargeId: this.p['chargeId'] };
    switch (this.action) {
      case 'approve':
        set('label.heading.approve' + k, 'label.input.savingaccountapprovedOnDate', 'approvedOnDate', true, true, 'Approve application');
        break;
      case 'reject':
        set('label.heading.reject' + k, 'label.input.rejectedon', 'rejectedOnDate', true, true, 'Reject application');
        break;
      case 'withdrawnByApplicant':
        set('label.heading.withdrawn' + k, 'label.input.withdrawnon', 'withdrawnOnDate', true, true, 'Withdrawn by applicant');
        break;
      case 'undoapproval':
        set('label.heading.undoapprove' + k, undefined, undefined, false, true, 'Undo Approve application');
        break;
      case 'activate':
        set('label.heading.activate' + k, 'label.input.activatedon', 'activatedOnDate', true, false, 'Approve application');
        break;
      case 'close':
        run(this.deposits.get<CloseTemplate>(this.kind, { accountId: this.p['id'], resourceType: 'template', command: 'close' }), (data) => {
          this.applyCloseTemplate(data);
          this.onCloseTemplate(data);
        });
        this.closeTitle();
        this.labelName = 'label.input.closedon';
        this.modelName = 'closedOnDate';
        this.showDateField = true;
        this.showNoteField = true;
        this.isAccountClose = true;
        this.onClose();
        break;
      case 'prematureClose':
        this.title = 'label.heading.prematureclose' + k;
        this.labelName = this.titleKind == 'fixed' ? 'label.input.preMatureCloseOnDate' : 'label.input.closedon';
        this.modelName = 'closedOnDate';
        this.showDateField = true;
        this.showNoteField = false;
        this.retrievePreMatureAmount = true;
        this.onPrematureClose();
        break;
      case 'modifytransaction':
        run(this.deposits.transaction<SavingsTransaction>(this.kind, { savingsId: this.accountId, transactionId: this.p['transactionId'], template: 'true' }), (data) => {
          this.title = 'label.heading.edit' + k + 'transaction';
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
        this.showPaymentDetails = false;
        this.showPaymentType = true;
        this.showAmount = true;
        break;
      case 'editsavingcharge':
        run(this.savings.get<SavingsCharge>(chargeParams), (data) => {
          this.formData.amount = data.amount;
          if (data.feeOnMonthDay) {
            this.formData.feeOnMonthDayFullDate = new Date(String(this.fmt.date([2013, ...data.feeOnMonthDay])));
            this.labelName = 'label.heading.savingaccounttransactionDate';
            this.modelName = 'feeOnMonthDayFullDate';
            this.showDateField = true;
            this.showAnnualAmountField = true;
            this.showAmountField = false;
          } else {
            this.labelName = 'label.amount';
            this.modelName = 'amount';
            this.showDateField = false;
            this.showAnnualAmountField = false;
            this.showAmountField = true;
          }
        });
        break;
      case 'deletesavingcharge':
        this.showDelete = true;
        break;
      case 'paycharge':
        this.formData.dueDate = new Date();
        run(this.savings.get<SavingsCharge>({ ...chargeParams, command: 'paycharge' }), (data) => (this.formData.amount = data.amountOutstanding));
        this.labelName = 'label.amount';
        this.showAmountField = true;
        this.paymentDatefield = true;
        this.modelName = 'dueDate';
        break;
      case 'waive':
        this.waiveCharge = true;
        break;
      default:
        this.otherAction(this.action);
    }
  }

  /** Runs before the action switch (fixed deposits read the activation charge). */
  protected beforeActions(): void {
    return;
  }

  /** Actions only one kind has (recurring: deposit, withdrawal, applyAnnualFees). */
  protected otherAction(_action: string): void {
    return;
  }

  protected closeTitle(): void {
    this.title = 'label.heading.close' + (this.titleKind == 'fixed' ? 'fixeddepositaccount' : 'recurringdepositaccount');
  }

  protected onClose(): void {
    return;
  }

  protected onCloseTemplate(_data: CloseTemplate): void {
    return;
  }

  protected onPrematureClose(): void {
    return;
  }

  protected applyCloseTemplate(data: CloseTemplate): void {
    this.maturityAmount = data.maturityAmount;
    this.onAccountClosureOptions = data.onAccountClosureOptions ?? [];
    this.savingsAccounts = data.savingsAccounts ?? [];
    this.paymentTypes = data.paymentTypeOptions ?? [];
    this.currency = data.currency;
  }

  cancel(): void {
    this.nav.go(this.accountView + this.p['id']);
  }

  /** Transaction command for deposit/withdrawal (recurring) and modify. */
  protected transactionCommand(params: Params): void {
    const f = this.formData;
    if (this.action == 'modifytransaction') {
      params['command'] = 'modify';
      if (f.transactionDate) {
        f.transactionDate = this.fmt.date(f.transactionDate);
      }
      params['transactionId'] = this.p['transactionId'];
    }
  }

  submit(): void {
    const f = this.formData;
    const action = this.action;
    const toAccount = (data: { savingsId?: number }) => this.nav.go(this.accountView + data.savingsId);
    const chargeParams = { accountId: this.p['id'], resourceType: 'charges', chargeId: this.p['chargeId'] };
    let params: Params = { command: action };
    if (action != 'undoapproval') {
      f.locale = this.fmt.localeCode;
      f.dateFormat = this.fmt.dateFormat;
    }
    if (action == 'deposit' || action == 'withdrawal' || action == 'modifytransaction') {
      if (f.transactionDate && action != 'modifytransaction') {
        f.transactionDate = this.fmt.date(f.transactionDate);
      }
      this.transactionCommand(params);
      params['savingsId'] = this.accountId;
      run(this.deposits.saveTransaction(this.kind, params, f), toAccount);
    } else if (action == 'editsavingcharge') {
      if (f.feeOnMonthDayFullDate) {
        const day = this.fmt.date(f.feeOnMonthDayFullDate);
        f.monthDayFormat = 'dd MMM';
        f.feeOnMonthDay = day.substring(0, day.length - 5);
        delete f.feeOnMonthDayFullDate;
      }
      run(this.savings.update(chargeParams, f), toAccount);
    } else if (action == 'deletesavingcharge') {
      run(this.savings.delete(chargeParams, f), toAccount);
    } else if (action == 'paycharge' || action == 'waive') {
      if (f.dueDate) {
        f.dueDate = this.fmt.date(f.dueDate);
      }
      run(this.savings.save({ ...chargeParams, command: action }, f), toAccount);
    } else {
      params['accountId'] = this.accountId;
      const dateField: Record<string, Exclude<DepositDateField, 'amount'>> = {
        approve: 'approvedOnDate',
        withdrawnByApplicant: 'withdrawnOnDate',
        reject: 'rejectedOnDate',
        activate: 'activatedOnDate',
        close: 'closedOnDate',
        prematureClose: 'closedOnDate',
      };
      const key = dateField[action];
      if (key && f[key]) {
        f[key] = this.fmt.date(f[key]);
      }
      if (action == 'applyAnnualFees') {
        params = this.annualFeeParams(params);
      }
      if (action == 'prematureClose' && this.retrievePreMatureAmount) {
        run(this.deposits.save<CloseTemplate>(this.kind, { accountId: this.p['id'], command: 'calculatePrematureAmount' }, f), (data) => this.applyCloseTemplate(data));
        this.isAccountClose = true;
        this.showNoteField = true;
        this.retrievePreMatureAmount = false;
        this.onPrematureAmountRequested();
        return;
      }
      run(this.deposits.save(this.kind, params, f), toAccount);
    }
  }

  /** Recurring deposits: annual fees post `paycharge` on the charge. */
  protected annualFeeParams(params: Params): Params {
    return params;
  }

  protected onPrematureAmountRequested(): void {
    return;
  }
}

export type { CloseTemplate, TransactionTemplate };
