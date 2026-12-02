import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loans/:loanId/viewreschedulerequest/:requestId` (S6-R029). Port of viewreschedulerequest.html + ViewRescheduleRequestController.js. */
@Component({
  selector: 'mifos-reschedule-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './reschedule-view.component.html',
})
export class RescheduleViewComponent extends LegacyScreen implements OnInit {
  @Input() loanId?: string;
  @Input() requestId?: string;
  loanRescheduleDetails: Any;
  loanTermVariationsData: Any;
  rescheduleFromDate: Any;
  submittedOnDate: Any;
  changeRepaymentDate: Any;
  introduceGracePeriods: Any;
  extendRepaymentPeriod: Any;
  adjustinterestrates: Any;
  changeFixedPrincipalPercentagePerInstallment: Any;
  changeEMI: Any;

  ngOnInit(): void {
    this.resourceFactory.loanRescheduleResource.get({ scheduleId: this.requestId }).subscribe((data: Any) => {
      this.loanRescheduleDetails = data;
      this.loanTermVariationsData = data.loanTermVariationsData;
      this.rescheduleFromDate = this.dateFilter(new Date(data.rescheduleFromDate), 'dd MMMM yyyy');
      this.submittedOnDate = this.dateFilter(new Date(data.timeline.submittedOnDate), 'dd MMMM yyyy');
      data.emichange = [];
      for (const i in this.loanTermVariationsData) {
        const v = this.loanTermVariationsData[i];
        switch (v.termType.value) {
          case 'dueDate':
            data.adjustedDueDate = this.dateFilter(v.dateValue, 'dd MMMM yyyy');
            this.changeRepaymentDate = true;
            break;
          case 'graceOnPrincipal':
            data.graceOnPrincipal = v.decimalValue;
            this.introduceGracePeriods = true;
            break;
          case 'graceOnInterest':
            data.graceOnInterest = v.decimalValue;
            this.introduceGracePeriods = true;
            break;
          case 'extendRepaymentPeriod':
            data.extraTerms = v.decimalValue;
            this.extendRepaymentPeriod = true;
            break;
          case 'interestRateForInstallment':
            data.interestRate = v.decimalValue;
            this.adjustinterestrates = true;
            break;
          case 'principalPercentagePerInstallment':
            data.newFixedPrincipalPercentagePerInstallment = v.decimalValue;
            this.changeFixedPrincipalPercentagePerInstallment = true;
            break;
          case 'emiAmount':
            data.emichange.push({ emi: v.decimalValue, instDate: this.dateFilter(v.dateValue, 'dd MMMM yyyy') });
            this.changeEMI = true;
            break;
        }
      }
    });
  }

  reject(): void {
    this.location.path('/loans/' + this.loanId + '/rejectreschedulerequest/' + this.requestId);
  }

  approve(): void {
    this.location.path('/loans/' + this.loanId + '/approvereschedulerequest/' + this.requestId);
  }

  cancel(): void {
    this.location.path('/loans/' + this.loanId + '/reschedule/');
  }

  submit(): void {
    this.location.path('/loans/' + this.loanId + '/previewloanrepaymentschedule/' + this.requestId);
  }
}
