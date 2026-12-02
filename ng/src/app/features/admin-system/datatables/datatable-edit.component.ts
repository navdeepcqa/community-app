import { ChangeDetectionStrategy, Component, OnInit, Input } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/editdatatable/:tableName` (S3-R017). Port of views/system/editdatatable.html + EditDataTableController.js. */
@Component({
  selector: 'mifos-datatable-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './datatable-edit.component.html',
})
export class DatatableEditComponent extends LegacyScreen implements OnInit {
  /** Route `:tableName` (`$routeParams.tableName`). */
  @Input() tableName?: string;
  columns: Any[] = [];
  dropColumns: Any[] = [];
  formData: Any = {};
  columnnameerror = false;
  columntypeerror = false;
  showLegalForm = true;
  datatableTemplate: Any = {};
  labelerror: Any;
  codes: Any;
  datatable: Any;

  ngOnInit(): void {
    this.resourceFactory.codeResources.getAllCodes({}).subscribe((data: Any) => (this.codes = data));
    this.resourceFactory.DataTablesResource.getTableDetails({ datatablename: this.tableName }).subscribe((data: Any) => {
      this.datatable = data;
      this.formData.apptableName = data.applicationTableName;
      this.formData.entitySubType = data.entitySubType;
      this.showLegalForm = this.formData.apptableName == 'm_client';
      let colName = data.columnHeaderData[0].columnName;
      if (colName == 'id') {
        data.columnHeaderData.splice(0, 1);
      }
      colName = data.columnHeaderData[0].columnName;
      if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
        data.columnHeaderData.splice(0, 1);
      }
      for (const col of data.columnHeaderData) {
        col.originalName = col.columnName;
        if (col.columnName.indexOf('_cd_') > 0) {
          const temp = col.columnName.split('_cd_');
          col.columnName = temp[1];
          col.code = temp[0];
        }
        const tempColumn: Any = { name: col.columnName, mandatory: !col.isColumnNullable };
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

  legalFormChange(apptableName: string): void {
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
    this.formData.addColumns = [];
    this.formData.changeColumns = [];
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
        this.formData.changeColumns.push(col);
      } else {
        this.formData.addColumns.push(col);
      }
    }
    if (this.formData.addColumns.length == 0) delete this.formData.addColumns;
    if (this.formData.changeColumns.length == 0) delete this.formData.changeColumns;
    this.resourceFactory.DataTablesResource.update({ datatablename: this.tableName }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewdatatable/' + data.resourceIdentifier);
    });
  }
}
