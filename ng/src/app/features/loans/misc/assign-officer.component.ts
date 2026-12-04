import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LoanTemplate, NamedOption } from '../loans.models';
import { LegacyFormat, ScreenNav, ngjsEq } from '../common/screen-support';
import { LOANS_IMPORTS } from '../loans-imports';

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
  protected readonly fmt = inject(LegacyFormat);
  protected readonly nav = inject(ScreenNav);
  readonly ngjsEq = ngjsEq;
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
    this.nav.go('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.fmt.locale;
    this.formData.dateFormat = this.fmt.df;
    this.formData.fromLoanOfficerId = this.data!.loanOfficerId || '';
    this.formData.assignmentDate = this.fmt.date(this.formData.assignmentDate, this.fmt.df);
    this.api.loanSave({ command: 'assignloanofficer', loanId: this.id }, this.formData).subscribe((data) => {
      this.nav.go('/viewloanaccount/' + data.loanId);
    });
  }
}
