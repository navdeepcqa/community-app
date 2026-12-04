import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Code, CodeValue, CodeValueForm, CodesApi } from './codes.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/editcode/:id` (S3-R027, "add code values"). Port of views/system/editcode.html + EditCodeController.js. */
@Component({
  selector: 'mifos-code-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './code-edit.component.html',
})
export class CodeEditComponent implements OnInit {
  /** Route `:id`. */
  @Input() id?: string;
  private readonly api = inject(CodesApi);
  private readonly nav = inject(NavigationService);
  codevalues: CodeValue[] = [];
  newEle: CodeValueForm = { isActive: true };
  /** Client-side messages shown by `<mifos-api-validate>` (`[]` = none). */
  errorDetails: unknown[] | undefined = [];
  codevalueerror = false;
  labelerror = '';
  stat = false;
  code: Code | undefined;
  codeId: number | undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => {
      this.code = data;
      this.codeId = data.id;
    });
    this.api.values(this.id).subscribe((data) => (this.codevalues = data));
  }

  /** The legacy form has `ng-submit="submit()"` but EditCodeController defines no submit: nothing happens. */
  submit(): void {
    // intentionally empty (baseline parity)
  }

  addCv(): void {
    if (this.newEle !== undefined && Object.prototype.hasOwnProperty.call(this.newEle, 'name')) {
      this.api.createValue(this.id, this.newEle).subscribe(() => {
        this.stat = false;
        this.nav.go('/viewcode/' + this.id);
      });
    } else if (!this.newEle.name) {
      this.codevalueerror = true;
      this.labelerror = 'codevalueerror';
      this.errorDetails = [{ args: { params: [{ value: 'label.input.codevalue' }] } }];
    }
  }

  deleteCv(id: number): void {
    this.api.deleteValue(this.id, id).subscribe(() => {
      this.stat = false;
      this.nav.go('/viewcode/' + this.id);
    });
  }
}
