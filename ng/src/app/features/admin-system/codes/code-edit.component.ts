import { ChangeDetectionStrategy, Component, OnInit, Input } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/editcode/:id` (S3-R027, add code values). Port of views/system/editcode.html + EditCodeController.js. */
@Component({
  selector: 'mifos-code-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './code-edit.component.html',
})
export class CodeEditComponent extends LegacyScreen implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  codevalues: Any[] = [];
  newcodevalues: Any[] = [];
  newEle: Any = { isActive: true };
  override errorDetails: Any = [];
  codevalueerror = false;
  labelerror = '';
  stat = false;
  code: Any;
  codeId: Any;

  ngOnInit(): void {
    this.resourceFactory.codeResources.get({ codeId: this.id }).subscribe((data: Any) => {
      this.code = data;
      this.codeId = data.id;
    });
    this.resourceFactory.codeValueResource.getAllCodeValues({ codeId: this.id }).subscribe((data: Any) => {
      this.codevalues = data;
    });
  }

  submit(): void {
    // the legacy form has `ng-submit="submit()"` but EditCodeController defines no submit: nothing happens
  }

  addCv(): void {
    if (this.newEle !== undefined && Object.prototype.hasOwnProperty.call(this.newEle, 'name')) {
      this.resourceFactory.codeValueResource.save({ codeId: this.id }, this.newEle).subscribe(() => {
        this.stat = false;
        this.location.path('/viewcode/' + this.id);
      });
    } else if (!this.newEle.name) {
      this.codevalueerror = true;
      this.labelerror = 'codevalueerror';
      this.errorDetails = [{ args: { params: [{ value: 'label.input.codevalue' }] } }];
    }
  }

  deleteCv(id: number): void {
    this.resourceFactory.codeValueResource.remove({ codeId: this.id, codevalueId: id }, {}).subscribe(() => {
      this.stat = false;
      this.location.path('/viewcode/' + this.id);
    });
  }
}
