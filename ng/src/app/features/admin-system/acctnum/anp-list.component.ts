import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AccountNumberApi, AccountNumberFormat } from './acctnum.api';
import { NavigationService } from '../../../core/navigation.service';
import { injectFilterMemory } from '../../../core/search-criteria.service';

/** Route `#/accountnumberpreferences` (S3-R037). Port of views/system/accountnumberpreferences.html + AccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './anp-list.component.html',
})
export class AnpListComponent implements OnInit {
  private readonly api = inject(AccountNumberApi);
  private readonly nav = inject(NavigationService);
  private readonly memory = injectFilterMemory('anp');
  preferences: AccountNumberFormat[] = [];
  filterText = '';

  ngOnInit(): void {
    this.filterText = this.memory.read();
    this.api.list().subscribe((data) => (this.preferences = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewaccountnumberpreferences/' + id);
  }

  onFilter(): void {
    this.memory.write(this.filterText);
  }
}
