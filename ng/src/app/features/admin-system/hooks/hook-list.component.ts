import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/hooks` (S3-R028). Port of views/system/hooks.html + HookController.js. */
@Component({
  selector: 'mifos-hook-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './hook-list.component.html',
})
export class HookListComponent extends LegacyScreen implements OnInit {
  hooks: Any[] = [];
  filterText = '';
  reverse: Any;
  readonly HooksPerPage = 15;

  ngOnInit(): void {
    if (!this.searchCriteria['hooks']) {
      this.searchCriteria['hooks'] = null;
      this.saveSC();
    }
    this.filterText = this.searchCriteria['hooks'] || '';
    this.resourceFactory.hookResources.getAllHooks().subscribe((data: Any) => (this.hooks = data));
  }

  routeTo(id: number): void {
    this.location.path('/viewhook/' + id);
  }

  onFilter(): void {
    this.searchCriteria['hooks'] = this.filterText;
    this.saveSC();
  }
}
