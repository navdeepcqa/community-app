import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { NavigationService } from '../../core/navigation.service';
import { ShellState } from '../../shell/shell-state.service';
import { TypeaheadDirective } from '../../shared/ui-bootstrap';
import { SEARCH_PARAMS, searchRoute } from './expert-search';

/**
 * Routes `#/` and `#/home` (S1-R001, S1-R003). Port of views/home.html and the role home pages
 * (views/private/home_<role>.html with ExpertSearchController):
 * - signed out: the "you need to log in" card;
 * - signed in: the role's home page from `currentSession.user.getHomePageIdentifier()` (MainController, roleMap):
 *   `superuser` (welcome, Home/Dashboard switch, activity search, navigation guide, logo), `default` (same without the
 *   switch), `branchmanager` and `funder` (empty pages in the baseline).
 *   The Home/Dashboard labels are not highlighted: the baseline uses `btn-radio`, which ui-bootstrap 1.3 no longer
 *   recognises (only `uib-btn-radio`), so neither label gets the `active` class.
 */
@Component({
  selector: 'mifos-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TranslatePipe, TypeaheadDirective],
  template: `
    @let ident = homePage();
    @if (ident === null) {
      <div class="card card-body mb-4">
        <p>{{ 'label.youneedtologintoaccessthisarea' | translate }}</p>
      </div>
    } @else if (ident === 'superuser' || ident === 'default') {
      <div class="content-container">
        <div class="card card-body mb-4 row mx-0" id="expertsearch">
          @if (ident === 'superuser') {
            <h3 class="paddedleft px-0">
              <strong>{{ 'label.heading.welcome' | translate }}, {{ userName() }}</strong>
              <div class="btn-group float-end">
                <label class="btn btn-primary"><i class="fa fa-home"></i>&nbsp;&nbsp;{{ 'label.heading.home' | translate }}</label>
                <label class="btn btn-primary" (click)="switchToDashboard()"><i class="fa fa-tachometer"></i>&nbsp;&nbsp;{{ 'label.heading.dashboard' | translate }}</label>
              </div>
            </h3>
          } @else {
            <div class="toolbar px-0">
              <h3 class="paddedleft"><strong>{{ 'label.heading.welcome' | translate }}, {{ userName() }}</strong></h3>
            </div>
          }
          <hr />
          <input
            id="expert"
            type="text"
            class="col-md-4 form-control"
            autocomplete="off"
            [attr.placeholder]="'label.input.searchactivities' | translate"
            [attr.aria-label]="'label.input.searchactivities' | translate"
            [mifosTypeahead]="searchParams"
            (selectItem)="search($event)"
          />
          <div id="home" class="row px-0">
            <div class="col-md-8">
              <h3>{{ 'label.heading.navigation.guide' | translate }}:</h3>
              <i class="fa fa-arrow-left"></i>{{ 'label.heading.left.shortcuts' | translate }} &nbsp;&nbsp;
              <i class="fa fa-arrow-up"></i>{{ 'label.heading.top.menu' | translate }} &nbsp;&nbsp;
              <i class="fa fa-arrow-up top-right"></i>{{ 'label.heading.right.search' | translate }}
            </div>
            <div class="col-md-6 offset-md-3">
              @if (largeLogo()) {
                <img [src]="largeLogo()" alt="MifosX" class="img-fluid" />
              } @else {
                <img src="./images/mifos_lg-logo.jpg" alt="MifosX" class="img-fluid" />
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class HomeComponent implements OnInit {
  private readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly shell = inject(ShellState);
  readonly searchParams = SEARCH_PARAMS;

  ngOnInit(): void {
    // ng-autofocus="true" on the activity search
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('#expert')?.focus());
  }

  /** null when signed out; otherwise the role home page identifier. */
  homePage(): string | null {
    const user = this.shell.currentSession?.user;
    if (!user) {
      return null;
    }
    try {
      return user.getHomePageIdentifier();
    } catch {
      return 'default';
    }
  }

  userName(): string {
    return this.shell.currentSession?.user?.name ?? '';
  }

  /** MainController's white-label logo (`isLargeLogoPath`/`largeLogoPath`). */
  largeLogo(): string | null {
    return this.shell.logo.largeLogo || null;
  }

  search(activity: string): void {
    this.nav.go(searchRoute(activity));
  }

  switchToDashboard(): void {
    this.nav.go('/richdashboard');
  }
}
