import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Code, CodesApi } from '../codes/codes.api';
import { ENTITY_ID_COLUMNS } from './datatable-entry';
import { ColumnForm, Datatable, DatatableForm, DatatablesApi } from './datatables.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/editdatatable/:tableName` (S3-R017). Port of views/system/editdatatable.html + EditDataTableController.js. */
@Component({
  selector: 'mifos-datatable-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './datatable-edit.component.html',
})
export class DatatableEditComponent implements OnInit {
  /** Route `:tableName` (`$routeParams.tableName`). */
  @Input() tableName?: string;
  private readonly api = inject(DatatablesApi);
  private readonly codesApi = inject(CodesApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  columns: ColumnForm[] = [];
  dropColumns: { name: string }[] = [];
  formData: DatatableForm = {};
  columnnameerror = false;
  columntypeerror = false;
  showLegalForm = true;
  datatableTemplate: { columnName?: string; columnType?: string } = {};
  labelerror: string | undefined;
  codes: Code[] | undefined;
  datatable: Datatable | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.codesApi.list().subscribe((data) => (this.codes = data));
    this.api.get(this.tableName).subscribe((data) => {
      this.datatable = data;
      this.formData.apptableName = data.applicationTableName;
      this.formData.entitySubType = data.entitySubType;
      this.showLegalForm = this.formData.apptableName == 'm_client';
      let colName = data.columnHeaderData[0].columnName;
      if (colName == 'id') {
        data.columnHeaderData.splice(0, 1);
      }
      colName = data.columnHeaderData[0].columnName;
      if (ENTITY_ID_COLUMNS.includes(colName)) {
        data.columnHeaderData.splice(0, 1);
      }
      for (const col of data.columnHeaderData) {
        col.originalName = col.columnName;
        if (col.columnName.indexOf('_cd_') > 0) {
          const temp = col.columnName.split('_cd_');
          col.columnName = temp[1];
          col.code = temp[0];
        }
        const tempColumn: ColumnForm = { name: col.columnName, mandatory: !col.isColumnNullable };
        tempColumn.originalName = col.originalName;
        let colType = col.columnDisplayType.toLowerCase();
        if (colType == 'integer') {
          colType = 'number';
        } else if (colType == 'codelookup') {
          colType = 'dropdown';
        }
        tempColumn.type = colType;
        if (colType == 'string') {
          tempColumn.length = col.columnLength;
        }
        if (col.columnCode) {
          tempColumn.code = col.columnCode;
        }
        this.columns.push(tempColumn);
      }
    });
  }

  legalFormChange(apptableName: string | undefined): void {
    this.showLegalForm = apptableName == 'm_client';
  }

  addColumn(): void {
    if (this.datatableTemplate.columnName && this.datatableTemplate.columnType) {
      this.columnnameerror = false;
      this.columntypeerror = false;
      this.columns.push({ name: this.datatableTemplate.columnName, type: this.datatableTemplate.columnType, mandatory: false });
      this.datatableTemplate.columnName = undefined;
      this.datatableTemplate.columnType = undefined;
    } else if (!this.datatableTemplate.columnName) {
      this.columnnameerror = true;
      this.labelerror = 'columnnameerr';
    } else if (this.datatableTemplate.columnName) {
      this.columntypeerror = true;
      this.labelerror = 'columntypeerr';
    }
  }

  removeColumn(index: number): void {
    if (this.columns[index].originalName) {
      this.dropColumns.push({ name: this.columns[index].originalName });
    }
    this.columns.splice(index, 1);
  }

  updateDepenedencies(index: number): void {
    if (this.columns[index].type != 'string') {
      this.columns[index].length = undefined;
    }
    if (this.columns[index].type != 'dropdown') {
      this.columns[index].code = undefined;
    }
  }

  submit(): void {
    const addColumns: ColumnForm[] = [];
    const changeColumns: ColumnForm[] = [];
    this.formData.addColumns = addColumns;
    this.formData.changeColumns = changeColumns;
    if (this.dropColumns.length > 0) {
      this.formData.dropColumns = this.dropColumns;
    }
    for (const col of this.columns) {
      if (col.originalName) {
        delete col.originalName;
        delete col.type;
        if (col.code) {
          col.newCode = col.newCode || col.code;
        }
        if (col.name) {
          col.newName = col.newName || col.name;
        }
        changeColumns.push(col);
      } else {
        addColumns.push(col);
      }
    }
    if (addColumns.length == 0) delete this.formData.addColumns;
    if (changeColumns.length == 0) delete this.formData.changeColumns;
    this.api.update(this.tableName, this.formData).subscribe((data) => this.nav.go('/viewdatatable/' + data.resourceIdentifier));
  }
}
