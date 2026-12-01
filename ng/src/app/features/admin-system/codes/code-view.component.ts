import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, Input, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewcode/:id` (S3-R013). Port of views/system/viewcode.html + ViewCodeController.js. */
@Component({
  selector: 'mifos-code-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './code-view.component.html',
})
export class CodeViewComponent extends LegacyScreen implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteCodeTpl = viewChild.required<TemplateRef<Any>>('tpl_deletecode');
  private readonly deleteCodeValueTpl = viewChild.required<TemplateRef<Any>>('tpl_deletecodevalue');

  codevalues: Any[] = [];
  formData: Any[] = [];
  newcode: Any = {};
  codename: Any = {};
  code: Any;

  ngOnInit(): void {
    this.resourceFactory.codeResources.get({ codeId: this.id }).subscribe((data: Any) => {
      this.code = data;
      this.codename.name = data.name;
    });
    this.resourceFactory.codeValueResource.getAllCodeValues({ codeId: this.id }).subscribe((data: Any) => {
      this.codevalues = data;
      // AngularJS created `formData[id]` lazily when a hidden edit input was bound; Angular needs the object up front.
      for (const cv of data) {
        this.formData[cv.id] ??= {};
      }
    });
  }

  delCode(): void {
    const ref = this.modal.open(this.deleteCodeTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.codeResources.delete({ codeId: this.id }, {}).subscribe(() => {
            ref.close('delete');
            this.location.path('/codes');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  showEdit(id: number, name: string, description: string, position: number, cv: Any, isActive: boolean): void {
    this.formData[id] = { name, description, position, isActive };
    cv.edit = !cv.edit;
  }

  editCodeValue(id: number, cv: Any): void {
    this.resourceFactory.codeValueResource
      .update({ codeId: this.id, codevalueId: id }, this.formData[id])
      .subscribe(() => {
        cv.edit = !cv.edit;
        this.bridge.reloadRoute();
      });
  }

  showEditCode(_cancel?: number): void {
    this.newcode.edit = !this.newcode.edit;
    this.codename.name = this.code.name;
  }

  updateCode(): void {
    this.resourceFactory.codeResources.update({ codeId: this.id }, this.codename).subscribe(() => this.bridge.reloadRoute());
  }

  deleteCodeValue(cvid: number): void {
    const ref = this.modal.open(this.deleteCodeValueTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.codeValueResource.delete({ codeId: this.id, codevalueId: cvid }, {}).subscribe(() => {
            ref.close('delete');
            this.bridge.reloadRoute();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
