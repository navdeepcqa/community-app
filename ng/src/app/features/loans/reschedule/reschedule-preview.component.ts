import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loans/:loanId/previewloanrepaymentschedule/:requestId` (S6-R032). Port of previewloanrepaymentschedule.html + PreviewLoanRepaymentScheduleController.js. */
@Component({
  selector: 'mifos-reschedule-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './reschedule-preview.component.html',
})
export class ReschedulePreviewComponent extends LegacyScreen implements OnInit {
  @Input() loanId?: string;
  @Input() requestId?: string;
  data: Any = {};

  ngOnInit(): void {
    this.resourceFactory.loanRescheduleResource.preview({ scheduleId: this.requestId }).subscribe((data: Any) => (this.data = data));
  }

  reject(): void {
    this.location.path('/loans/' + this.loanId + '/rejectreschedulerequest/' + this.requestId);
  }

  approve(): void {
    this.location.path('/loans/' + this.loanId + '/approvereschedulerequest/' + this.requestId);
  }

  override back(): void {
    this.location.path('/loans/' + this.loanId + '/viewreschedulerequest/' + this.requestId);
  }

  submit(): void {
    /* rc-submit="submit()" without a submit() on the legacy scope */
  }
}
