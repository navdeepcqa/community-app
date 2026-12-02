import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/editaccountnumberpreferences/:id` (S3-R040). Port of views/system/editaccountnumberpreferences.html + EditAccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './anp-edit.component.html',
})
export class AnpEditComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  resourceId: Any;
  addPrefix = false;
  accountType: Any;
  formData: Any;
  prefixCharacter: Any;
  prefixTypeValue: Any;

  ngOnInit(): void {
    this.resourceId = this.id;
    this.loadMaxLength();
    this.resourceFactory.accountNumberResources.getPrefixType({ accountNumberFormatId: this.resourceId }).subscribe((data: Any) => {
      this.accountType = data['accountType'].value;
      this.formData = { prefixType: data.prefixType.id, prefixCharacter: data.prefixCharacter };
      this.prefixTypeOptions = data.prefixTypeOptions[data['accountType'].code];
      this.prefixCharacter = data.prefixCharacter;
      this.prefixTypeValue = data['prefixType'].value;
      if (this.prefixTypeValue == 'PREFIX_SHORT_NAME') {
        this.addCharacter = true;
      }
      if (this.formData.prefixType != null) {
        this.addPrefix = true;
      }
    });
  }

  submit(): void {
    this.resourceFactory.accountNumberResources.put({ accountNumberFormatId: this.resourceId }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewaccountnumberpreferences/' + data.resourceId);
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
