import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loans/:loanId/reschedule/` (S6-R028). Port of rescheduleloans.html + RescheduleLoansRequestController.js. */
@Component({
  selector: 'mifos-reschedule-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './reschedule-create.component.html',
})
export class RescheduleCreateComponent extends LegacyScreen implements OnInit {
  @Input() loanId?: string;
  formData: Any = { submittedOnDate: new Date() };
  rejectData: Any = {};
  codes: Any;
  comments: Any;
  restrictDate: Any = undefined;
  changeRepaymentDate: Any;
  introduceGracePeriods: Any;
  extendRepaymentPeriod: Any;
  adjustinterestrates: Any;
  changeEMI: Any;
  changeFixedPrincipalPercentagePerInstallment: Any;

  ngOnInit(): void {
    this.resourceFactory.loanRescheduleResource.template({ scheduleId: 'template' }).subscribe((data: Any) => {
      // the legacy check reads `data.length` of an object (always undefined), so no reason is preselected
      if (data.length > 0) {
        this.formData.rescheduleReasonId = data.rescheduleReasons[0].id;
      }
      this.codes = data.rescheduleReasons;
    });
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.loanId);
  }

  submit(): void {
    const f = this.formData;
    f.loanId = this.loanId;
    f.dateFormat = this.df;
    f.locale = this.localeCode;
    f.rescheduleFromDate = this.dateFilter(f.rescheduleFromDate, this.df);
    f.adjustedDueDate = this.dateFilter(f.adjustedDueDate, this.df);
    f.submittedOnDate = this.dateFilter(f.submittedOnDate, this.df);
    f.endDate = this.dateFilter(f.endDate, this.df);
    f.rescheduleReasonComment = this.comments;
    this.resourceFactory.loanRescheduleResource.put({}, f).subscribe((data: Any) => {
      this.location.path('/loans/' + this.loanId + '/viewreschedulerequest/' + data.resourceId);
    });
  }
}
