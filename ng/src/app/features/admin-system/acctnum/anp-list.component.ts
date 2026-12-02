import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/accountnumberpreferences` (S3-R037). Port of views/system/accountnumberpreferences.html + AccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './anp-list.component.html',
})
export class AnpListComponent extends LegacyScreen implements OnInit {
  preferences: Any;
  filterText = '';

  ngOnInit(): void {
    if (!this.searchCriteria['anp']) {
      this.searchCriteria['anp'] = null;
      this.saveSC();
    }
    this.filterText = this.searchCriteria['anp'] || '';
    this.resourceFactory.accountNumberResources.getAllPreferences().subscribe((data: Any) => (this.preferences = data));
  }

  routeTo(id: number): void {
    this.location.path('/viewaccountnumberpreferences/' + id);
  }

  onFilter(): void {
    this.searchCriteria['anp'] = this.filterText;
    this.saveSC();
  }
}
