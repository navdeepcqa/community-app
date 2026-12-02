import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loans/:loanId/approvereschedulerequest/:requestId` (S6-R030). Port of approveloanreschedule.html + ApproveLoanRescheduleRequestController.js. */
@Component({
  selector: 'mifos-reschedule-approve',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './reschedule-approve.component.html',
})
export class RescheduleApproveComponent extends LegacyScreen {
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

  approve(): void {
    this.formData.dateFormat = this.df;
    this.formData.locale = this.localeCode;
    this.formData.approvedOnDate = this.dateFilter(this.formData.approvedOnDate, this.df);
    this.resourceFactory.loanRescheduleResource.approve({ scheduleId: this.requestId }, this.formData).subscribe(() => {
      this.location.path('/viewloanaccount/' + this.loanId);
    });
  }
}
