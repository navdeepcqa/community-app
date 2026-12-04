import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import {
  FineractDate,
  toDate,
  CommandResult,
  DataTableDetails,
  DataTableEntry,
  GlimChildLoan,
  GlimApproval,
  GlimMemberRow,
  LoanActionDateField,
  LoanActionForm,
  LoanCharge,
  LoanCommandParams,
  NamedOption,
  TrancheRow,
} from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/**
 * Route `#/glimloanaccount/:id/:action/:glimId/:groupId` (S6-R010). Port of glimloanaccountactions.html +
 * GlimLoanAccountActionsController.js: GLIM approve / disburse / repayment for all child loans, plus the single-loan
 * actions, posted to `/loans/glimAccount/:glimId` like the baseline.
 */
@Component({
  selector: 'mifos-glim-actions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './glim-actions.component.html',
})
export class GlimActionsComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  showpaymentDescriptionField: boolean | undefined;
  showvoucherNumberField: boolean | undefined;
  /** Child loan id. */
  @Input() id?: string;
  @Input('action') actionParam?: string;
  @Input() glimId?: string;
  @Input() groupId?: string;
  @Input() chargeId?: string;
  @Input() disbursementId?: string;
  @Input() transactionId?: string;

  action = '';
  formData: DynamicJson = {};
  showDateField = true;
  showNoteField = true;
  showAmountField = false;
  restrictDate = new Date();
  minDate: Date | undefined = undefined;
  isTransaction = false;
  showPaymentDetails = false;
  paymentTypes: NamedOption[] = [];
  expectedDisbursementDate: Date | never[] = [];
  disbursementDetails: DynamicJson = [];
  showTrancheAmountTotal = 0;
  processDate = false;

  taskPermissionName!: string;
  title: string | undefined;
  labelName: string | undefined;
  modelName!: LoanActionDateField;
  showApprovalAmount: boolean | undefined;
  showApprovalTable: boolean | undefined;
  showDisbursalTable: boolean | undefined;
  showRepaymentTable: boolean | undefined;
  approvalArray: GlimMemberRow[] = [];
  glimAccounts: GlimChildLoan[] = [];
  glimRepaymentAccounts: GlimChildLoan[] = [];
  repaymentArray: GlimMemberRow[] = [];
  totalLoanAmount = 0;
  approvalFormData: GlimApproval[] = [];
  approveTranches: boolean | undefined;
  showEMIAmountField: boolean | undefined;
  showPenaltyPortionDisplay: boolean | undefined;
  principalPortion: number | undefined;
  interestPortion: number | undefined;
  feeChargesPortion: number | undefined;
  writeOffAmount: number | undefined;
  isLoanWriteOff: boolean | undefined;
  showDelete: boolean | undefined;
  installmentCharges: LoanCharge['installmentChargeData'];
  installmentchargeField: boolean | undefined;
  showwaiveforspecicficduedate: boolean | undefined;
  paymentDatefield: boolean | undefined;
  showEditChargeAmount: boolean | undefined;
  showEditChargeDueDate: boolean | undefined;
  showEditDisburseDate: boolean | undefined;
  addDisburseDetails: boolean | undefined;
  deleteDisburseDetails: boolean | undefined;
  editedDisbursementId: number | undefined;

  get accountId(): string | undefined {
    return this.id;
  }

  /** Rows of the GLIM approval/disbursal table (childPrincipalAmount → approvedLoanAmount). */
  private loadGlimAccounts(): void {
    this.approvalArray = [];
    this.glimAccounts = [];
    this.totalLoanAmount = 0;
    this.api.glimChildren({ glimId: this.glimId }).subscribe((data) => {
      this.glimAccounts = data;
      this.approvalArray = [];
      for (let i = 0; i < data.length; i++) {
        this.approvalArray.push({
          parentAccountNo: data[i].parentAccountNo,
          clientName: data[i].clientName,
          childLoanId: data[i].childLoanId,
          childLoanAccountNo: data[i].childLoanAccountNo,
          approvedLoanAmount: parseFloat(data[i].childPrincipalAmount as string),
        });
        this.totalLoanAmount += parseFloat(data[i].childPrincipalAmount as string);
      }
    });
  }

  ngOnInit(): void {
    this.action = this.actionParam || '';
    const rf = this.api;
    const id = this.id;
    const trxTemplate = (command: string) => rf.transactionTemplate({ loanId: id, command });
    switch (this.action) {
      case 'approve':
        this.taskPermissionName = 'APPROVE_LOAN';
        rf.loanActionTemplate({ loanId: id, templateType: 'approval' }).subscribe((data) => {
          this.title = 'label.heading.approveloanaccount';
          this.labelName = 'label.input.approvedondate';
          this.modelName = 'approvedOnDate';
          this.formData[this.modelName!] = new Date();
          this.showApprovalAmount = true;
          this.formData.approvedLoanAmount = data.approvalAmount;
        });
        this.loadTranches(true);
        break;
      case 'glimApprove':
        this.taskPermissionName = 'APPROVE_LOAN';
        this.showApprovalTable = true;
        this.approvalFormData = [];
        rf.loanActionTemplate({ loanId: id, templateType: 'approval' }).subscribe((data) => {
          this.title = 'label.heading.approveloanaccount';
          this.labelName = 'label.input.approvedondate';
          this.modelName = 'approvedOnDate';
          this.formData[this.modelName!] = new Date();
          this.showApprovalAmount = false;
          this.formData.approvedLoanAmount = data.approvalAmount;
        });
        this.loadGlimAccounts();
        this.loadTranches(true);
        break;
      case 'reject':
        this.dateAction('label.heading.rejectloanaccount', 'label.input.rejectedondate', 'rejectedOnDate', 'REJECT_LOAN');
        break;
      case 'withdrawnByApplicant':
        this.dateAction('label.heading.withdrawloanaccount', 'label.input.withdrawnondate', 'withdrawnOnDate', 'WITHDRAW_LOAN');
        break;
      case 'undoapproval':
        this.title = 'label.heading.undoapproveloanaccount';
        this.showDateField = false;
        this.taskPermissionName = 'APPROVALUNDO_LOAN';
        break;
      case 'undodisbursal':
        this.title = 'label.heading.undodisburseloanaccount';
        this.showDateField = false;
        this.taskPermissionName = 'DISBURSALUNDO_LOAN';
        break;
      case 'disburse':
        this.modelName = 'actualDisbursementDate';
        trxTemplate('disburse').subscribe((data) => {
          this.paymentTypes = data.paymentTypeOptions!;
          if (data.paymentTypeOptions!.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions![0].id;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName!] = new Date();
          if (data.fixedEmiAmount) {
            this.formData.fixedEmiAmount = data.fixedEmiAmount;
            this.showEMIAmountField = true;
          }
        });
        this.title = 'label.heading.disburseloanaccount';
        this.labelName = 'label.input.disbursedondate';
        this.isTransaction = true;
        this.showAmountField = true;
        this.taskPermissionName = 'DISBURSE_LOAN';
        break;
      case 'glimDisburse':
        this.modelName = 'actualDisbursementDate';
        trxTemplate('disburse').subscribe((data) => {
          this.paymentTypes = data.paymentTypeOptions!;
          if (data.paymentTypeOptions!.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions![0].id;
          this.formData[this.modelName!] = new Date();
          if (data.fixedEmiAmount) {
            this.formData.fixedEmiAmount = data.fixedEmiAmount;
            this.showEMIAmountField = true;
          }
        });
        this.showDisbursalTable = true;
        this.loadGlimAccounts();
        this.title = 'label.heading.disburseloanaccount';
        this.labelName = 'label.input.disbursedondate';
        this.isTransaction = false;
        this.showAmountField = false;
        this.taskPermissionName = 'DISBURSE_LOAN';
        break;
      case 'disbursetosavings':
        this.modelName = 'actualDisbursementDate';
        trxTemplate('disburseToSavings').subscribe((data) => {
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName!] = new Date();
          if (data.fixedEmiAmount) {
            this.formData.fixedEmiAmount = data.fixedEmiAmount;
            this.showEMIAmountField = true;
          }
        });
        this.title = 'label.heading.disburseloanaccount';
        this.labelName = 'label.input.disbursedondate';
        this.isTransaction = false;
        this.showAmountField = true;
        this.taskPermissionName = 'DISBURSETOSAVINGS_LOAN';
        break;
      case 'repayment':
        this.modelName = 'transactionDate';
        trxTemplate('repayment').subscribe((data) => {
          this.paymentTypes = data.paymentTypeOptions!;
          if (data.paymentTypeOptions!.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions![0].id;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName!] = toDate(data.date) || new Date();
          if (data.penaltyChargesPortion! > 0) this.showPenaltyPortionDisplay = true;
        });
        this.title = 'label.heading.loanrepayments';
        this.labelName = 'label.input.transactiondate';
        this.isTransaction = true;
        this.showAmountField = true;
        this.taskPermissionName = 'REPAYMENT_LOAN';
        break;
      case 'glimrepayment': {
        this.formData.formDataArray = [];
        this.glimAccounts = [];
        this.repaymentArray = [];
        this.glimRepaymentAccounts = [];
        this.modelName = 'transactionDate';
        trxTemplate('repayment').subscribe((data) => {
          this.paymentTypes = data.paymentTypeOptions!;
          if (data.paymentTypeOptions!.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions![0].id;
          this.formData[this.modelName!] = toDate(data.date) || new Date();
          if (data.penaltyChargesPortion! > 0) this.showPenaltyPortionDisplay = true;
        });
        rf.glimChildren({ glimId: this.glimId }).subscribe((data) => {
          this.glimRepaymentAccounts = data;
          this.repaymentArray = [];
          // like the legacy loop (`var temp`), every per-loan amount callback writes to the last row
          let temp: GlimMemberRow = {};
          for (let i = 0; i < data.length; i++) {
            temp = { parentAccountNo: data[i].parentAccountNo, clientName: data[i].clientName, childLoanId: data[i].childLoanId, childLoanAccountNo: data[i].childLoanAccountNo };
            rf.transactionTemplate({ loanId: data[i].childLoanId, command: 'repayment' }).subscribe((data1) => {
              temp.transactionAmount = data1.amount ? data1.amount : 0;
            });
            this.repaymentArray.push(temp);
          }
        });
        this.title = 'label.heading.loanrepayments';
        this.labelName = 'label.input.transactiondate';
        this.isTransaction = true;
        this.showAmountField = false;
        this.taskPermissionName = 'REPAYMENT_LOAN';
        this.showRepaymentTable = true;
        break;
      }
      case 'prepayloan':
        this.modelName = 'transactionDate';
        this.formData.transactionDate = new Date();
        trxTemplate('prepayLoan').subscribe((data) => {
          this.paymentTypes = data.paymentTypeOptions!;
          if (data.paymentTypeOptions!.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions![0].id;
          this.formData.transactionAmount = data.amount;
          if (data.penaltyChargesPortion! > 0) this.showPenaltyPortionDisplay = true;
          this.principalPortion = data.principalPortion;
          this.interestPortion = data.interestPortion;
          this.feeChargesPortion = data.feeChargesPortion;
          this.processDate = true;
        });
        this.title = 'label.heading.prepayloan';
        this.labelName = 'label.input.transactiondate';
        this.isTransaction = true;
        this.showAmountField = true;
        this.taskPermissionName = 'REPAYMENT_LOAN';
        this.action = 'repayment';
        break;
      case 'waiveinterest':
        this.modelName = 'transactionDate';
        trxTemplate('waiveinterest').subscribe((data) => {
          this.paymentTypes = data.paymentTypeOptions!;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName!] = toDate(data.date) || new Date();
        });
        this.title = 'label.heading.loanwaiveinterest';
        this.labelName = 'label.input.interestwaivedon';
        this.showAmountField = true;
        this.taskPermissionName = 'WAIVEINTERESTPORTION_LOAN';
        break;
      case 'writeoff':
        this.modelName = 'transactionDate';
        trxTemplate('writeoff').subscribe((data) => {
          this.formData[this.modelName!] = toDate(data.date) || new Date();
          this.writeOffAmount = data.amount;
          this.isLoanWriteOff = true;
        });
        this.title = 'label.heading.writeoffloanaccount';
        this.labelName = 'label.input.writeoffondate';
        this.taskPermissionName = 'WRITEOFF_LOAN';
        break;
      case 'close-rescheduled':
      case 'close':
        this.modelName = 'transactionDate';
        trxTemplate(this.action).subscribe((data) => (this.formData[this.modelName!] = toDate(data.date) || new Date()));
        this.title = this.action === 'close' ? 'label.heading.closeloanaccount' : 'label.heading.closeloanaccountasrescheduled';
        this.labelName = 'label.input.closedondate';
        this.taskPermissionName = this.action === 'close' ? 'CLOSE_LOAN' : 'CLOSEASRESCHEDULED_LOAN';
        break;
      case 'unassignloanofficer':
        this.title = 'label.heading.unassignloanofficer';
        this.labelName = 'label.input.loanofficerunassigneddate';
        this.modelName = 'unassignedDate';
        this.showNoteField = false;
        this.formData[this.modelName!] = new Date();
        this.taskPermissionName = 'REMOVELOANOFFICER_LOAN';
        break;
      case 'modifytransaction':
        rf.transaction({ loanId: id, transactionId: this.transactionId, template: 'true' }).subscribe((data) => {
          this.title = 'label.heading.editloanaccounttransaction';
          this.labelName = 'label.input.transactiondate';
          this.modelName = 'transactionDate';
          this.paymentTypes = data.paymentTypeOptions || [];
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName!] = toDate(data.date) || new Date();
          if (data.paymentDetailData) {
            if (data.paymentDetailData.paymentType) this.formData.paymentTypeId = data.paymentDetailData.paymentType.id;
            this.formData.accountNumber = data.paymentDetailData.accountNumber;
            this.formData.checkNumber = data.paymentDetailData.checkNumber;
            this.formData.routingCode = data.paymentDetailData.routingCode;
            this.formData.receiptNumber = data.paymentDetailData.receiptNumber;
            this.formData.bankNumber = data.paymentDetailData.bankNumber;
          }
        });
        this.showDateField = true;
        this.showNoteField = false;
        this.showAmountField = true;
        this.isTransaction = true;
        this.showPaymentDetails = false;
        this.taskPermissionName = 'ADJUST_LOAN';
        break;
      case 'deleteloancharge':
      case 'recoverguarantee':
        this.showDelete = true;
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = this.action === 'deleteloancharge' ? 'DELETE_LOANCHARGE' : 'RECOVERGUARANTEES_LOAN';
        break;
      case 'waivecharge':
        rf.loanAccountCharge({ loanId: id, resourceType: 'charges', chargeId: this.chargeId }).subscribe((data) => {
          if (data.chargeTimeType!.value !== 'Specified due date' && data.installmentChargeData) {
            this.installmentCharges = data.installmentChargeData;
            this.formData.installmentNumber = data.installmentChargeData[0].installmentNumber;
            this.installmentchargeField = true;
          } else {
            this.installmentchargeField = false;
            this.showwaiveforspecicficduedate = true;
          }
        });
        this.title = 'label.heading.waiveloancharge';
        this.labelName = 'label.input.installment';
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = 'WAIVE_LOANCHARGE';
        break;
      case 'paycharge':
        rf.loanAccountCharge({ loanId: id, resourceType: 'charges', chargeId: this.chargeId, command: 'pay' }).subscribe((data) => {
          if (data.dueDate) this.formData.transactionDate = toDate(data.dueDate);
          if (data.chargeTimeType!.value === 'Instalment Fee' && data.installmentChargeData) {
            this.installmentCharges = data.installmentChargeData;
            this.formData.installmentNumber = data.installmentChargeData[0].installmentNumber;
            this.installmentchargeField = true;
          }
        });
        this.title = 'label.heading.payloancharge';
        this.showNoteField = false;
        this.showDateField = false;
        this.paymentDatefield = true;
        this.taskPermissionName = 'PAY_LOANCHARGE';
        break;
      case 'editcharge':
        rf.loanAccountCharge({ loanId: id, resourceType: 'charges', chargeId: this.chargeId }).subscribe((data) => {
          if (data.amountOrPercentage) {
            this.showEditChargeAmount = true;
            this.formData.amount = data.amountOrPercentage;
            if (data.dueDate) {
              this.formData.dueDate = toDate(data.dueDate);
              this.showEditChargeDueDate = true;
            }
          }
        });
        this.title = 'label.heading.editcharge';
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = 'UPDATE_LOANCHARGE';
        break;
      case 'editdisbursedate':
        rf.loanAccount({ loanId: id, associations: 'multiDisburseDetails' }).subscribe((data) => {
          this.showEditDisburseDate = true;
          this.formData.approvedLoanAmount = data.approvedPrincipal;
          this.expectedDisbursementDate = toDate(data.timeline!.expectedDisbursementDate);
          for (const d of data.disbursementDetails ?? []) {
            if (this.disbursementId == d.id) {
              this.formData.updatedExpectedDisbursementDate = toDate(d.expectedDisbursementDate as FineractDate);
              this.formData.updatedPrincipal = d.principal;
              this.editedDisbursementId = d.id;
            }
          }
        });
        this.title = 'label.heading.editdisbursedate';
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = 'UPDATE_DISBURSEMENTDETAIL';
        break;
      case 'recoverypayment':
        this.modelName = 'transactionDate';
        trxTemplate('recoverypayment').subscribe((data) => {
          this.paymentTypes = data.paymentTypeOptions!;
          if (data.paymentTypeOptions!.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions![0].id;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName!] = new Date();
        });
        this.title = 'label.heading.recoverypayment';
        this.labelName = 'label.input.transactiondate';
        this.isTransaction = true;
        this.showAmountField = true;
        this.taskPermissionName = 'RECOVERYPAYMENT_LOAN';
        break;
      case 'adddisbursedetails':
      case 'deletedisbursedetails': {
        const adding = this.action === 'adddisbursedetails';
        rf.loanAccount({ loanId: id, associations: 'multiDisburseDetails' }).subscribe((data) => {
          if (adding) this.addDisburseDetails = true;
          else this.deleteDisburseDetails = true;
          this.formData.approvedLoanAmount = data.approvedPrincipal;
          this.expectedDisbursementDate = toDate(data.timeline!.expectedDisbursementDate);
          if ((data.disbursementDetails as unknown) != '') this.disbursementDetails = data.disbursementDetails!;
          for (const d of this.disbursementDetails) {
            d.expectedDisbursementDate = toDate(d.expectedDisbursementDate as FineractDate);
          }
          if (adding) this.disbursementDetails.push({});
        });
        this.title = adding ? 'label.heading.adddisbursedetails' : 'label.heading.deletedisbursedetails';
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = 'UPDATE_DISBURSEMENTDETAIL';
        break;
      }
    }
  }

  private loadTranches(approve: boolean): void {
    this.api.loanAccount({ loanId: this.id, associations: 'multiDisburseDetails' }).subscribe((data) => {
      this.expectedDisbursementDate = toDate(data.timeline!.expectedDisbursementDate);
      if ((data.disbursementDetails as unknown) != '') {
        this.disbursementDetails = data.disbursementDetails!;
        this.approveTranches = approve;
      }
      (data.disbursementDetails ?? []).forEach((d, i) => {
        this.disbursementDetails[i].expectedDisbursementDate = toDate(d.expectedDisbursementDate as FineractDate);
        this.disbursementDetails[i].principal = d.principal;
        this.showTrancheAmountTotal += Number(d.principal);
      });
    });
  }

  private dateAction(title: string, label: string, model: LoanActionDateField, permission: string): void {
    this.title = title;
    this.labelName = label;
    this.modelName = model;
    this.formData[model] = new Date();
    this.taskPermissionName = permission;
  }

  private toGlimAccount = (): void => this.nav.navigate('/viewglimaccount/' + this.groupId + '/' + this.id + '/' + this.glimId);

  cancel(): void {
    this.toGlimAccount();
  }

  addTrancheAmounts(): void {
    this.showTrancheAmountTotal = 0;
    for (const i in this.disbursementDetails) this.showTrancheAmountTotal += Number(this.disbursementDetails[i].principal);
  }

  deleteTranches(index: number): void {
    this.disbursementDetails.splice(index, 1);
  }

  addTranches(): void {
    this.disbursementDetails.push({});
  }

  private disbursementData(): TrancheRow[] {
    const out: TrancheRow[] = [];
    for (const i in this.disbursementDetails) {
      const d = this.disbursementDetails[i];
      out.push({ id: d.id, principal: d.principal, expectedDisbursementDate: this.fmt.dateOrValue(d.expectedDisbursementDate, this.fmt.dateFormat) as string, loanChargeId: d.loanChargeId });
    }
    return out;
  }

  submit(): void {
    this.processDate = false;
    const f = this.formData;
    const rf = this.api;
    const a: string = this.action;
    const params: LoanCommandParams = { command: a };
    const toLoan = (data: CommandResult) => this.nav.navigate('/viewloanaccount/' + data.loanId);
    if (a == 'recoverguarantee') params.command = 'recoverGuarantees';
    if (a == 'approve') {
      f.expectedDisbursementDate = this.fmt.dateOrValue(this.expectedDisbursementDate, this.fmt.dateFormat) as string;
      if (this.disbursementDetails != null) f.disbursementData = this.disbursementData();
      if (f.approvedLoanAmount == null) f.approvedLoanAmount = this.showTrancheAmountTotal;
    }
    if (a == 'glimApprove') {
      const approvalFormData: GlimApproval[] = [];
      f.approvalFormData = [];
      f.glimPrincipal = 0;
      for (let j = 0; j < this.glimAccounts.length; j++) {
        approvalFormData[j] = {
          loanId: this.approvalArray[j].childLoanId,
          approvedOnDate: this.fmt.dateOrValue(f['approvedOnDate'], this.fmt.dateFormat),
          approvedLoanAmount: this.approvalArray[j].approvedLoanAmount,
          expectedDisbursementDate: this.fmt.dateOrValue(this.expectedDisbursementDate, this.fmt.dateFormat) as string,
          locale: this.fmt.localeCode,
          dateFormat: this.fmt.dateFormat,
        };
        f.glimPrincipal += parseFloat(approvalFormData[j].approvedLoanAmount as unknown as string);
      }
      f.locale = this.fmt.localeCode;
      f.approvedLoanAmount = parseFloat(f.glimPrincipal as unknown as string);
      f.approvalFormData = approvalFormData;
      if (this.disbursementDetails != null) f.disbursementData = this.disbursementData();
      if (f.approvedLoanAmount == null) f.approvedLoanAmount = this.showTrancheAmountTotal;
    }
    if (f[this.modelName!]) f[this.modelName!] = this.fmt.dateOrValue(f[this.modelName!], this.fmt.dateFormat);
    if ((a != 'glimApprove' && a != 'undoapproval' && a != 'undodisbursal') || (a as string) === 'paycharge') {
      f.locale = this.fmt.localeCode;
      f.dateFormat = this.fmt.dateFormat;
    }
    if (['repayment', 'waiveinterest', 'writeoff', 'close-rescheduled', 'close', 'modifytransaction', 'recoverypayment', 'prepayloan'].includes(a)) {
      if (a == 'modifytransaction') {
        params.command = 'modify';
        params.transactionId = this.transactionId;
      }
      params.loanId = this.id;
      rf.transactionSave(params, f).subscribe(toLoan);
    } else if (a == 'deleteloancharge') {
      rf.loanAccountDelete({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId }, f).subscribe(toLoan);
    } else if (a === 'waivecharge') {
      rf.loanAccountSave({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId, command: 'waive' }, f).subscribe(toLoan);
    } else if (a === 'paycharge') {
      f.transactionDate = this.fmt.dateOrValue(f.transactionDate, this.fmt.dateFormat);
      rf.loanAccountSave({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId, command: 'pay' }, f).subscribe(toLoan);
    } else if (a === 'editcharge') {
      f.dueDate = this.fmt.dateOrValue(f.dueDate, this.fmt.dateFormat);
      rf.loanAccountUpdate({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId }, f).subscribe(toLoan);
    } else if (a === 'editdisbursedate') {
      f.expectedDisbursementDate = this.fmt.dateOrValue(f.expectedDisbursementDate, this.fmt.dateFormat);
      for (const i in this.disbursementDetails) {
        if (this.disbursementDetails[i].id == this.editedDisbursementId) {
          this.disbursementDetails[i].principal = f.updatedPrincipal;
          this.disbursementDetails[i].expectedDisbursementDate = this.fmt.dateOrValue(f.updatedExpectedDisbursementDate, this.fmt.dateFormat);
        }
      }
      f.updatedExpectedDisbursementDate = this.fmt.dateOrValue(f.updatedExpectedDisbursementDate, this.fmt.dateFormat);
      f.expectedDisbursementDate = this.fmt.dateOrValue(this.expectedDisbursementDate, this.fmt.dateFormat) as string;
      f.disbursementData = this.disbursementData();
      rf.editDisbursement({ loanId: this.id, disbursementId: this.disbursementId }, f).subscribe(toLoan);
    } else if (a === 'adddisbursedetails' || a === 'deletedisbursedetails') {
      f.disbursementData = this.disbursementData();
      f.expectedDisbursementDate = this.fmt.dateOrValue(this.expectedDisbursementDate, this.fmt.dateFormat) as string;
      rf.editDisbursements({ loanId: this.id }, f).subscribe(toLoan);
    } else if (a == 'Approve') {
      // unreachable branch of the legacy controller (actions are lower case): prepares the body, sends nothing
      f.expectedDisbursementDate = this.fmt.dateOrValue(this.expectedDisbursementDate, this.fmt.dateFormat) as string;
    } else if (a == 'glimApprove') {
      rf.glimCommand({ glimId: this.glimId, command: 'approve' }, f).subscribe(this.toGlimAccount);
    } else if (a == 'glimDisburse') {
      rf.glimCommand({ glimId: this.glimId, command: 'disburse' }, f).subscribe(this.toGlimAccount);
    } else if (a == 'undoapproval' || a == 'undodisbursal') {
      rf.glimCommand({ glimId: this.glimId, command: a }, f).subscribe(() => this.nav.navigate('/viewloanaccount/' + this.id));
    } else if (a == 'glimrepayment') {
      f.formDataArray = this.repaymentArray.map((r) => ({
        paymentTypeId: f.paymentTypeId,
        transactionAmount: r.transactionAmount,
        transactionDate: f['transactionDate'],
        locale: this.fmt.localeCode,
        dateFormat: this.fmt.dateFormat,
        loanId: r.childLoanId,
      }));
      rf.glimCommand({ glimId: this.glimId, command: 'glimrepayment' }, f).subscribe(this.toGlimAccount);
    } else {
      params.glimId = this.glimId;
      rf.glimCommand(params, f).subscribe(toLoan);
    }
  }

  onDateChange(): void {
    if (this.processDate) {
      const params = {
        locale: this.fmt.localeCode,
        dateFormat: this.fmt.dateFormat,
        transactionDate: this.fmt.dateOrValue(this.formData.transactionDate, this.fmt.dateFormat),
        loanId: this.id,
        command: 'prepayLoan',
      };
      this.api.transactionTemplate(params).subscribe((data) => {
        this.formData.transactionAmount = data.amount;
        if (data.penaltyChargesPortion! > 0) this.showPenaltyPortionDisplay = true;
        this.principalPortion = data.principalPortion;
        this.interestPortion = data.interestPortion;
      });
    }
  }
}
