import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccountingRule } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';

/** `#/accounting_rules` (S8-R012). Port of `accounting_rules.html` + AccountingRuleController. */
@Component({
  selector: 'mifos-a-accounting-rules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounting-rules.html',
})
export class AccountingRulesComponent implements OnInit {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  rules: AccountingRule[] | undefined;
  /** `orderBy:'name':reverse` (never set: ascending). */
  reverse: boolean | undefined;

  ngOnInit(): void {
    this.api.rules().subscribe((data) => (this.rules = data));
  }

  routeTo(id: number | undefined): void {
    this.nav.navigate('/viewaccrule/' + id);
  }

  /** `location.hash(link); anchorScroll()`: scrolls to the anchor (the URL fragment is not changed). */
  scrollto(link: string): void {
    scrollToAnchor(link);
  }
}

/** `$anchorScroll()` after `$location.hash(link)`: scroll the element with that id into view, else to the top. */
export function scrollToAnchor(link: string): void {
  const el = document.getElementById(link);
  if (el) {
    el.scrollIntoView();
  } else {
    window.scrollTo(0, 0);
  }
}
