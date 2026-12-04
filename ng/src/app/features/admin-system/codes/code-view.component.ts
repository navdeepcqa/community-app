import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Code, CodeValue, CodeValueForm, CodesApi } from './codes.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface ConfirmDialog {
  delete(): void;
  cancel(): void;
}

/** Route `#/viewcode/:id` (S3-R013). Port of views/system/viewcode.html + ViewCodeController.js. */
@Component({
  selector: 'mifos-code-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './code-view.component.html',
})
export class CodeViewComponent implements OnInit {
  /** Route `:id`. */
  @Input() id?: string;
  private readonly api = inject(CodesApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteCodeTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletecode');
  private readonly deleteCodeValueTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletecodevalue');

  codevalues: CodeValue[] = [];
  /** Edit buffers per code value id. */
  formData: Record<number, CodeValueForm> = {};
  newcode: { edit?: boolean } = {};
  codename: { name?: string } = {};
  code: Code | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => {
      this.code = data;
      this.codename.name = data.name;
    });
    this.api.values(this.id).subscribe((data) => {
      this.codevalues = data;
      // AngularJS created `formData[id]` lazily when a hidden edit input was bound; the template needs it up front.
      for (const cv of data) {
        this.formData[cv.id] ??= {};
      }
    });
  }

  delCode(): void {
    const ref = this.modal.open(this.deleteCodeTpl(), {
      $implicit: {
        delete: () =>
          this.api.delete(this.id).subscribe(() => {
            ref.close('delete');
            this.nav.go('/codes');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  showEdit(id: number, name: string, description: string | undefined, position: number | undefined, cv: CodeValue, isActive: boolean | undefined): void {
    this.formData[id] = { name, description, position, isActive };
    cv.edit = !cv.edit;
  }

  editCodeValue(id: number, cv: CodeValue): void {
    this.api.updateValue(this.id, id, this.formData[id]).subscribe(() => {
      cv.edit = !cv.edit;
      this.nav.reload();
    });
  }

  showEditCode(_cancel?: number): void {
    this.newcode.edit = !this.newcode.edit;
    this.codename.name = this.code?.name;
  }

  updateCode(): void {
    this.api.update(this.id, this.codename).subscribe(() => this.nav.reload());
  }

  deleteCodeValue(cvid: number): void {
    const ref = this.modal.open(this.deleteCodeValueTpl(), {
      $implicit: {
        delete: () =>
          this.api.deleteValue(this.id, cvid).subscribe(() => {
            ref.close('delete');
            this.nav.reload();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
