import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingsApi } from '../savings.api';
import { run } from '../savings-shared';
import { StaffOption } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

interface AssignOfficerForm {
  toSavingsOfficerId?: number;
  assignmentDate?: Date | string;
  locale?: string;
  dateFormat?: string;
  fromSavingsOfficerId?: number | string;
}

/** `#/assignsavingsofficer/:id` (S7-R043). Port of `views/savings/assignsavingsofficer.html` + AssignSavingsOfficerController. */
@Component({
  selector: 'mifos-v-savings-assignsavingsofficer',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './assignsavingsofficer.html',
})
export class AssignsavingsofficerComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  accountNo = '';
  formData: AssignOfficerForm = {};
  fieldOfficers: StaffOption[] = [];
  data?: { accountNo?: string; fieldOfficerId?: number };

  ngOnInit(): void {
    this.accountNo = this.routeParams()?.['id'] ?? '';
    run(this.api.get<{ accountNo?: string; fieldOfficerId?: number; fieldOfficerOptions?: StaffOption[] }>({ accountId: this.accountNo, template: 'true' }), (data) => {
      if (data.fieldOfficerOptions) {
        this.fieldOfficers = data.fieldOfficerOptions;
        this.formData.toSavingsOfficerId = data.fieldOfficerOptions[0].id;
      }
      this.data = data;
    });
  }

  cancel(): void {
    this.nav.go('/viewsavingaccount/' + this.data?.accountNo);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.fromSavingsOfficerId = this.data?.fieldOfficerId || '';
    this.formData.assignmentDate = this.fmt.date(this.formData.assignmentDate);
    run(this.api.save({ accountId: this.accountNo, command: 'assignSavingsOfficer' }, this.formData), () => {
      this.nav.go('/viewsavingaccount/' + this.data?.accountNo);
    });
  }
}
