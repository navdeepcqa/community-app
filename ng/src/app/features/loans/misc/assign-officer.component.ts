import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LoanTemplate, NamedOption } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/assignloanofficer/:id` (S6-R022). Port of assignloanofficer.html + AssignLoanOfficerController.js. */
@Component({
  selector: 'mifos-assign-loan-officer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './assign-officer.component.html',
})
export class AssignLoanOfficerComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  loanOfficers: NamedOption[] = [];
  formData: { assignmentDate?: Date | string; toLoanOfficerId?: number; locale?: string; dateFormat?: string; fromLoanOfficerId?: number | string } = {
    assignmentDate: new Date(),
  };
  restrictDate = new Date();
  data: LoanTemplate | undefined;

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    const fields = 'id,loanOfficerId,loanOfficerOptions';
    this.api.loanGet({ loanId: this.id, template: true, fields, staffInSelectedOfficeOnly: true }).subscribe((data) => {
      if (data.loanOfficerOptions) {
        this.loanOfficers = data.loanOfficerOptions;
        this.formData.toLoanOfficerId = data.loanOfficerOptions[0].id;
      }
      this.data = data;
    });
  }

  cancel(): void {
    this.nav.navigate('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.fromLoanOfficerId = this.data!.loanOfficerId || '';
    this.formData.assignmentDate = this.fmt.dateOrValue(this.formData.assignmentDate, this.fmt.dateFormat);
    this.api.loanSave({ command: 'assignloanofficer', loanId: this.id }, this.formData).subscribe((data) => {
      this.nav.navigate('/viewloanaccount/' + data.loanId);
    });
  }
}
