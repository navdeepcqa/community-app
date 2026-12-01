import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LocalStorageService } from '../../core/local-storage.service';
import { PaginationComponent } from '../../shared/pagination.component';

export interface Notification {
  id?: number;
  objectType?: string;
  objectId?: number;
  content?: string;
  createdAt?: string;
  isRead?: boolean;
}

/** Same map as NotificationsController.objTypeUrlMap (including the baseline's missing slash for fixedDeposit). */
export const OBJECT_TYPE_URLS: Record<string, string> = {
  client: '/viewclient/',
  group: '/viewgroup/',
  loan: '/viewloanaccount/',
  shareAccount: '/viewshareaccount/',
  fixedDeposit: 'viewfixeddepositaccount/',
  recurringDepositAccount: '/viewrecurringdepositaccount/',
  shareProduct: '/viewshareproduct/',
  savingsAccount: '/viewsavingaccount/',
  center: '/viewcenter/',
  loanProduct: '/viewloanproduct/',
};

export const NOTIFICATIONS_PER_PAGE = 15;

/**
 * Route `#/notifications` (S1-R014). Port of views/notification/notifications.html + NotificationsController
 * (initNotificationsPage, getResultsPage, navigateToAction): server-side pagination, 15 per page, unread rows
 * highlighted, the first page cached in the `notifications` storage key.
 */
@Component({
  selector: 'mifos-notifications',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, PaginationComponent],
  template: `
    <div class="content-container">
      <div class="card">
        <div class="content">
          <table class="table">
            <thead>
              <tr>
                <th>{{ 'label.heading.notification' | translate }}</th>
                <th>{{ 'label.heading.createdAt' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (n of notifications(); track $index) {
                <tr class="pointer-main" [class.new-notification]="!n.isRead" (click)="navigateToAction(n)">
                  <td class="pointer">{{ n.content }}</td>
                  <td>{{ n.createdAt }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="perPage" (pageChange)="getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class NotificationsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);

  readonly perPage = NOTIFICATIONS_PER_PAGE;
  readonly notifications = signal<Notification[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);

  ngOnInit(): void {
    this.api
      .get<{ totalFilteredRecords: number; pageItems: Notification[] }>('notifications', { isRead: true, limit: this.perPage, offset: 0 })
      .subscribe({
        next: (data) => {
          this.total.set(data.totalFilteredRecords);
          this.notifications.set(data.pageItems);
          // The legacy controller stores JSON.stringify(items) through localStorageService.
          this.storage.set('notifications', JSON.stringify(data.pageItems));
        },
        error: () => undefined,
      });
  }

  getResultsPage(pageNumber: number): void {
    this.page.set(pageNumber);
    this.api
      .get<{ pageItems: Notification[] }>('notifications', { isRead: true, limit: this.perPage, offset: (pageNumber - 1) * this.perPage })
      .subscribe({ next: (data) => this.notifications.set(data.pageItems), error: () => undefined });
  }

  navigateToAction(n: Notification): void {
    if (!n.objectType || typeof n.objectType !== 'string') {
      console.error('no object type found');
      return;
    }
    const url = OBJECT_TYPE_URLS[n.objectType];
    if (!url) {
      return;
    }
    this.bridge.navigate(url + n.objectId);
  }
}
