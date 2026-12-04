import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { LoanSchedule } from '../loans.models';
import { ScreenNav } from '../common/screen-support';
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
export class ReschedulePreviewComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly nav = inject(ScreenNav);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  @Input() requestId?: string;
  data: DynamicJson = {};

  ngOnInit(): void {
    this.api.reschedulePreview({ scheduleId: this.requestId }).subscribe((data) => (this.data = data));
  }

  reject(): void {
    this.nav.go('/loans/' + this.loanId + '/rejectreschedulerequest/' + this.requestId);
  }

  approve(): void {
    this.nav.go('/loans/' + this.loanId + '/approvereschedulerequest/' + this.requestId);
  }

  back(): void {
    this.nav.go('/loans/' + this.loanId + '/viewreschedulerequest/' + this.requestId);
  }

  submit(): void {
    /* rc-submit="submit()" without a submit() on the legacy scope */
  }
}
