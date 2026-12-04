import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LegacyFormat, ScreenNav } from '../common/screen-support';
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
export class RescheduleApproveComponent {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(LegacyFormat);
  protected readonly nav = inject(ScreenNav);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  @Input() requestId?: string;
  formData: { approvedOnDate?: Date | string; note?: string; dateFormat?: string; locale?: string } = {};
  restrictDate: Date | undefined = undefined;

  cancel(): void {
    this.nav.go('/loans/' + this.loanId + '/viewreschedulerequest/' + this.requestId);
  }

  /** `rc-submit="submit()"`: the legacy scope has no submit(), so submitting the form does nothing. */
  submit(): void {
    /* no-op, as on the baseline */
  }

  approve(): void {
    this.formData.dateFormat = this.fmt.df;
    this.formData.locale = this.fmt.locale;
    this.formData.approvedOnDate = this.fmt.date(this.formData.approvedOnDate, this.fmt.df);
    this.api.rescheduleCommand('approve', { scheduleId: this.requestId }, this.formData).subscribe(() => {
      this.nav.go('/viewloanaccount/' + this.loanId);
    });
  }
}
