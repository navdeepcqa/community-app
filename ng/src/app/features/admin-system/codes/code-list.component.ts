import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AppNav } from '../support/app-nav';
import { autofocus, injectFilterMemory } from '../support/shell-context';
import { Code, CodesApi } from './codes.api';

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
  private readonly nav = inject(AppNav);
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
