import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Injectable, TemplateRef, inject } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { openLegacyModal } from './legacy-modal';

/**
 * `$uibModal.open({templateUrl: 'x.html', controller: …})` for the screens, on the shared dialog mechanism
 * (`shared/legacy-modal.ts`: ng-bootstrap with Bootstrap 3 classes). The dialog content stays the legacy markup, kept
 * in an `<ng-template #tpl_x let-m>` of the screen; the legacy modal controller's functions are passed as the template
 * context (`m.delete()`, `m.cancel()`).
 */
export interface TemplateDialogRef {
  close(result?: unknown): void;
  dismiss(reason?: unknown): void;
  readonly result: Promise<unknown>;
}

/** Renders a screen's `<ng-template>` inside the shared legacy dialog; focuses its root like UI Bootstrap. */
@Component({
  selector: 'mifos-legacy-template-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NgTemplateOutlet],
  template: `<div tabindex="-1" ngbAutofocus><ng-container *ngTemplateOutlet="template; context: context"></ng-container></div>`,
})
export class TemplateDialogComponent {
  template: TemplateRef<unknown> | null = null;
  context: object = {};
}

@Injectable({ providedIn: 'root' })
export class TemplateDialogService {
  private readonly modals = inject(NgbModal);

  open<C extends object>(template: TemplateRef<C>, context: C = {} as C, size?: 'sm' | 'lg'): TemplateDialogRef {
    const ref = openLegacyModal(this.modals, TemplateDialogComponent, undefined, size ? { size } : {});
    const dialog = ref.componentInstance as TemplateDialogComponent;
    dialog.template = template as TemplateRef<unknown>;
    dialog.context = context;
    ref.result.catch(() => undefined);
    return { close: (r?: unknown) => ref.close(r), dismiss: (r?: unknown) => ref.dismiss(r), result: ref.result };
  }
}
