import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AccountNumberApi, AccountNumberForm } from './acctnum.api';
import { PrefixState } from './prefix-options';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/editaccountnumberpreferences/:id` (S3-R040). Port of views/system/editaccountnumberpreferences.html + EditAccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './anp-edit.component.html',
})
export class AnpEditComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(AccountNumberApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  readonly prefix = new PrefixState();
  resourceId: string | undefined;
  addPrefix = false;
  accountType: string | undefined;
  formData: AccountNumberForm = {};
  prefixCharacter: string | undefined;
  prefixTypeValue: string | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.resourceId = this.id;
    this.prefix.loadMaxLength();
    this.api.get(this.resourceId, true).subscribe((data) => {
      this.accountType = data.accountType.value;
      this.formData = { prefixType: data.prefixType?.id, prefixCharacter: data.prefixCharacter };
      this.prefix.prefixTypeOptions = data.prefixTypeOptions?.[data.accountType.code];
      this.prefixCharacter = data.prefixCharacter;
      this.prefixTypeValue = data.prefixType?.value;
      if (this.prefixTypeValue == 'PREFIX_SHORT_NAME') {
        this.prefix.addCharacter = true;
      }
      if (this.formData.prefixType != null) {
        this.addPrefix = true;
      }
    });
  }

  submit(): void {
    this.api.update(this.resourceId, this.formData).subscribe((data) => this.nav.go('/viewaccountnumberpreferences/' + data.resourceId));
  }

  cancel(): void {
    this.nav.go('/accountnumberpreferences');
  }
}
