import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/**
 * Routes `#/loanaccount/:id/:action`, `#/loanaccountcharge/:id/:action/:chargeId`,
 * `#/loandisbursedetail/:id/:action/:disbursementId` and `#/loandisbursedetail/:id/:action` (S6-R009, R011–R013).
 * Port of loanaccountactions.html + LoanAccountActionsController.js: approve, reject, withdraw, undo approval, disburse
 * (also to savings), undo disbursal, repayment, prepay, waive interest, write-off, close (as rescheduled), unassign loan
 * officer, modify transaction, loan charge waive/pay/edit/delete, recover guarantees, tranche add/edit/delete — each with
 * the same request as the baseline, plus the entity data-table steps of the wizard.
 */
@Component({
  selector: 'mifos-loan-actions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './loan-actions.component.html',
})
export class LoanActionsComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  @Input('action') actionParam?: string;
  @Input() chargeId?: string;
  @Input() disbursementId?: string;
  /** `?transactionId=` (modify transaction). */
  @Input() transactionId?: string;

  action = '';
  formData: Any = {};
  entityformData: Any = { datatables: {} };
  showDateField = true;
  showNoteField = true;
  showAmountField = false;
  restrictDate = new Date();
  minDate: Any = undefined;
  isTransaction = false;
  showPaymentDetails = false;
  paymentTypes: Any[] = [];
  form: Any = { expectedDisbursementDate: [] };
  disbursementDetails: Any = [];
  showTrancheAmountTotal = 0;
  processDate = false;
  submittedDatatables: Any[] = [];
  private submitStatus: Any[] = [];

  taskPermissionName: Any;
  title: Any;
  labelName: Any;
  modelName: Any;
  showApprovalAmount: Any;
  approveTranches: Any;
  productId: Any;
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
  entityDatatableChecks: Any;
  datatables: Any;
  isEntityDatatables: Any;
  isCenter: Any;
  /** `scope.id` of the edited disbursement. */
  editedDisbursementId: Any;

  get accountId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.action = this.actionParam || '';
    const rf = this.resourceFactory;
    const id = this.id;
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
        rf.LoanAccountResource.getLoanAccountDetails({ loanId: id, associations: 'multiDisburseDetails' }).subscribe((data: Any) => {
          this.form.expectedDisbursementDate = new Date(data.timeline.expectedDisbursementDate);
          this.productId = data.loanProductId;
          if (data.disbursementDetails != '') {
            this.disbursementDetails = data.disbursementDetails;
            this.approveTranches = true;
          }
          for (const i in data.disbursementDetails) {
            this.disbursementDetails[i].expectedDisbursementDate = new Date(data.disbursementDetails[i].expectedDisbursementDate);
            this.disbursementDetails[i].principal = data.disbursementDetails[i].principal;
            this.showTrancheAmountTotal += Number(data.disbursementDetails[i].principal);
          }
          this.fetchEntities('m_loan', 'APPROVE', this.productId);
        });
        break;
      case 'reject':
        this.dateAction('label.heading.rejectloanaccount', 'label.input.rejectedondate', 'rejectedOnDate', 'REJECT_LOAN');
        this.fetchEntities('m_loan', 'REJECTED');
        break;
      case 'withdrawnByApplicant':
        this.dateAction('label.heading.withdrawloanaccount', 'label.input.withdrawnondate', 'withdrawnOnDate', 'WITHDRAW_LOAN');
        this.fetchEntities('m_loan', 'WITHDRAWN');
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
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: 'disburse' }).subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) {
            this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          }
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
        this.fetchEntities('m_loan', 'DISBURSE');
        break;
      case 'disbursetosavings':
        this.modelName = 'actualDisbursementDate';
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: 'disburseToSavings' }).subscribe((data: Any) => {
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
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: 'repayment' }).subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) {
            this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          }
          this.formData.transactionAmount = data.amount;
          this.formData[this.modelName] = new Date(data.date) || new Date();
          if (data.penaltyChargesPortion > 0) {
            this.showPenaltyPortionDisplay = true;
          }
        });
        this.title = 'label.heading.loanrepayments';
        this.labelName = 'label.input.transactiondate';
        this.isTransaction = true;
        this.showAmountField = true;
        this.taskPermissionName = 'REPAYMENT_LOAN';
        break;
      case 'prepayloan':
        this.modelName = 'transactionDate';
        this.formData.transactionDate = new Date();
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: 'prepayLoan' }).subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) {
            this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          }
          this.formData.transactionAmount = data.amount;
          if (data.penaltyChargesPortion > 0) {
            this.showPenaltyPortionDisplay = true;
          }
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
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: 'waiveinterest' }).subscribe((data: Any) => {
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
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: 'writeoff' }).subscribe((data: Any) => {
          this.formData[this.modelName] = new Date(data.date) || new Date();
          this.writeOffAmount = data.amount;
          this.isLoanWriteOff = true;
        });
        this.title = 'label.heading.writeoffloanaccount';
        this.labelName = 'label.input.writeoffondate';
        this.taskPermissionName = 'WRITEOFF_LOAN';
        this.fetchEntities('m_loan', 'WRITE_OFF');
        break;
      case 'close-rescheduled':
      case 'close':
        this.modelName = 'transactionDate';
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: this.action }).subscribe((data: Any) => {
          this.formData[this.modelName] = new Date(data.date) || new Date();
        });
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
            if (data.paymentDetailData.paymentType) {
              this.formData.paymentTypeId = data.paymentDetailData.paymentType.id;
            }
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
        this.showDelete = true;
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = 'DELETE_LOANCHARGE';
        break;
      case 'recoverguarantee':
        this.showDelete = true;
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = 'RECOVERGUARANTEES_LOAN';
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
          if (data.dueDate) {
            this.formData.transactionDate = new Date(data.dueDate);
          }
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
          this.form.expectedDisbursementDate = new Date(data.timeline.expectedDisbursementDate);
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
        rf.loanTrxnsTemplateResource.get({ loanId: id, command: 'recoverypayment' }).subscribe((data: Any) => {
          this.paymentTypes = data.paymentTypeOptions;
          if (data.paymentTypeOptions.length > 0) {
            this.formData.paymentTypeId = data.paymentTypeOptions[0].id;
          }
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
          if (adding) {
            this.addDisburseDetails = true;
          } else {
            this.deleteDisburseDetails = true;
          }
          this.formData.approvedLoanAmount = data.approvedPrincipal;
          this.form.expectedDisbursementDate = new Date(data.timeline.expectedDisbursementDate);
          if (data.disbursementDetails != '') {
            this.disbursementDetails = data.disbursementDetails;
          }
          if (this.disbursementDetails.length > 0) {
            for (const i in this.disbursementDetails) {
              this.disbursementDetails[i].expectedDisbursementDate = new Date(this.disbursementDetails[i].expectedDisbursementDate);
            }
          }
          if (adding) {
            this.disbursementDetails.push({});
          }
        });
        this.title = adding ? 'label.heading.adddisbursedetails' : 'label.heading.deletedisbursedetails';
        this.showNoteField = false;
        this.showDateField = false;
        this.taskPermissionName = 'UPDATE_DISBURSEMENTDETAIL';
        break;
      }
    }
  }

  private dateAction(title: string, label: string, model: string, permission: string): void {
    this.title = title;
    this.labelName = label;
    this.modelName = model;
    this.formData[model] = new Date();
    this.taskPermissionName = permission;
  }

  /** `rootScope.RequestEntities`: the entity data-table checks configured for this loan status become wizard steps. */
  private requestEntities(entity: string, status: string, productId: Any): void {
    this.resourceFactory.entityDatatableChecksResource.getAll({ limit: -1 }).subscribe((response: Any) => {
      const checks = (response.pageItems ?? []).filter((datatable: Any) => {
        const specificProduct = datatable.entity == entity && datatable.status.value == status && datatable.productId == productId;
        const allProducts = datatable.entity == entity && datatable.status.value == status;
        return datatable.productId ? specificProduct : allProducts;
      });
      this.entityDatatableChecks = checks.map((c: Any) => c.datatableName);
      this.datatables = [];
      let k = 0;
      for (const entitytable of this.entityDatatableChecks) {
        this.resourceFactory.DataTablesResource.getTableDetails({ datatablename: entitytable, entityId: this.id, genericResultSet: 'true' }).subscribe(
          (data: Any) => {
            data.registeredTableName = entitytable;
            let colName = data.columnHeaders[0].columnName;
            if (colName == 'id') {
              data.columnHeaders.splice(0, 1);
            }
            colName = data.columnHeaders[0].columnName;
            if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
              data.columnHeaders.splice(0, 1);
              this.isCenter = colName == 'center_id';
            }
            data.noData = data.data.length == 0;
            if (data.noData) {
              this.datatables.push(data);
              this.entityformData.datatables[k] = { data: {} };
              this.submitStatus[k] = 'save';
              for (const header of data.columnHeaders) {
                this.entityformData.datatables[k].data[header.columnName] = '';
              }
              k++;
              this.isEntityDatatables = true;
            }
          },
        );
      }
    });
  }

  fetchEntities(entity: string, status: string, productId?: Any): void {
    if (!productId) {
      this.resourceFactory.LoanAccountResource.getLoanAccountDetails({ loanId: this.id }).subscribe((data: Any) => {
        this.productId = data.loanProductId;
        this.requestEntities(entity, status, this.productId);
      });
    } else {
      this.requestEntities(entity, status, productId);
    }
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.id);
  }

  addTrancheAmounts(): void {
    this.showTrancheAmountTotal = 0;
    for (const i in this.disbursementDetails) {
      this.showTrancheAmountTotal += Number(this.disbursementDetails[i].principal);
    }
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
    const params: Any = { command: this.action };
    const toLoan = (data: Any) => this.location.path('/viewloanaccount/' + data.loanId);
    if (this.action == 'recoverguarantee') {
      params.command = 'recoverGuarantees';
    }
    if (this.action == 'approve') {
      f.expectedDisbursementDate = this.dateFilter(this.form.expectedDisbursementDate, this.df);
      if (this.disbursementDetails != null) {
        f.disbursementData = this.disbursementData();
        console.log('DISBURSEMENT DATA', f.expectedDisbursementDate);
      }
      if (f.approvedLoanAmount == null) {
        f.approvedLoanAmount = this.showTrancheAmountTotal;
      }
    }
    if (f[this.modelName]) {
      f[this.modelName] = this.dateFilter(f[this.modelName], this.df);
    }
    const act: string = this.action;
    // same condition as the legacy controller (the `paycharge` clause is redundant there too)
    if ((act != 'undoapproval' && act != 'undodisbursal') || (act as Any) === 'paycharge') {
      f.locale = this.localeCode;
      f.dateFormat = this.df;
    }
    const a = this.action;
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
      f.disbursementData = [];
      f.updatedExpectedDisbursementDate = this.dateFilter(f.updatedExpectedDisbursementDate, this.df);
      f.expectedDisbursementDate = this.dateFilter(this.form.expectedDisbursementDate, this.df);
      f.disbursementData = this.disbursementData();
      rf.LoanEditDisburseResource.update({ loanId: this.id, disbursementId: this.disbursementId }, f).subscribe(toLoan);
    } else if (a === 'adddisbursedetails' || a === 'deletedisbursedetails') {
      f.disbursementData = this.disbursementData();
      f.expectedDisbursementDate = this.dateFilter(this.form.expectedDisbursementDate, this.df);
      rf.LoanAddTranchesResource.update({ loanId: this.id }, f).subscribe(toLoan);
    } else {
      params.loanId = this.id;
      rf.LoanAccountResource.save(params, f).subscribe(toLoan);
    }
  }

  /** wizard on-finish: save/update each entity data-table step in order, then submit the action. */
  submitDatatable(): void {
    if (!this.datatables) {
      this.submit();
      return;
    }
    const count = Object.keys(this.entityformData.datatables).length;
    const step = (cnt: number): void => {
      if (cnt >= count) {
        this.submit();
        return;
      }
      const formData = this.entityformData.datatables[cnt];
      formData.registeredTableName = this.datatables[cnt].registeredTableName;
      const params = { datatablename: formData.registeredTableName, entityId: this.id, genericResultSet: 'true' };
      Object.assign(formData.data, { dateFormat: this.df, locale: this.localeCode });
      const action = this.submitStatus[cnt];
      this.resourceFactory.DataTablesResource[action](params, formData.data).subscribe({
        next: () => {
          this.submitStatus[cnt] = 'update';
          this.submittedDatatables.push(this.datatables[cnt].registeredTableName);
          step(cnt + 1);
        },
        error: () => undefined,
      });
    };
    step(0);
  }

  fieldType(type: Any): string {
    let fieldType = '';
    if (type) {
      if (type == 'CODELOOKUP' || type == 'CODEVALUE') fieldType = 'SELECT';
      else if (type == 'DATE') fieldType = 'DATE';
      else if (type == 'DATETIME') fieldType = 'DATETIME';
      else if (type == 'BOOLEAN') fieldType = 'BOOLEAN';
      else fieldType = 'TEXT';
    }
    return fieldType;
  }

  /** `$watch('formData.transactionDate')`: refresh the prepayment amounts for the new date. */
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
        if (data.penaltyChargesPortion > 0) {
          this.showPenaltyPortionDisplay = true;
        }
        this.principalPortion = data.principalPortion;
        this.interestPortion = data.interestPortion;
      });
    }
  }
}
