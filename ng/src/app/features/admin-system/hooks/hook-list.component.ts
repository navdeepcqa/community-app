import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AppNav } from '../support/app-nav';
import { injectFilterMemory } from '../support/shell-context';
import { Hook, HooksApi } from './hooks.api';

/** Route `#/hooks` (S3-R028). Port of views/system/hooks.html + HookController.js. */
@Component({
  selector: 'mifos-hook-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './hook-list.component.html',
})
export class HookListComponent implements OnInit {
  private readonly api = inject(HooksApi);
  private readonly nav = inject(AppNav);
  private readonly memory = injectFilterMemory('hooks');
  hooks: Hook[] = [];
  filterText = '';
  reverse = false;
  readonly HooksPerPage = 15;
  pager = { page: 1 };

  ngOnInit(): void {
    this.filterText = this.memory.read();
    this.api.list().subscribe((data) => (this.hooks = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewhook/' + id);
  }

  onFilter(): void {
    this.memory.write(this.filterText);
  }
}
