import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { API_VERSION_PATH } from '../../../core/api-config';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { PaginationComponent } from '../../../shared/pagination.component';
import { fieldContains, useSearchCriteria } from '../org-shared';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Route `#/smscampaigns` (S2-R032). Port of smscampaigns.html + SmsCampaignsController.js: server-side pages of 15
 * (`/smscampaigns?limit&offset`), name filter on the current page, filter text kept in `searchCriteria.criterias`.
 * The campaign create/view/edit screens (S2-R033..R035) stay on AngularJS for now (wizard + tabset; see build-s2.md).
 */
@Component({
  selector: 'mifos-sms-campaigns',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, HasPermissionDirective, PaginationComponent, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.smscampaings' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.anchor.smscampaings' | translate }}</h4>
          </div>
          <br />
          <div class="row">
            <div class="col-sm-12 col-md-6">
              <input
                [ngModel]="filterText()"
                (ngModelChange)="filterText.set($event)"
                type="text"
                class="form-control"
                (keyup)="onFilter()"
                [attr.placeholder]="'label.input.filterbyname' | translate"
                [attr.aria-label]="'label.input.filterbyname' | translate"
              />
            </div>
            <div class="col-sm-12 col-md-6">
              <a href="#/createsmscampaign" class="btn btn-primary float-end" [mifosHasPermission]="'CREATE_SMSCAMPAIGN'"
                ><i class="fa fa-plus fa-large"></i>&nbsp;&nbsp;{{ 'label.button.createcampaign' | translate }}</a
              >
            </div>
          </div>
          <br />
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.campaignname' | translate }}</th>
                <th>{{ 'label.heading.templatemsg' | translate }}</th>
                <th>{{ 'label.heading.campaigntype' | translate }}</th>
                <th>{{ 'label.heading.triggertype' | translate }}</th>
                <th>{{ 'label.heading.status' | translate }}</th>
                <th>{{ 'label.heading.approvedby' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (c of rows(); track c.id) {
                <tr class="pointer-main">
                  <td class="pointer" (click)="routeTo(c.id)">{{ c.campaignName }}</td>
                  <td class="pointer" (click)="routeTo(c.id)">{{ c.campaignMessage }}</td>
                  <td class="pointer" (click)="routeTo(c.id)">{{ c.campaignType?.value }}</td>
                  <td class="pointer" (click)="routeTo(c.id)">{{ c.triggerType?.value }}</td>
                  <td class="pointer" (click)="routeTo(c.id)">{{ c.campaignStatus?.value }}</td>
                  <td class="pointer" (click)="routeTo(c.id)">{{ c.smsCampaignTimeLine?.submittedByUsername }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="15" (pageChange)="getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class SmsCampaignsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly criteria = useSearchCriteria(() => this.host.nativeElement, 'criterias');
  readonly campaigns = signal<any[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly filterText = signal('');
  readonly rows = computed(() => this.campaigns().filter((c) => fieldContains(c.campaignName, this.filterText())));

  ngOnInit(): void {
    this.filterText.set(this.criteria.read());
    this.load(0);
  }

  private load(offset: number): void {
    this.http
      .get<any>(API_VERSION_PATH + '/smscampaigns', { params: new HttpParams().set('limit', 15).set('offset', offset) })
      .subscribe((d) => {
        this.campaigns.set(d.pageItems ?? []);
        this.total.set(d.totalFilteredRecords ?? 0);
      });
  }

  getResultsPage(pageNumber: number): void {
    this.page.set(pageNumber);
    this.load((pageNumber - 1) * 15);
  }

  onFilter(): void {
    this.criteria.save(this.filterText());
  }

  routeTo(id: number): void {
    this.bridge.navigate('/viewsmscampaign/' + id);
  }
}
