import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/datatables` (S3-R014). Port of views/system/datatables.html + DataTableController.js. */
@Component({
  selector: 'mifos-datatable-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './datatable-list.component.html',
})
export class DatatableListComponent extends LegacyScreen implements OnInit {
  datatables: Any;
  filterText = '';
  reverse: Any;
  readonly DataTablesPerPage = 15;

  ngOnInit(): void {
    if (!this.searchCriteria['datatables']) {
      this.searchCriteria['datatables'] = null;
      this.saveSC();
    }
    this.filterText = this.searchCriteria['datatables'] || '';
    this.resourceFactory.DataTablesResource.getAllDataTables().subscribe((data: Any) => (this.datatables = data));
  }

  routeTo(id: string): void {
    this.location.path('/viewdatatable/' + id);
  }

  onFilter(): void {
    this.searchCriteria['datatables'] = this.filterText;
    this.saveSC();
  }
}
