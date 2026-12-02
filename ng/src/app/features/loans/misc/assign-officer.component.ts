import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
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
export class AssignLoanOfficerComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  loanOfficers: Any[] = [];
  formData: Any = { assignmentDate: new Date() };
  restrictDate = new Date();
  data: Any;

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    const fields = 'id,loanOfficerId,loanOfficerOptions';
    this.resourceFactory.loanResource.get({ loanId: this.id, template: true, fields, staffInSelectedOfficeOnly: true }).subscribe((data: Any) => {
      if (data.loanOfficerOptions) {
        this.loanOfficers = data.loanOfficerOptions;
        this.formData.toLoanOfficerId = data.loanOfficerOptions[0].id;
      }
      this.data = data;
    });
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.localeCode;
    this.formData.dateFormat = this.df;
    this.formData.fromLoanOfficerId = this.data.loanOfficerId || '';
    this.formData.assignmentDate = this.dateFilter(this.formData.assignmentDate, this.df);
    this.resourceFactory.loanResource.save({ command: 'assignloanofficer', loanId: this.id }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewloanaccount/' + data.loanId);
    });
  }
}
