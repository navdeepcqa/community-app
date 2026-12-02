import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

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
export class GlimActionsComponent extends LegacyScreen implements OnInit {
  showpaymentDescriptionField: Any;
  showvoucherNumberField: Any;
  /** Child loan id. */
  @Input() id?: string;
  @Input('action') actionParam?: string;
  @Input() glimId?: string;
  @Input() groupId?: string;
  @Input() chargeId?: string;
  @Input() disbursementId?: string;
  @Input() transactionId?: string;

  action = '';
  formData: Any = {};
  showDateField = true;
  showNoteField = true;
  showAmountField = false;
  restrictDate = new Date();
  minDate: Any = undefined;
  isTransaction = false;
  showPaymentDetails = false;
  paymentTypes: Any[] = [];
  expectedDisbursementDate: Any = [];
  disbursementDetails: Any = [];
  showTrancheAmountTotal = 0;
  processDate = false;

  taskPermissionName: Any;
  title: Any;
  labelName: Any;
  modelName: Any;
  showApprovalAmount: Any;
  showApprovalTable: Any;
  showDisbursalTable: Any;
  showRepaymentTable: Any;
  approvalArray: Any[] = [];
  glimAccounts: Any[] = [];
  glimRepaymentAccounts: Any[] = [];
  repaymentArray: Any[] = [];
  totalLoanAmount = 0;
  approvalFormData: Any[] = [];
  approveTranches: Any;
  showEMIAmountField: Any;
  showPenaltyPortionDisplay: Any;
  principalPortion: Any;
  interestPortion: Any;
  feeChargesPortion: Any;
  writeOffAmount: Any;
  isLoanWriteOff: Any;
  showDelete: Any;
  installmentCharges: Any;
  installmentchargeField: Any;
  showwaiveforspecicficduedate: Any;
  paymentDatefield: Any;
  showEditChargeAmount: Any;
  showEditChargeDueDate: Any;
  showEditDisburseDate: Any;
  addDisburseDetails: Any;
  deleteDisburseDetails: Any;
  editedDisbursementId: Any;

  get accountId(): string | undefined {
    return this.id;
  }

  /** Rows of the GLIM approval/disbursal table (childPrincipalAmount → approvedLoanAmount). */
  private loadGlimAccounts(): void {
    this.approvalArray = [];
    this.glimAccounts = [];
    this.totalLoanAmount = 0;
    this.resourceFactory.glimLoanTemplate.get({ glimId: this.glimId }).subscribe((data: Any) => {
      this.glimAccounts = data;
      this.approvalArray = [];
      for (let i = 0; i < data.length; i++) {
        this.approvalArray.push({
          parentAccountNo: data[i].parentAccountNo,
          clientName: data[i].clientName,
          childLoanId: data[i].childLoanId,
          childLoanAccountNo: data[i].childLoanAccountNo,
          approvedLoanAmount: parseFloat(data[i].childPrincipalAmount),
        });
        this.totalLoanAmount += parseFloat(data[i].childPrincipalAmount);
      }
    });
  }

  ngOnInit(): void {
    this.action = this.actionParam || '';
    const rf = this.resourceFactory;
    const id = this.id;
    const trxTemplate = (command: string) => rf.loanTrxnsTemplateResource.get({ loanId: id, command });
    switch (this.action) {
      case 'approve':
        this.taskPermissionName = 'APPROVE_LOAN';
        rf.loanTemplateResource.get({ loanId: id, templateType: 'approval' }).subscribe((data: Any) => {
          this.title = 'label.heading.approveloanaccount';
          this.labelName = 'label.input.approvedondate';
          this.modelName = 'approvedOnDate';
          this.formData[this.modelName] = new Date();
          this.showApprovalAmount = true;
          this.formData.approvedLoanAmount = data.approvalAmount;
        });
        this.loadTranches(true);
        break;
      case 'glimApprove':
        this.taskPermissionName = 'APPROVE_LOAN';
        this.showApprovalTable = true;
        this.approvalFormData = [];
        rf.loanTemplateResource.get({ loanId: id, templateType: 'approval' }).subscribe((data: Any) => {
          this.title = 'label.heading.approveloanaccount';
          this.labelName = 'label.input.approvedondate';
          this.modelName = 'approvedOnDate';
          this.formData[this.modelName] = new Date();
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
        trxTemplate('disburse').subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName] = new Date();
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
        trxTemplate('disburse').subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          this.formData[this.modelName] = new Date();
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
        trxTemplate('disburseToSavings').subscribe((data: Any) => {
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName] = new Date();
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
        trxTemplate('repayment').subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName] = new Date(data.date) || new Date();
          if (data.penaltyChargesPortion > 0) this.showPenaltyPortionDisplay = true;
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
        trxTemplate('repayment').subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          this.formData[this.modelName] = new Date(data.date) || new Date();
          if (data.penaltyChargesPortion > 0) this.showPenaltyPortionDisplay = true;
        });
        rf.glimLoanTemplate.get({ glimId: this.glimId }).subscribe((data: Any) => {
          this.glimRepaymentAccounts = data;
          this.repaymentArray = [];
          // like the legacy loop (`var temp`), every per-loan amount callback writes to the last row
          let temp: Any = {};
          for (let i = 0; i < data.length; i++) {
            temp = { parentAccountNo: data[i].parentAccountNo, clientName: data[i].clientName, childLoanId: data[i].childLoanId, childLoanAccountNo: data[i].childLoanAccountNo };
            rf.loanTrxnsTemplateResource.get({ loanId: data[i].childLoanId, command: 'repayment' }).subscribe((data1: Any) => {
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
        trxTemplate('prepayLoan').subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          this.formData.transactionAmount = data.amount;
          if (data.penaltyChargesPortion > 0) this.showPenaltyPortionDisplay = true;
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
        trxTemplate('waiveinterest').subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName] = new Date(data.date) || new Date();
        });
        this.title = 'label.heading.loanwaiveinterest';
        this.labelName = 'label.input.interestwaivedon';
        this.showAmountField = true;
        this.taskPermissionName = 'WAIVEINTERESTPORTION_LOAN';
        break;
      case 'writeoff':
        this.modelName = 'transactionDate';
        trxTemplate('writeoff').subscribe((data: Any) => {
          this.formData[this.modelName] = new Date(data.date) || new Date();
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
        trxTemplate(this.action).subscribe((data: Any) => (this.formData[this.modelName] = new Date(data.date) || new Date()));
        this.title = this.action === 'close' ? 'label.heading.closeloanaccount' : 'label.heading.closeloanaccountasrescheduled';
        this.labelName = 'label.input.closedondate';
        this.taskPermissionName = this.action === 'close' ? 'CLOSE_LOAN' : 'CLOSEASRESCHEDULED_LOAN';
        break;
      case 'unassignloanofficer':
        this.title = 'label.heading.unassignloanofficer';
        this.labelName = 'label.input.loanofficerunassigneddate';
        this.modelName = 'unassignedDate';
        this.showNoteField = false;
        this.formData[this.modelName] = new Date();
        this.taskPermissionName = 'REMOVELOANOFFICER_LOAN';
        break;
      case 'modifytransaction':
        rf.loanTrxnsResource.get({ loanId: id, transactionId: this.transactionId, template: 'true' }).subscribe((data: Any) => {
          this.title = 'label.heading.editloanaccounttransaction';
          this.labelName = 'label.input.transactiondate';
          this.modelName = 'transactionDate';
          this.paymentTypes = data.paymentTypeOptions || [];
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName] = new Date(data.date) || new Date();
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
        rf.LoanAccountResource.get({ loanId: id, resourceType: 'charges', chargeId: this.chargeId }).subscribe((data: Any) => {
          if (data.chargeTimeType.value !== 'Specified due date' && data.installmentChargeData) {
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
        rf.LoanAccountResource.get({ loanId: id, resourceType: 'charges', chargeId: this.chargeId, command: 'pay' }).subscribe((data: Any) => {
          if (data.dueDate) this.formData.transactionDate = new Date(data.dueDate);
          if (data.chargeTimeType.value === 'Instalment Fee' && data.installmentChargeData) {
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
        rf.LoanAccountResource.get({ loanId: id, resourceType: 'charges', chargeId: this.chargeId }).subscribe((data: Any) => {
          if (data.amountOrPercentage) {
            this.showEditChargeAmount = true;
            this.formData.amount = data.amountOrPercentage;
            if (data.dueDate) {
              this.formData.dueDate = new Date(data.dueDate);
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
        rf.LoanAccountResource.getLoanAccountDetails({ loanId: id, associations: 'multiDisburseDetails' }).subscribe((data: Any) => {
          this.showEditDisburseDate = true;
          this.formData.approvedLoanAmount = data.approvedPrincipal;
          this.expectedDisbursementDate = new Date(data.timeline.expectedDisbursementDate);
          for (const i in data.disbursementDetails) {
            if (this.disbursementId == data.disbursementDetails[i].id) {
              this.formData.updatedExpectedDisbursementDate = new Date(data.disbursementDetails[i].expectedDisbursementDate);
              this.formData.updatedPrincipal = data.disbursementDetails[i].principal;
              this.editedDisbursementId = data.disbursementDetails[i].id;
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
        trxTemplate('recoverypayment').subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName] = new Date();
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
        rf.LoanAccountResource.getLoanAccountDetails({ loanId: id, associations: 'multiDisburseDetails' }).subscribe((data: Any) => {
          if (adding) this.addDisburseDetails = true;
          else this.deleteDisburseDetails = true;
          this.formData.approvedLoanAmount = data.approvedPrincipal;
          this.expectedDisbursementDate = new Date(data.timeline.expectedDisbursementDate);
          if (data.disbursementDetails != '') this.disbursementDetails = data.disbursementDetails;
          for (const i in this.disbursementDetails) {
            this.disbursementDetails[i].expectedDisbursementDate = new Date(this.disbursementDetails[i].expectedDisbursementDate);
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
    this.resourceFactory.LoanAccountResource.getLoanAccountDetails({ loanId: this.id, associations: 'multiDisburseDetails' }).subscribe((data: Any) => {
      this.expectedDisbursementDate = new Date(data.timeline.expectedDisbursementDate);
      if (data.disbursementDetails != '') {
        this.disbursementDetails = data.disbursementDetails;
        this.approveTranches = approve;
      }
      for (const i in data.disbursementDetails) {
        this.disbursementDetails[i].expectedDisbursementDate = new Date(data.disbursementDetails[i].expectedDisbursementDate);
        this.disbursementDetails[i].principal = data.disbursementDetails[i].principal;
        this.showTrancheAmountTotal += Number(data.disbursementDetails[i].principal);
      }
    });
  }

  private dateAction(title: string, label: string, model: string, permission: string): void {
    this.title = title;
    this.labelName = label;
    this.modelName = model;
    this.formData[model] = new Date();
    this.taskPermissionName = permission;
  }

  private toGlimAccount = () => this.location.path('/viewglimaccount/' + this.groupId + '/' + this.id + '/' + this.glimId);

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

  private disbursementData(): Any[] {
    const out: Any[] = [];
    for (const i in this.disbursementDetails) {
      const d = this.disbursementDetails[i];
      out.push({ id: d.id, principal: d.principal, expectedDisbursementDate: this.dateFilter(d.expectedDisbursementDate, this.df), loanChargeId: d.loanChargeId });
    }
    return out;
  }

  submit(): void {
    this.processDate = false;
    const f = this.formData;
    const rf = this.resourceFactory;
    const a: string = this.action;
    const params: Any = { command: a };
    const toLoan = (data: Any) => this.location.path('/viewloanaccount/' + data.loanId);
    if (a == 'recoverguarantee') params.command = 'recoverGuarantees';
    if (a == 'approve') {
      f.expectedDisbursementDate = this.dateFilter(this.expectedDisbursementDate, this.df);
      if (this.disbursementDetails != null) f.disbursementData = this.disbursementData();
      if (f.approvedLoanAmount == null) f.approvedLoanAmount = this.showTrancheAmountTotal;
    }
    if (a == 'glimApprove') {
      const approvalFormData: Any[] = [];
      f.approvalFormData = [];
      f.glimPrincipal = 0;
      for (let j = 0; j < this.glimAccounts.length; j++) {
        approvalFormData[j] = {
          loanId: this.approvalArray[j].childLoanId,
          approvedOnDate: this.dateFilter(f['approvedOnDate'], this.df),
          approvedLoanAmount: this.approvalArray[j].approvedLoanAmount,
          expectedDisbursementDate: this.dateFilter(this.expectedDisbursementDate, this.df),
          locale: this.localeCode,
          dateFormat: this.df,
        };
        f.glimPrincipal += parseFloat(approvalFormData[j].approvedLoanAmount);
      }
      f.locale = this.localeCode;
      f.approvedLoanAmount = parseFloat(f.glimPrincipal);
      f.approvalFormData = approvalFormData;
      if (this.disbursementDetails != null) f.disbursementData = this.disbursementData();
      if (f.approvedLoanAmount == null) f.approvedLoanAmount = this.showTrancheAmountTotal;
    }
    if (f[this.modelName]) f[this.modelName] = this.dateFilter(f[this.modelName], this.df);
    if ((a != 'glimApprove' && a != 'undoapproval' && a != 'undodisbursal') || (a as Any) === 'paycharge') {
      f.locale = this.localeCode;
      f.dateFormat = this.df;
    }
    if (['repayment', 'waiveinterest', 'writeoff', 'close-rescheduled', 'close', 'modifytransaction', 'recoverypayment', 'prepayloan'].includes(a)) {
      if (a == 'modifytransaction') {
        params.command = 'modify';
        params.transactionId = this.transactionId;
      }
      params.loanId = this.id;
      rf.loanTrxnsResource.save(params, f).subscribe(toLoan);
    } else if (a == 'deleteloancharge') {
      rf.LoanAccountResource.delete({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId }, f).subscribe(toLoan);
    } else if (a === 'waivecharge') {
      rf.LoanAccountResource.save({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId, command: 'waive' }, f).subscribe(toLoan);
    } else if (a === 'paycharge') {
      f.transactionDate = this.dateFilter(f.transactionDate, this.df);
      rf.LoanAccountResource.save({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId, command: 'pay' }, f).subscribe(toLoan);
    } else if (a === 'editcharge') {
      f.dueDate = this.dateFilter(f.dueDate, this.df);
      rf.LoanAccountResource.update({ loanId: this.id, resourceType: 'charges', chargeId: this.chargeId }, f).subscribe(toLoan);
    } else if (a === 'editdisbursedate') {
      f.expectedDisbursementDate = this.dateFilter(f.expectedDisbursementDate, this.df);
      for (const i in this.disbursementDetails) {
        if (this.disbursementDetails[i].id == this.editedDisbursementId) {
          this.disbursementDetails[i].principal = f.updatedPrincipal;
          this.disbursementDetails[i].expectedDisbursementDate = this.dateFilter(f.updatedExpectedDisbursementDate, this.df);
        }
      }
      f.updatedExpectedDisbursementDate = this.dateFilter(f.updatedExpectedDisbursementDate, this.df);
      f.expectedDisbursementDate = this.dateFilter(this.expectedDisbursementDate, this.df);
      f.disbursementData = this.disbursementData();
      rf.LoanEditDisburseResource.update({ loanId: this.id, disbursementId: this.disbursementId }, f).subscribe(toLoan);
    } else if (a === 'adddisbursedetails' || a === 'deletedisbursedetails') {
      f.disbursementData = this.disbursementData();
      f.expectedDisbursementDate = this.dateFilter(this.expectedDisbursementDate, this.df);
      rf.LoanAddTranchesResource.update({ loanId: this.id }, f).subscribe(toLoan);
    } else if (a == 'Approve') {
      // unreachable branch of the legacy controller (actions are lower case): prepares the body, sends nothing
      f.expectedDisbursementDate = this.dateFilter(this.expectedDisbursementDate, this.df);
    } else if (a == 'glimApprove') {
      rf.glimLoan.post({ glimId: this.glimId, command: 'approve' }, f).subscribe(this.toGlimAccount);
    } else if (a == 'glimDisburse') {
      rf.glimLoan.post({ glimId: this.glimId, command: 'disburse' }, f).subscribe(this.toGlimAccount);
    } else if (a == 'undoapproval' || a == 'undodisbursal') {
      rf.glimLoan.post({ glimId: this.glimId, command: a }, f).subscribe(() => this.location.path('/viewloanaccount/' + this.id));
    } else if (a == 'glimrepayment') {
      f.formDataArray = this.repaymentArray.map((r: Any) => ({
        paymentTypeId: f.paymentTypeId,
        transactionAmount: r.transactionAmount,
        transactionDate: f['transactionDate'],
        locale: this.localeCode,
        dateFormat: this.df,
        loanId: r.childLoanId,
      }));
      rf.glimLoan.save({ glimId: this.glimId, command: 'glimrepayment' }, f).subscribe(this.toGlimAccount);
    } else {
      params.glimId = this.glimId;
      rf.glimLoan.save(params, f).subscribe(toLoan);
    }
  }

  onDateChange(): void {
    if (this.processDate) {
      const params: Any = {
        locale: this.localeCode,
        dateFormat: this.df,
        transactionDate: this.dateFilter(this.formData.transactionDate, this.df),
        loanId: this.id,
        command: 'prepayLoan',
      };
      this.resourceFactory.loanTrxnsTemplateResource.get(params).subscribe((data: Any) => {
        this.formData.transactionAmount = data.amount;
        if (data.penaltyChargesPortion > 0) this.showPenaltyPortionDisplay = true;
        this.principalPortion = data.principalPortion;
        this.interestPortion = data.interestPortion;
      });
    }
  }
}
