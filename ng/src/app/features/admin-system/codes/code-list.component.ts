import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/codes` (S3-R026). Port of views/system/codes.html + CodeController.js. */
@Component({
  selector: 'mifos-code-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './code-list.component.html',
})
export class CodeListComponent extends LegacyScreen implements OnInit {
  codes: Any[] = [];
  filterText = '';
  readonly CodesPerPage = 15;

  ngOnInit(): void {
    if (!this.searchCriteria['codes']) {
      this.searchCriteria['codes'] = null;
      this.saveSC();
    }
    this.filterText = this.searchCriteria['codes'] || '';
    this.resourceFactory.codeResources.getAllCodes().subscribe((data: Any) => (this.codes = data));
    this.autofocus();
  }

  routeTo(id: number): void {
    this.location.path('/viewcode/' + id);
  }

  onFilter(): void {
    this.searchCriteria['codes'] = this.filterText;
    this.saveSC();
  }
}
