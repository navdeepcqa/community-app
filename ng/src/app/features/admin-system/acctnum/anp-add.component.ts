import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/addaccountnumberpreferences` (S3-R038). Port of views/system/addaccountnumberpreferences.html + AddAccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './anp-add.component.html',
})
export class AnpAddComponent extends LegacyScreen implements OnInit {
  formData: Any = {};
  addPrefix = true;
  data: Any;
  accountTypeOptions: Any;
  resourceId: Any;

  ngOnInit(): void {
    this.resourceFactory.accountNumberTemplateResource.get().subscribe((data: Any) => {
      this.data = data;
      this.accountTypeOptions = data.accountTypeOptions;
    });
    this.loadMaxLength();
  }

  getPrefixTypeOptions(accountType: Any): void {
    const keys: Record<number, string> = {
      1: 'accountType.client',
      2: 'accountType.loan',
      3: 'accountType.savings',
      4: 'accountType.center',
      5: 'accountType.group',
    };
    if (keys[accountType]) {
      this.prefixTypeOptions = this.data.prefixTypeOptions[keys[accountType]];
    }
  }

  submit(): void {
    this.resourceFactory.accountNumberResources.save({}, this.formData).subscribe((data: Any) => {
      this.resourceId = data.resourceId;
      this.location.path('/viewaccountnumberpreferences/' + this.resourceId);
    });
  }
  isMaxlengthEnable: Any;
  maxlength: Any;
  prefixTypeOptions: Any;
  addCharacter: Any = false;

  protected loadMaxLength(): void {
    this.resourceFactory.configurationResource.get({ id: 40 }).subscribe((data: Any) => {
      this.isMaxlengthEnable = data.enabled;
      this.maxlength = this.isMaxlengthEnable == true ? data.value - 1 : 8;
    });
  }

  accountNumberPrefix(prefixType: Any): void {
    for (const option of this.prefixTypeOptions ?? []) {
      if (prefixType === option.id) {
        this.addCharacter = option.value == 'PREFIX_SHORT_NAME';
      }
    }
  }

  cancel(): void {
    this.location.path('/accountnumberpreferences');
  }
}
