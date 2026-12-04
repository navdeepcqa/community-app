import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { NamedOption, RescheduleForm } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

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
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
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
    this.nav.navigate('/viewloanaccount/' + this.loanId);
  }

  submit(): void {
    const f = this.formData;
    f.loanId = this.loanId;
    f.dateFormat = this.fmt.dateFormat;
    f.locale = this.fmt.localeCode;
    f.rescheduleFromDate = this.fmt.dateOrValue(f.rescheduleFromDate, this.fmt.dateFormat);
    f.adjustedDueDate = this.fmt.dateOrValue(f.adjustedDueDate, this.fmt.dateFormat);
    f.submittedOnDate = this.fmt.dateOrValue(f.submittedOnDate, this.fmt.dateFormat);
    f.endDate = this.fmt.dateOrValue(f.endDate, this.fmt.dateFormat);
    f.rescheduleReasonComment = this.comments;
    this.api.rescheduleCommand('reschedule', {}, f).subscribe((data) => {
      this.nav.navigate('/loans/' + this.loanId + '/viewreschedulerequest/' + data.resourceId);
    });
  }
}
