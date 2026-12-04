import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/loans/:loanId/rejectreschedulerequest/:requestId` (S6-R031). Port of rejectloanreschedule.html + RejectLoanRescheduleRequestController.js. */
@Component({
  selector: 'mifos-reschedule-reject',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './reschedule-reject.component.html',
})
export class RescheduleRejectComponent {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  @Input() requestId?: string;
  formData: { rejectedOnDate?: Date | string; note?: string; dateFormat?: string; locale?: string } = {};
  restrictDate: Date | undefined = undefined;

  cancel(): void {
    this.nav.navigate('/loans/' + this.loanId + '/viewreschedulerequest/' + this.requestId);
  }

  /** `rc-submit="submit()"`: the legacy scope has no submit(), so submitting the form does nothing. */
  submit(): void {
    /* no-op, as on the baseline */
  }

  reject(): void {
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.locale = this.fmt.localeCode;
    this.formData.rejectedOnDate = this.fmt.dateOrValue(this.formData.rejectedOnDate, this.fmt.dateFormat);
    this.api.rescheduleCommand('reject', { scheduleId: this.requestId }, this.formData).subscribe(() => {
      this.nav.navigate('/viewloanaccount/' + this.loanId);
    });
  }
}
