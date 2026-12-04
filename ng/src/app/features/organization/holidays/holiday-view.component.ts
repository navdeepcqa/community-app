import { ChangeDetectionStrategy, Component, Injector, OnInit, computed, inject, input, signal } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { DateFormatPipe } from '../../../shared/pipes';
import { openConfirm } from '../confirm-modal.component';
import { Holiday, HolidaysApi } from './holidays.api';

/**
 * Route `#/viewholiday/:id` (S2-R009). Port of viewholiday.html + ViewHolController.js: Activate (pending holidays,
 * ACTIVATE_HOLIDAY), Edit (pending or active, UPDATE_HOLIDAY) and Delete (not yet deleted, DELETE_HOLIDAY), each
 * with the same confirmation dialog; activate reloads the route, delete goes to the holidays list.
 */
@Component({
  selector: 'mifos-holiday-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective, DateFormatPipe],
  template: `
    @let holiday = data();
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/holidays">{{ 'label.anchor.manageholidays' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ holiday?.name }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="">
            <div class="float-end">
              <div class="mb-3">
                <a
                  [class.ng-hide]="!pending()"
                  (click)="activate()"
                  class="btn btn-primary"
                  [mifosHasPermission]="'ACTIVATE_HOLIDAY'"
                  ><i class="fa fa-unlock-alt "></i>
                  {{ 'label.button.activate' | translate }}</a
                >
                <a
                  [class.ng-hide]="!(pending() || active())"
                  [attr.href]="'#/editholiday/' + (holiday?.id ?? '')"
                  class="btn btn-primary"
                  [mifosHasPermission]="'UPDATE_HOLIDAY'"
                  ><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
                >
                <a
                  [class.ng-hide]="deleted()"
                  (click)="remove()"
                  class="btn btn-danger"
                  [mifosHasPermission]="'DELETE_HOLIDAY'"
                  ><i class="fa fa-trash-o"></i>&nbsp;&nbsp;{{ 'label.button.delete' | translate }}</a
                >
              </div>
            </div>
            <h3 class="bolder">{{ holiday?.name }}</h3>
            <div class="row">
              <div class="col-md-5">
                <table class="table table-bordered">
                  <tbody>
<tr>
                    <td>{{ 'label.heading.name' | translate }}</td>
                    <td>{{ holiday?.name }}</td>
                  </tr>
                  <tr>
                    <td>{{ 'label.heading.fromdate' | translate }}</td>
                    <td>{{ holiday?.fromDate | dateFormat }}</td>
                  </tr>
                  <tr>
                    <td>{{ 'label.heading.todate' | translate }}</td>
                    <td>{{ holiday?.toDate | dateFormat }}</td>
                  </tr>
                  <tr [class.ng-hide]="!(holiday?.repaymentsRescheduledTo === undefined || holiday?.repaymentsRescheduledTo === null)">
                    <td>{{ 'label.heading.repaymentsheduleto' | translate }}</td>
                    <td>{{ 'label.nextrepaymentdate' | translate }}</td>
                  </tr>
                  <tr [class.ng-hide]="holiday?.repaymentsRescheduledTo === undefined || holiday?.repaymentsRescheduledTo === null">
                    <td>{{ 'label.heading.repaymentsheduleto' | translate }}</td>
                    <td>{{ holiday?.repaymentsRescheduledTo | dateFormat }}</td>
                  </tr>
</tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class HolidayViewComponent implements OnInit {
  readonly holidayId = input<string | number | null>(null);
  private readonly api = inject(HolidaysApi);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly bridge = inject(LegacyBridgeService);
  readonly data = signal<Holiday | null>(null);
  readonly pending = computed(() => this.data()?.status?.value === 'Pending for activation');
  readonly active = computed(() => this.data()?.status?.value === 'Active');
  readonly deleted = computed(() => this.data()?.status?.value === 'Deleted');

  ngOnInit(): void {
    this.api.get(this.holidayId()!, 1).subscribe((d) => this.data.set(d));
  }

  activate(): void {
    openConfirm(this.modals, 'label.heading.activateholiday', () => this.api.activate(this.holidayId()!), true, this.injector).then(
      () => this.bridge.reloadRoute(),
      () => undefined,
    );
  }

  remove(): void {
    openConfirm(this.modals, 'label.heading.deleteholiday', () => this.api.delete(this.holidayId()!), true, this.injector).then(
      () => this.bridge.navigate('holidays'),
      () => undefined,
    );
  }
}
