import { ChangeDetectionStrategy, Component, Injector, inject } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { openLegacyModal } from '../../shared/legacy-modal';

/**
 * The legacy confirmation dialog used across Organization screens (`$uibModal.open({templateUrl: 'xxx.html'})` with
 * `modal-header silver` + `<api-validate>` + Cancel/Confirm). Confirm runs the request; on success the dialog closes
 * and `done` runs, on failure it stays open and the API error shows inside it, like the original.
 */
@Component({
  selector: 'mifos-confirm-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, ApiValidateComponent],
  template: `
    <div class="modal-header silver" tabindex="-1" ngbAutofocus>
      <h3 class="bolder">{{ title | translate }}</h3>
    </div>
    <div class="modal-body">
      @if (withErrors) {
        <mifos-api-validate />
      }
      <br />
      <button class="btn btn-outline-secondary" (click)="modal.dismiss('cancel')">{{ 'label.button.cancel' | translate }}</button>
      <button class="btn btn-primary" (click)="confirm()">{{ 'label.button.confirm' | translate }}</button>
    </div>
  `,
})
export class ConfirmModalComponent {
  title = '';
  withErrors = true;
  readonly modal = inject(NgbActiveModal);
  action: () => Observable<unknown> = () => new Observable((s) => s.complete());

  confirm(): void {
    this.action().subscribe({ next: (r) => this.modal.close(r), error: () => undefined });
  }
}

/** Opens the confirmation dialog; resolves with the action's response when confirmed and successful. */
export function openConfirm(
  modals: NgbModal,
  title: string,
  action: () => Observable<unknown>,
  withErrors = true,
  injector?: Injector,
): Promise<unknown> {
  // The screen's injector: translations and HttpClient live in the lazily created feature injector.
  const ref = openLegacyModal(modals, ConfirmModalComponent, injector);
  ref.componentInstance.action = action;
  ref.componentInstance.title = title;
  ref.componentInstance.withErrors = withErrors;
  return ref.result.catch(() => Promise.reject('dismissed'));
}
