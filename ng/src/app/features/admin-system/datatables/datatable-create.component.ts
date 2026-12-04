import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Code, CodesApi } from '../codes/codes.api';
import { ColumnForm, DatatableForm, DatatablesApi } from './datatables.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/createdatatable` (S3-R016). Port of views/system/createdatatable.html + CreateDataTableController.js. */
@Component({
  selector: 'mifos-datatable-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './datatable-create.component.html',
})
export class DatatableCreateComponent implements OnInit {
  private readonly api = inject(DatatablesApi);
  private readonly codesApi = inject(CodesApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  columns: ColumnForm[] = [];
  columnnameerror = false;
  columntypeerror = false;
  showLegalForm = false;
  datatableTemplate: { columnName?: string; columnType?: string } = {};
  labelerror = 'requiredfield';
  codes: Code[] | undefined;
  formData: DatatableForm = {};
  /** Client-side messages for `<mifos-api-validate>`; undefined = show API errors. */
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.codesApi.list().subscribe((data) => (this.codes = data));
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

  legalFormChange(apptableName: string | undefined): void {
    this.showLegalForm = apptableName == 'm_client';
  }

  submit(): void {
    if (this.columns.length == 0) {
      this.errorDetails = [{ code: 'error.msg.click.on.add.to.add.columns' }];
    } else {
      this.errorDetails = undefined;
      this.formData.multiRow = this.formData.multiRow || false;
      this.formData.columns = this.columns;
      this.api.create(this.formData).subscribe((data) => this.nav.go('/viewdatatable/' + data.resourceIdentifier));
    }
  }
}
