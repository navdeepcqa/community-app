import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Datatable, DatatablesApi } from './datatables.api';
import { NavigationService } from '../../../core/navigation.service';
import { injectFilterMemory } from '../../../core/search-criteria.service';

/** Route `#/datatables` (S3-R014). Port of views/system/datatables.html + DataTableController.js. */
@Component({
  selector: 'mifos-datatable-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './datatable-list.component.html',
})
export class DatatableListComponent implements OnInit {
  private readonly api = inject(DatatablesApi);
  private readonly nav = inject(NavigationService);
  private readonly memory = injectFilterMemory('datatables');
  datatables: Datatable[] = [];
  filterText = '';
  reverse = false;
  readonly DataTablesPerPage = 15;
  pager = { page: 1 };

  ngOnInit(): void {
    this.filterText = this.memory.read();
    this.api.list().subscribe((data) => (this.datatables = data));
  }

  routeTo(name: string): void {
    this.nav.go('/viewdatatable/' + name);
  }

  onFilter(): void {
    this.memory.write(this.filterText);
  }
}
