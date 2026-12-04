import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { LegacyFormat, ScreenNav } from '../../loans/common/screen-support';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';

/** `#/createprovisioningentries` (S8-R019). Port of `CreateProvisioningEntries.html` + CreateProvisoningEntriesController. */
@Component({
  selector: 'mifos-a-create-provisioning-entries',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './create-provisioning-entries.html',
})
export class CreateProvisioningEntriesComponent {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(ScreenNav);
  private readonly fmt = inject(LegacyFormat);
  readonly translate = inject(TranslateService);
  attempted: Record<string, boolean> = {};
  template: unknown[] = [];
  formData: { createjournalentries?: boolean; locale?: string; dateFormat?: string; date?: string | Date } = {};
  submitteddate: Date | undefined = new Date();

  submit(): void {
    this.formData.locale = this.fmt.locale;
    this.formData.dateFormat = this.fmt.df;
    this.formData.date = this.fmt.date(this.submitteddate, this.fmt.df);
    this.api.createProvisioningEntry(this.formData).subscribe((data) => this.nav.go('/viewprovisioningentry/' + data.resourceId));
  }
}
