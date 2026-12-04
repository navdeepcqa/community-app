import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Code, CodesApi } from './codes.api';
import { NavigationService } from '../../../core/navigation.service';
import { autofocus } from '../../../shared/forms';
import { injectFilterMemory } from '../../../core/search-criteria.service';

/** Route `#/codes` (S3-R026). Port of views/system/codes.html + CodeController.js. */
@Component({
  selector: 'mifos-code-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './code-list.component.html',
})
export class CodeListComponent implements OnInit {
  private readonly api = inject(CodesApi);
  private readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly memory = injectFilterMemory('codes');
  codes: Code[] = [];
  filterText = '';
  readonly CodesPerPage = 15;
  pager = { page: 1 };

  ngOnInit(): void {
    this.filterText = this.memory.read();
    this.api.list().subscribe((data) => (this.codes = data));
    autofocus(this.host.nativeElement);
  }

  routeTo(id: number): void {
    this.nav.go('/viewcode/' + id);
  }

  onFilter(): void {
    this.memory.write(this.filterText);
  }
}
