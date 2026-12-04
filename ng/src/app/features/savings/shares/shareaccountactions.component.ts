import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingsApi, SharesApi } from '../savings.api';
import { Params, run } from '../savings-shared';
import { PurchasedShares, SavingsCharge, ShareAccount } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

interface ShareActionForm {
  approvedDate?: Date | string;
  rejectedDate?: Date | string;
  rejectedOnDate?: Date | string;
  activatedDate?: Date | string;
  closedDate?: Date | string;
  requestedDate?: Date | string;
  feeOnMonthDayFullDate?: Date | string;
  feeOnMonthDay?: string;
  monthDayFormat?: string;
  dueDate?: Date | string;
  inactivationOnDate?: Date | string;
  note?: string;
  amount?: number | string;
  unitPrice?: number | string;
  requestedShares?: number | string | { id: number }[];
  locale?: string;
  dateFormat?: string;
}

type DateField = 'approvedDate' | 'rejectedDate' | 'activatedDate' | 'requestedDate' | 'closedDate' | 'feeOnMonthDayFullDate' | 'amount';

const APPLIED = (s: PurchasedShares) => s.status?.code == 'purchasedSharesStatusType.applied' && s.type?.code == 'purchasedSharesType.purchased';

/**
 * `#/shareaccount/:accountId/:action` (S7-R048) and `#/shareaccount/:accountId/purchasedshares/:purchasedSharesId/:action`
 * (S7-R049). Port of `views/shares/shareaccountactions.html` + ShareAccountActionsController: approve, reject, undo
 * approval, activate, apply/approve/reject additional shares, redeem, close (plus the savings charge actions the legacy
 * controller also carried).
 */
@Component({
  selector: 'mifos-v-shares-shareaccountactions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './shareaccountactions.html',
})
export class ShareaccountactionsComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SharesApi);
  private readonly savings = inject(SavingsApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  action = '';
  accountId = '';
  formData: ShareActionForm = {};
  shareaccountdetails?: ShareAccount;
  purchasedShares: PurchasedShares[] = [];
  title?: string;
  labelName?: string;
  modelName?: DateField;
  taskPermissionName?: string;
  showDateField = false;
  showNoteField = false;
  showPendingShares = false;
  showAmountField = false;
  showAnnualAmountField = false;
  showDelete = false;
  inactivateCharge = false;
  waiveCharge = false;
  requestedShares = false;
  withdrawBalance = false;
  paymentDatefield = false;
  private p: Record<string, string> = {};

  ngOnInit(): void {
    this.p = this.routeParams() ?? {};
    this.action = this.p['action'] || '';
    this.accountId = this.p['accountId'];
    const loadShares = (pending: boolean) =>
      run(this.api.get<ShareAccount>({ shareAccountId: this.accountId }), (data) => {
        this.shareaccountdetails = data;
        if (pending) {
          this.purchasedShares = (data.purchasedShares ?? []).filter(APPLIED);
        } else {
          this.formData.unitPrice = data.currentMarketPrice;
        }
      });
    const set = (title: string | undefined, labelName: string | undefined, modelName: DateField | undefined, date: boolean, note: boolean, permission: string) => {
      this.title = title;
      this.labelName = labelName;
      this.modelName = modelName;
      this.showDateField = date;
      this.showNoteField = note;
      this.taskPermissionName = permission;
    };
    switch (this.action) {
      case 'approve':
        set('label.heading.approveshareaccount', 'label.input.savingaccountapprovedOnDate', 'approvedDate', true, true, 'APPROVE_SHAREACCOUNT');
        break;
      case 'reject':
        set('label.heading.rejectshareaccount', 'label.input.rejectedon', 'rejectedDate', true, true, 'REJECT_SHARESACCOUNT');
        break;
      case 'undoapproval':
        set('label.heading.undoapproveshareaccount', undefined, undefined, false, false, 'UNDOAPPROVAL_SHAREACCOUNT');
        break;
      case 'activate':
        set('label.heading.activateshareaccount', 'label.input.activatedon', 'activatedDate', true, false, 'ACTIVATE_SHAREACCOUNT');
        break;
      case 'applyadditionalshares':
        loadShares(false);
        set('label.heading.applyadditionalshares', 'label.input.requesteddate', 'requestedDate', true, false, 'APPROVE_SHAREACCOUNT');
        this.requestedShares = true;
        break;
      case 'approveadditionalshares':
        loadShares(true);
        set('label.heading.approvesharespurchase', 'label.input.savingaccountapprovedOnDate', 'approvedDate', false, false, 'APPROVEADDITIONALSHARES');
        this.showPendingShares = true;
        break;
      case 'rejectadditionalshares':
        loadShares(true);
        set('label.heading.rejectsharespurchase', undefined, 'approvedDate', false, false, 'REJECTADDITIONALSHARES');
        this.showPendingShares = true;
        break;
      case 'redeemshares':
        loadShares(false);
        set('label.button.redeemshares', 'label.input.requesteddate', 'requestedDate', true, false, 'APPROVE_SHAREACCOUNT');
        this.requestedShares = true;
        break;
      case 'close':
        set('label.heading.closeshareaccount', 'label.input.closedon', 'closedDate', true, true, 'CLOSE_SHAREACCOUNT');
        this.withdrawBalance = false;
        break;
      case 'editsavingcharge':
        run(this.savings.get<SavingsCharge>({ accountId: this.p['id'], resourceType: 'charges', chargeId: this.p['chargeId'] }), (data) => {
          this.formData.amount = data.amount;
          if (data.feeOnMonthDay) {
            const feeOnMonthDay = this.fmt.date([2013, ...data.feeOnMonthDay]);
            this.formData.feeOnMonthDayFullDate = new Date(String(feeOnMonthDay));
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
    this.nav.go('/viewshareaccount/' + this.accountId);
  }

  submit(): void {
    const f = this.formData;
    const chargeParams = { accountId: this.p['id'], resourceType: 'charges', chargeId: this.p['chargeId'] };
    const toSavings = (data: { savingsId?: number }) => this.nav.go('/viewsavingaccount/' + data.savingsId);
    if (this.action != 'undoapproval') {
      f.locale = this.fmt.localeCode;
      f.dateFormat = this.fmt.dateFormat;
    }
    if (this.action == 'editsavingcharge') {
      if (f.feeOnMonthDayFullDate) {
        const day = this.fmt.date(f.feeOnMonthDayFullDate);
        f.monthDayFormat = 'dd MMM';
        f.feeOnMonthDay = day.substring(0, day.length - 5);
        delete f.feeOnMonthDayFullDate;
      }
      run(this.savings.update(chargeParams, f), toSavings);
    } else if (this.action == 'deletesavingcharge') {
      run(this.savings.delete(chargeParams, f), toSavings);
    } else if (this.action == 'paycharge' || this.action == 'waive' || this.action == 'inactivate') {
      if (f.dueDate) {
        f.dueDate = this.fmt.date(f.dueDate);
      } else if (f.inactivationOnDate) {
        f.inactivationOnDate = this.fmt.date(f.inactivationOnDate);
      }
      run(this.savings.save({ ...chargeParams, command: this.action }, f), toSavings);
    } else {
      const params: Params = { command: this.action, shareAccountId: this.accountId };
      const approvedIds = () => this.purchasedShares.filter((s) => s.isApproved).map((s) => ({ id: s.id }));
      if (this.action == 'approve' && f.approvedDate) {
        f.approvedDate = this.fmt.date(f.approvedDate);
      } else if (this.action == 'reject' && f.rejectedOnDate) {
        f.rejectedOnDate = this.fmt.date(f.rejectedOnDate);
      } else if (this.action == 'activate' && f.activatedDate) {
        f.activatedDate = this.fmt.date(f.activatedDate);
      } else if (this.action == 'close' && f.closedDate) {
        f.closedDate = this.fmt.date(f.closedDate);
      } else if (this.action == 'applyadditionalshares' || this.action == 'redeemshares') {
        f.requestedDate = this.fmt.date(f.requestedDate);
      } else if (this.action == 'approveadditionalshares') {
        f.requestedDate = this.fmt.date(f.requestedDate);
        f.requestedShares = approvedIds();
      } else if (this.action == 'rejectadditionalshares') {
        f.requestedShares = approvedIds();
      }
      run(this.api.save(params, f), (data) => this.nav.go('/viewshareaccount/' + data.resourceId));
    }
  }
}
