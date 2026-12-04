import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingsApi } from '../savings.api';
import { run } from '../savings-shared';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

interface UnassignOfficerForm {
  unassignedDate?: Date | string;
  locale?: string;
  dateFormat?: string;
}

/** `#/unassignsavingsofficer/:id` (S7-R044). Port of `views/savings/unassignsavingsofficer.html` + UnAssignSavingsOfficerController. */
@Component({
  selector: 'mifos-v-savings-unassignsavingsofficer',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './unassignsavingsofficer.html',
})
export class UnassignsavingsofficerComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  accountNo = '';
  formData: UnassignOfficerForm = {};

  ngOnInit(): void {
    this.accountNo = this.routeParams()?.['id'] ?? '';
  }

  cancel(): void {
    this.nav.go('/viewsavingaccount/' + this.accountNo);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.unassignedDate = this.fmt.date(this.formData.unassignedDate);
    run(this.api.save({ accountId: this.accountNo, command: 'unassignSavingsOfficer' }, this.formData), () => {
      this.nav.go('/viewsavingaccount/' + this.accountNo);
    });
  }
}
