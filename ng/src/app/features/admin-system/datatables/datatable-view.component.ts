import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { ENTITY_ID_COLUMNS } from './datatable-entry';
import { Datatable, DatatablesApi } from './datatables.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface ConfirmDialog {
  delete(): void;
  cancel(): void;
}

/** Route `#/viewdatatable/:tableName` (S3-R015). Port of views/system/viewdatatable.html + ViewDataTableController.js. */
@Component({
  selector: 'mifos-datatable-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './datatable-view.component.html',
})
export class DatatableViewComponent implements OnInit {
  /** Route `:tableName`. */
  @Input() tableName?: string;
  private readonly api = inject(DatatablesApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletetable');
  datatable: Datatable | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.tableName).subscribe((data) => {
      const columns = data.columnHeaderData;
      if (columns[0].columnName == 'id') {
        columns.splice(0, 1);
      }
      if (ENTITY_ID_COLUMNS.includes(columns[0].columnName)) {
        columns.splice(0, 1);
      }
      for (const col of columns) {
        if (col.columnName.indexOf('_cd_') > 0) {
          const temp = col.columnName.split('_cd_');
          col.columnName = temp[1];
          col.code = temp[0];
        }
      }
      this.datatable = data;
    });
  }

  deleteTable(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.delete(this.tableName).subscribe(() => {
            ref.close('delete');
            this.nav.go('/datatables');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
