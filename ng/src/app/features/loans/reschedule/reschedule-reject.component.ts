import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loans/:loanId/rejectreschedulerequest/:requestId` (S6-R031). Port of rejectloanreschedule.html + RejectLoanRescheduleRequestController.js. */
@Component({
  selector: 'mifos-reschedule-reject',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './reschedule-reject.component.html',
})
export class RescheduleRejectComponent extends LegacyScreen {
  @Input() loanId?: string;
  @Input() requestId?: string;
  formData: Any = {};
  restrictDate: Any = undefined;

  cancel(): void {
    this.location.path('/loans/' + this.loanId + '/viewreschedulerequest/' + this.requestId);
  }

  /** `rc-submit="submit()"`: the legacy scope has no submit(), so submitting the form does nothing. */
  submit(): void {
    /* no-op, as on the baseline */
  }

  reject(): void {
    this.formData.dateFormat = this.df;
    this.formData.locale = this.localeCode;
    this.formData.rejectedOnDate = this.dateFilter(this.formData.rejectedOnDate, this.df);
    this.resourceFactory.loanRescheduleResource.reject({ scheduleId: this.requestId }, this.formData).subscribe(() => {
      this.location.path('/viewloanaccount/' + this.loanId);
    });
  }
}
