import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/createdatatable` (S3-R016). Port of views/system/createdatatable.html + CreateDataTableController.js. */
@Component({
  selector: 'mifos-datatable-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './datatable-create.component.html',
})
export class DatatableCreateComponent extends LegacyScreen implements OnInit {
  columns: Any[] = [];
  columnnameerror = false;
  columntypeerror = false;
  showLegalForm = false;
  datatableTemplate: Any = {};
  labelerror = 'requiredfield';
  codes: Any;
  formData: Any = {};

  ngOnInit(): void {
    this.resourceFactory.codeResources.getAllCodes({}).subscribe((data: Any) => (this.codes = data));
  }

  addColumn(): void {
    if (this.datatableTemplate.columnName && this.datatableTemplate.columnType) {
      this.columnnameerror = false;
      this.columntypeerror = false;
      this.columns.push({ name: this.datatableTemplate.columnName, type: this.datatableTemplate.columnType, mandatory: false });
      this.datatableTemplate.columnName = undefined;
      this.datatableTemplate.columnType = undefined;
    } else if (!this.datatableTemplate.columnName) {
      this.errorDetails = [];
      this.columnnameerror = true;
      this.labelerror = 'columnnameerr';
    } else if (this.datatableTemplate.columnName) {
      this.errorDetails = [];
      this.columntypeerror = true;
      this.labelerror = 'columntypeerr';
    }
  }

  removeColumn(index: number): void {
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

  legalFormChange(apptableName: string): void {
    this.showLegalForm = apptableName == 'm_client';
  }

  submit(): void {
    if (this.columns.length == 0) {
      this.errorDetails = [{ code: 'error.msg.click.on.add.to.add.columns' }];
    } else {
      this.errorDetails = undefined;
      this.formData.multiRow = this.formData.multiRow || false;
      this.formData.columns = this.columns;
      this.resourceFactory.DataTablesResource.save({}, this.formData).subscribe((data: Any) => {
        this.location.path('/viewdatatable/' + data.resourceIdentifier);
      });
    }
  }
}
