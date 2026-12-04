import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { NamedOption, RescheduleForm } from '../loans.models';
import { LegacyFormat, ScreenNav, ngjsEq } from '../common/screen-support';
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
export class RescheduleCreateComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(LegacyFormat);
  protected readonly nav = inject(ScreenNav);
  readonly ngjsEq = ngjsEq;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  formData: RescheduleForm = { submittedOnDate: new Date() };
  rejectData: Record<string, never> = {};
  codes: NamedOption[] | undefined;
  comments: string | undefined;
  restrictDate: Date | undefined = undefined;
  changeRepaymentDate: boolean | undefined;
  introduceGracePeriods: boolean | undefined;
  extendRepaymentPeriod: boolean | undefined;
  adjustinterestrates: boolean | undefined;
  changeEMI: boolean | undefined;
  changeFixedPrincipalPercentagePerInstallment: boolean | undefined;

  ngOnInit(): void {
    this.api.rescheduleTemplate({ scheduleId: 'template' }).subscribe((data) => {
      // the legacy check reads `data.length` of an object (always undefined), so no reason is preselected
      if ((data.length as number) > 0) {
        this.formData.rescheduleReasonId = data.rescheduleReasons![0].id;
      }
      this.codes = data.rescheduleReasons;
    });
  }

  cancel(): void {
    this.nav.go('/viewloanaccount/' + this.loanId);
  }

  submit(): void {
    const f = this.formData;
    f.loanId = this.loanId;
    f.dateFormat = this.fmt.df;
    f.locale = this.fmt.locale;
    f.rescheduleFromDate = this.fmt.date(f.rescheduleFromDate, this.fmt.df);
    f.adjustedDueDate = this.fmt.date(f.adjustedDueDate, this.fmt.df);
    f.submittedOnDate = this.fmt.date(f.submittedOnDate, this.fmt.df);
    f.endDate = this.fmt.date(f.endDate, this.fmt.df);
    f.rescheduleReasonComment = this.comments;
    this.api.rescheduleCommand('reschedule', {}, f).subscribe((data) => {
      this.nav.go('/loans/' + this.loanId + '/viewreschedulerequest/' + data.resourceId);
    });
  }
}
