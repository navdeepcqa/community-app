import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/addcode` (S3-R021). Port of views/system/addcode.html + AddCodeController.js. */
@Component({
  selector: 'mifos-code-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './code-add.component.html',
})
export class CodeAddComponent extends LegacyScreen {
  formData: Any = {};

  submit(): void {
    this.resourceFactory.codeResources.save({}, this.formData).subscribe((data: Any) => {
      this.location.path('/viewcode/' + data.resourceId);
    });
  }
}
