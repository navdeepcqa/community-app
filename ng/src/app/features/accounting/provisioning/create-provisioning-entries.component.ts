import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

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
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly translate = inject(TranslateService);
  attempted: Record<string, boolean> = {};
  template: unknown[] = [];
  formData: { createjournalentries?: boolean; locale?: string; dateFormat?: string; date?: string | Date } = {};
  submitteddate: Date | undefined = new Date();

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.date = this.fmt.dateOrValue(this.submitteddate, this.fmt.dateFormat);
    this.api.createProvisioningEntry(this.formData).subscribe((data) => this.nav.navigate('/viewprovisioningentry/' + data.resourceId));
  }
}
