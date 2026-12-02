import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, Input, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewdatatable/:tableName` (S3-R015). Port of views/system/viewdatatable.html + ViewDataTableController.js. */
@Component({
  selector: 'mifos-datatable-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './datatable-view.component.html',
})
export class DatatableViewComponent extends LegacyScreen implements OnInit {
  /** Route `:tableName` (`$routeParams.tableName`). */
  @Input() tableName?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deletetable');
  datatable: Any;

  ngOnInit(): void {
    this.resourceFactory.DataTablesResource.getTableDetails({ datatablename: this.tableName }).subscribe((data: Any) => {
      let colName = data.columnHeaderData[0].columnName;
      if (colName == 'id') {
        data.columnHeaderData.splice(0, 1);
      }
      colName = data.columnHeaderData[0].columnName;
      if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
        data.columnHeaderData.splice(0, 1);
      }
      for (const col of data.columnHeaderData) {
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
          this.resourceFactory.DataTablesResource.delete({ datatablename: this.tableName }, {}).subscribe(() => {
            ref.close('delete');
            this.location.path('/datatables');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
