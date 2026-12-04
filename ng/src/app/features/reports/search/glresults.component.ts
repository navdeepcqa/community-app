import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { quiet } from '../reports-common';
import { AccountsSummary, EntitySummary, SearchApi, SearchResult } from './search.api';

/** At most this many results are listed (201 shown, with a message), as SearchController. */
export const MAX_RESULTS = 200;

/**
 * `#/search/:query` (S9-R007), the top-bar search. Port of `views/search/glresults.html` + SearchController:
 * GET /search with `query`, `resource` and `exactMatch` from the route; the zoom icon of a client, group or center
 * shows its accounts beside the list.
 */
@Component({
  selector: 'mifos-r-glresults',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './glresults.html',
})
export class GlresultsComponent implements OnInit {
  readonly query = input<string | null>(null);
  readonly resource = input<string | null>(null);
  readonly exactMatch = input<string | null>(null);
  private readonly api = inject(SearchApi);

  searchResults: SearchResult[] = [];
  showMsg = false;
  flag = false;
  selected: number | undefined;
  client: EntitySummary | '' | undefined;
  group: EntitySummary | '' | undefined;
  center: EntitySummary | '' | undefined;
  clientAccounts: AccountsSummary | undefined;
  groupAccounts: AccountsSummary | undefined;
  centerAccounts: AccountsSummary | undefined;
  /** Referenced by the template's loan filters but never defined by the controller (matches everything). */
  readonly isNotClosed = undefined;

  ngOnInit(): void {
    const query = this.query() == 'undefined' ? '' : (this.query() ?? undefined);
    quiet(
      this.api.search({ query, resource: this.resource() ?? undefined, exactMatch: this.exactMatch() ?? undefined }),
      (data) => {
        if (data.length > MAX_RESULTS) {
          this.searchResults = data.slice(0, MAX_RESULTS + 1);
          this.showMsg = true;
        } else {
          this.searchResults = data;
        }
        if (this.searchResults.length <= 0) {
          this.flag = true;
        }
      },
    );
  }

  getClientDetails(clientId: number): void {
    this.selected = clientId;
    quiet(this.api.client(clientId), (data) => {
      this.group = '';
      this.client = data;
      this.center = '';
    });
    quiet(this.api.clientAccounts(clientId), (data) => (this.clientAccounts = data));
  }

  getGroupDetails(groupId: number): void {
    this.selected = groupId;
    quiet(this.api.group(groupId), (data) => {
      this.client = '';
      this.center = '';
      this.group = data;
    });
    quiet(this.api.groupAccounts(groupId), (data) => (this.groupAccounts = data));
  }

  getCenterDetails(centerId: number): void {
    this.selected = centerId;
    quiet(this.api.center(centerId), (data) => {
      this.client = '';
      this.group = '';
      this.center = data;
    });
    quiet(this.api.centerAccounts(centerId), (data) => (this.centerAccounts = data));
  }

  /** `client?.x` on a value that may be '' (cleared): the template reads through this. */
  entity(value: EntitySummary | '' | undefined): EntitySummary | undefined {
    return value || undefined;
  }
}
