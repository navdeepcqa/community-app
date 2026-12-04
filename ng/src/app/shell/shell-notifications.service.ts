import { HttpClient } from '@angular/common/http';
import { Injectable, NgZone, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../core/api-config';
import { LocalStorageService } from '../core/local-storage.service';
import { NOTIFICATION_TARGETS, ShellNotification } from './shell-models';

interface NotificationPage {
  totalFilteredRecords?: number;
  pageItems: ShellNotification[];
}

const STORAGE_KEY = 'notifications';
/** Seconds between unread checks (reset by any API response that asks for a refresh). */
export const POLL_SECONDS = 60;

/**
 * Port of NotificationsController (the bell in the top bar): unread count polled every 60 s after sign-in (and right
 * away when an API response carries `X-Notification-Refresh: true`), the last notifications kept under the
 * `notifications` storage key, and the tray (opening it marks them read with PUT /notifications).
 */
@Injectable({ providedIn: 'root' })
export class ShellNotifications {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(LocalStorageService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly base = API_VERSION_PATH + '/notifications';
  private timer: ReturnType<typeof setTimeout> | null = null;

  notifications: ShellNotification[] = [];
  readonly notificationsPerPage = 15;
  numberOfUnreadNotifications = 0;
  totalNotifications: number | undefined;
  counter = 0;

  private page(isRead: boolean, offset: number, limit: number): Observable<NotificationPage> {
    return this.http.get<NotificationPage>(this.base, {
      params: { isRead: String(isRead), limit: String(limit), offset: String(offset) },
    });
  }

  private stored(): ShellNotification[] | null {
    const value = this.storage.get<ShellNotification[]>(STORAGE_KEY);
    return Array.isArray(value) ? value : null;
  }

  private store(): void {
    this.storage.set(STORAGE_KEY, JSON.stringify(this.notifications));
  }

  /** Opening the bell menu. */
  initNotificationTray(): void {
    const read = this.stored();
    if (read == null) {
      this.initNotificationsPage();
    } else {
      this.notifications = read;
    }
    if (this.numberOfUnreadNotifications > 0) {
      this.http.put(this.base, null).subscribe({ error: () => undefined });
      this.numberOfUnreadNotifications = 0;
    }
  }

  initNotificationsPage(): void {
    this.page(true, 0, this.notificationsPerPage || 10).subscribe({
      next: (data) => {
        this.totalNotifications = data.totalFilteredRecords;
        this.notifications = data.pageItems;
        this.store();
      },
      error: () => undefined,
    });
  }

  fetchUnreadNotifications(): void {
    this.page(false, 0, this.notificationsPerPage || 10).subscribe({
      next: (data) => {
        this.numberOfUnreadNotifications = data.pageItems.length;
        this.counter = 0;
        const read = this.stored();
        if (read == null) {
          this.initNotificationsPage();
        } else {
          for (const unread of data.pageItems) {
            for (let i = 0; i < read.length; i++) {
              if (JSON.stringify(read[i]) === JSON.stringify(unread)) {
                read.splice(i, 1);
              }
            }
          }
          this.notifications = data.pageItems.concat(read.slice(0, Math.abs(read.length - data.pageItems.length + 1)));
        }
        this.store();
      },
      error: () => undefined,
    });
  }

  navigateToAction(notification: ShellNotification): void {
    if (!notification.objectType || typeof notification.objectType !== 'string') {
      console.error('no object type found');
      return;
    }
    const target = NOTIFICATION_TARGETS[notification.objectType];
    if (!target) {
      return;
    }
    const path = target + notification.objectId;
    void this.router.navigateByUrl(path.startsWith('/') ? path : '/' + path);
  }

  /** One tick of the poll: every POLL_SECONDS the unread notifications are fetched. */
  private countFromLastResponse(): void {
    this.counter++;
    if (this.counter == POLL_SECONDS) {
      this.counter = 0;
      this.zone.run(() => this.fetchUnreadNotifications());
    }
    this.zone.runOutsideAngular(() => {
      this.timer = setTimeout(() => this.countFromLastResponse(), 1000);
    });
  }

  /** `eventFired`: an API response arrived (with its `X-Notification-Refresh` header value). */
  onApiResponse(notificationStatus: string | null | undefined): void {
    this.counter = 0;
    if (notificationStatus === 'true') {
      this.fetchUnreadNotifications();
    }
  }

  /** After sign-in: restart the poll, forget the stored notifications and fetch the unread ones. */
  onSignedIn(): void {
    this.stop();
    this.storage.remove(STORAGE_KEY);
    this.countFromLastResponse();
    this.fetchUnreadNotifications();
  }

  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
