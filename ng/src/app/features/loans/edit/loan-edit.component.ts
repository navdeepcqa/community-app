import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';
import { appendUiConfig } from '../ui-config';

/** Route `#/editloanaccount/:id` (S6-R014). Port of editloanaccount.html + EditLoanAccAppController.js. */
@Component({
  selector: 'mifos-loan-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './loan-edit.component.html',
})
export class LoanEditComponent extends LegacyScreen implements OnInit {
  reverse: Any;
  strict: Any;
  /** Scope values read by the ported template. */
  @Input() id?: string;
  previewRepayment = false;
  formData: Any = {};
  chargeFormData: Any = {};
  collateralFormData: Any = {};
  collaterals: Any[] = [];
  restrictDate = new Date();
  minDate: Any = undefined;
  date: Any = {};
  rateFlag = false;
  collateralAddedDataArray: Any[] = [];
  charges: Any = [];
  response: Any;
  loanaccountinfo: Any;
  collateralOptions: Any;
  clientId: Any;
  clientName: Any;
  groupId: Any;
  groupName: Any;
  templateType: Any;
  collateralsData: Any;
  ratesEnabled: Any;
  collateralObject: Any;
  collateralId: Any;
  multiDisburseLoan: Any;
  firstChange: Any;
  rateOptions: Any;
  currentRate: Any;
  syncRepaymentsWithMeeting: Any;
  repaymentscheduleinfo: Any;

  ngOnInit(): void {
    this.resourceFactory.loanResource
      .get({ loanId: this.id, template: true, associations: 'charges,collateral,meeting,multiDisburseDetails', staffInSelectedOfficeOnly: true })
      .subscribe((data: Any) => {
        this.loanaccountinfo = data;
        this.resourceFactory.loanResource
          .get({ resourceType: 'template', templateType: 'collateral', productId: data.loanProductId, fields: 'id,loanCollateralOptions' })
          .subscribe((d: Any) => (this.collateralOptions = d.loanCollateralOptions || []));
        if (data.clientId) {
          this.clientId = data.clientId;
          this.clientName = data.clientName;
          this.formData.clientId = this.clientId;
        }
        if (data.group) {
          this.groupId = data.group.id;
          this.groupName = data.group.name;
          this.formData.groupId = this.groupId;
        }
        if (this.clientId && this.groupId) {
          this.templateType = 'jlg';
        } else if (this.groupId) {
          this.templateType = 'group';
        } else if (this.clientId) {
          this.templateType = 'individual';
        }
        this.formData.loanOfficerId = data.loanOfficerId;
        this.formData.loanPurposeId = data.loanPurposeId;
        this.formData.externalId = data.externalId;
        this.resourceFactory.clientcollateralTemplateResource.getAllCollaterals({ clientId: this.clientId }).subscribe((d: Any) => {
          this.collateralsData = d;
          if (this.loanaccountinfo.collateral) {
            for (const i in this.loanaccountinfo.collateral) {
              this.collateralsData = this.collateralsData.filter((x: Any) => x.collateralId !== this.loanaccountinfo.collateral[i].clientCollateralId);
            }
          }
        });
        this.previewClientLoanAccInfo();
        this.ratesEnabled = this.loanaccountinfo.isRatesEnabled;
      });
    appendUiConfig(this.bridge, this);
  }

  loanProductChange(loanProductId: Any): void {
    const inparams: Any = { resourceType: 'template', productId: loanProductId, templateType: this.templateType };
    if (this.clientId) {
      inparams.clientId = this.clientId;
    }
    if (this.groupId) {
      inparams.groupId = this.groupId;
    }
    inparams.staffInSelectedOfficeOnly = true;
    this.resourceFactory.loanResource.get(inparams).subscribe((data: Any) => {
      this.loanaccountinfo = data;
      this.previewClientLoanAccInfo();
    });
    this.resourceFactory.loanResource
      .get({ resourceType: 'template', templateType: 'collateral', productId: loanProductId, fields: 'id,loanCollateralOptions' })
      .subscribe((data: Any) => (this.collateralOptions = data.loanCollateralOptions || []));
  }

  addCollateral(): void {
    this.collateralAddedDataArray.push(this.collateralsData.filter((c: Any) => this.collateralFormData.collateralId == c.collateralId)[0]);
    this.collateralsData = this.collateralsData.filter((c: Any) => this.collateralFormData.collateralId != c.collateralId);
    this.collaterals.push({
      collateralId: this.collateralFormData.collateralId,
      quantity: this.collateralFormData.quantity,
      total: this.collateralFormData.total,
      totalCollateral: this.collateralFormData.totalCollateral,
    });
  }

  updateValues(): void {
    this.collateralObject = this.collateralsData.filter((c: Any) => c.collateralId == this.collateralFormData.collateralId)[0];
    this.collateralFormData.total = this.collateralFormData.quantity * this.collateralObject.basePrice;
    this.collateralFormData.totalCollateral = (this.collateralFormData.total * this.collateralObject.pctToBase) / 100.0;
  }

  deleteCollateral(index: number): void {
    this.collateralId = this.collaterals[index].collateralId;
    this.collateralObject = this.collateralAddedDataArray.filter((c: Any) => c.collateralId == this.collateralId)[0];
    this.collateralsData.push(this.collateralObject);
    this.collaterals.splice(index, 1);
  }

  previewClientLoanAccInfo(): void {
    const info = this.loanaccountinfo;
    const f = this.formData;
    this.previewRepayment = false;
    for (const i in info.charges) {
      const c = info.charges[i];
      if (c.dueDate) {
        if (c.chargeTimeType.value == 'Disbursement' || c.chargeTimeType.value == 'Tranche Disbursement') {
          c.dueDate = null;
        } else {
          c.dueDate = new Date(c.dueDate);
        }
      }
    }
    this.charges = info.charges || [];
    f.disbursementData = info.disbursementDetails || [];
    for (const i in f.disbursementData) {
      f.disbursementData[i].expectedDisbursementDate = new Date(f.disbursementData[i].expectedDisbursementDate);
    }
    if (info.timeline.submittedOnDate) f.submittedOnDate = new Date(info.timeline.submittedOnDate);
    if (info.timeline.expectedDisbursementDate) f.expectedDisbursementDate = new Date(info.timeline.expectedDisbursementDate);
    if (info.interestChargedFromDate) f.interestChargedFromDate = new Date(info.interestChargedFromDate);
    if (info.expectedFirstRepaymentOnDate) f.repaymentsStartingFromDate = new Date(info.expectedFirstRepaymentOnDate);
    this.multiDisburseLoan = info.multiDisburseLoan;
    f.productId = info.loanProductId;
    f.fundId = info.fundId;
    f.principal = info.principal;
    f.loanTermFrequency = info.termFrequency;
    f.loanTermFrequencyType = info.termPeriodFrequencyType.id;
    f.numberOfRepayments = info.numberOfRepayments;
    f.repaymentEvery = info.repaymentEvery;
    f.repaymentFrequencyType = info.repaymentFrequencyType.id;
    if (info.repaymentFrequencyNthDayType != null) f.repaymentFrequencyNthDayType = info.repaymentFrequencyNthDayType.id;
    if (info.repaymentFrequencyDayOfWeekType != null) f.repaymentFrequencyDayOfWeekType = info.repaymentFrequencyDayOfWeekType.id;
    f.interestRatePerPeriod = info.interestRatePerPeriod;
    f.interestRateFrequencyType = info.interestRateFrequencyType.id;
    f.amortizationType = info.amortizationType.id;
    f.fixedPrincipalPercentagePerInstallment = info.fixedPrincipalPercentagePerInstallment;
    f.interestType = info.interestType.id;
    f.isEqualAmortization = info.isEqualAmortization;
    f.interestCalculationPeriodType = info.interestCalculationPeriodType.id;
    f.allowPartialPeriodInterestCalcualtion = info.allowPartialPeriodInterestCalcualtion;
    f.inArrearsTolerance = info.inArrearsTolerance;
    f.graceOnPrincipalPayment = info.graceOnPrincipalPayment;
    f.graceOnInterestPayment = info.graceOnInterestPayment;
    f.graceOnArrearsAgeing = info.graceOnArrearsAgeing;
    f.transactionProcessingStrategyId = info.transactionProcessingStrategyId;
    f.graceOnInterestCharged = info.graceOnInterestCharged;
    f.syncDisbursementWithMeeting = info.syncDisbursementWithMeeting;
    f.fixedEmiAmount = info.fixedEmiAmount;
    f.maxOutstandingLoanBalance = info.maxOutstandingLoanBalance;
    f.createStandingInstructionAtDisbursement = info.createStandingInstructionAtDisbursement;
    f.isTopup = info.isTopup;
    f.loanIdToClose = info.closureLoanId;
    if (info.meeting) f.syncRepaymentsWithMeeting = true;
    if (info.linkedAccount) f.linkAccountId = info.linkedAccount.id;
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData.recalculationRestFrequencyDate) {
      this.date.recalculationRestFrequencyDate = new Date(info.interestRecalculationData.recalculationRestFrequencyDate);
    }
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData.recalculationCompoundingFrequencyDate) {
      this.date.recalculationCompoundingFrequencyDate = new Date(info.interestRecalculationData.recalculationCompoundingFrequencyDate);
    }
    f.interestRateDifferential = info.interestRateDifferential;
    f.isFloatingInterestRate = info.isFloatingInterestRate;
    f.rates = info.rates;
    this.firstChange = false;
    this.rateOptions = info.product.rates.filter((rate: Any) => !f.rates.some((added: Any) => rate.id === added.id));
    this.rateFlag = !!(f.rates && f.rates.length > 0);
  }

  rateSelected(currentRate: Any): void {
    if (currentRate && !this.checkIfRateAlreadyExist(currentRate)) {
      this.rateFlag = true;
      this.formData.rates.push(currentRate);
      this.rateOptions.splice(this.rateOptions.indexOf(currentRate), 1);
      this.currentRate = '';
      this.calculateRates();
    }
  }

  checkIfRateAlreadyExist(currentRate: Any): boolean {
    return this.formData.rates.some((rate: Any) => rate.id === currentRate.id);
  }

  calculateRates(): void {
    let total: Any = 0;
    this.formData.rates.forEach((rate: Any) => (total += rate.percentage));
    if (total === 0) {
      this.rateFlag = false;
      total = undefined;
    }
    this.formData.interestRatePerPeriod = total;
  }

  deleteRate(index: number): void {
    this.rateOptions.push(this.formData.rates[index]);
    this.formData.rates.splice(index, 1);
    this.calculateRates();
  }

  addCharge(): void {
    if (this.chargeFormData.chargeId) {
      this.resourceFactory.chargeResource.get({ chargeId: this.chargeFormData.chargeId, template: 'true' }).subscribe((data: Any) => {
        data.chargeId = data.id;
        data.id = null;
        data.amountOrPercentage = data.amount;
        this.charges.push(data);
        this.chargeFormData.chargeId = undefined;
      });
    }
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  addTranches(): void {
    this.formData.disbursementData.push({});
  }

  deleteTranches(index: number): void {
    this.formData.disbursementData.splice(index, 1);
  }

  syncRepaymentsWithMeetingchange(): void {
    if (!this.formData.syncRepaymentsWithMeeting) {
      this.formData.syncDisbursementWithMeeting = false;
    }
  }

  syncDisbursementWithMeetingchange(): void {
    if (this.formData.syncDisbursementWithMeeting) {
      this.formData.syncRepaymentsWithMeeting = true;
    }
  }

  private dates(f: Any): void {
    f.locale = this.localeCode;
    f.dateFormat = this.df;
    f.loanType = this.templateType;
    f.expectedDisbursementDate = this.dateFilter(f.expectedDisbursementDate, this.df);
    f.submittedOnDate = this.dateFilter(f.submittedOnDate, this.df);
    f.interestChargedFromDate = this.dateFilter(f.interestChargedFromDate, this.df);
    f.repaymentsStartingFromDate = this.dateFilter(f.repaymentsStartingFromDate, this.df);
  }

  previewRepayments(): void {
    const f = this.formData;
    delete f.charges;
    delete f.collateral;
    if (this.charges.length > 0) {
      f.charges = this.charges.map((c: Any) => ({ chargeId: c.chargeId, amount: c.amountOrPercentage, dueDate: this.dateFilter(c.dueDate, this.df) }));
    }
    for (const i in f.disbursementData) {
      f.disbursementData[i].expectedDisbursementDate = this.dateFilter(f.disbursementData[i].expectedDisbursementDate, this.df);
    }
    if (f.syncRepaymentsWithMeeting) {
      if (this.loanaccountinfo.calendarOptions) {
        f.calendarId = this.loanaccountinfo.calendarOptions[0].id;
      }
      this.syncRepaymentsWithMeeting = f.syncRepaymentsWithMeeting;
    }
    delete f.syncRepaymentsWithMeeting;
    this.dates(f);
    if (!this.loanaccountinfo.isLoanProductLinkedToFloatingRate) {
      delete f.interestRateDifferential;
      delete f.isFloatingInterestRate;
    }
    this.resourceFactory.loanResource.save({ command: 'calculateLoanSchedule' }, f).subscribe((data: Any) => {
      this.repaymentscheduleinfo = data;
      this.previewRepayment = true;
      f.syncRepaymentsWithMeeting = this.syncRepaymentsWithMeeting;
    });
  }

  submit(): void {
    const f = this.formData;
    delete f.charges;
    delete f.collateral;
    for (const i in f.disbursementData) {
      f.disbursementData[i].expectedDisbursementDate = this.dateFilter(f.disbursementData[i].expectedDisbursementDate, this.df);
    }
    f.charges = this.charges.map((c: Any) => ({ id: c.id, chargeId: c.chargeId, amount: c.amountOrPercentage, dueDate: this.dateFilter(c.dueDate, this.df) }));
    if (this.collaterals.length > 0) {
      f.collateral = this.collaterals.map((c: Any) => ({ clientCollateralId: c.collateralId, quantity: c.quantity * 1.0 }));
      if (this.loanaccountinfo.collateral) {
        for (const i in this.loanaccountinfo.collateral) {
          const lc = this.loanaccountinfo.collateral[i];
          this.collateralsData = this.collateralsData.filter((x: Any) => x.collateralId !== lc.clientCollateralId);
          f.collateral.push({ clientCollateralId: lc.clientCollateralId, id: lc.id, quantity: lc.quantity });
        }
      }
    }
    if (f.syncRepaymentsWithMeeting) {
      if (this.loanaccountinfo.calendarOptions) {
        f.calendarId = this.loanaccountinfo.calendarOptions[0].id;
      }
    }
    delete f.syncRepaymentsWithMeeting;
    delete f.interestRateFrequencyType;
    if (!this.loanaccountinfo.isLoanProductLinkedToFloatingRate) {
      delete f.interestRateDifferential;
      delete f.isFloatingInterestRate;
    }
    this.dates(f);
    if (this.date.recalculationRestFrequencyDate) {
      f.recalculationRestFrequencyDate = this.dateFilter(this.date.recalculationRestFrequencyDate, this.df);
    }
    if (this.date.recalculationCompoundingFrequencyDate) {
      f.recalculationCompoundingFrequencyDate = this.dateFilter(this.date.recalculationCompoundingFrequencyDate, this.df);
    }
    if (f.interestCalculationPeriodType == 0) {
      f.allowPartialPeriodInterestCalcualtion = false;
    }
    this.resourceFactory.loanResource.put({ loanId: this.id }, f).subscribe((data: Any) => this.location.path('/viewloanaccount/' + data.loanId));
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.id);
  }
}
