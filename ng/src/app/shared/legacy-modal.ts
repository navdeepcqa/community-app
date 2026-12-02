import { Injector, Type } from '@angular/core';
import { NgbModal, NgbModalOptions, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

/**
 * The legacy app styles dialogs with Bootstrap 3, where a modal is visible only as `.modal` with `display:block` and
 * `.in` (`.fade` is `opacity:0` until `.in`; `.modal.fade .modal-dialog` is shifted up until `.modal.in`), and the
 * backdrop only as `.modal-backdrop.in` (opacity .5). ng-bootstrap renders Bootstrap 5 classes (`d-block`, `show`),
 * so without this the dialog is in the DOM but transparent; ng-bootstrap also sets the backdrop's inline z-index to the
 * Bootstrap 5 value (1055), which would cover the Bootstrap 3 dialog (1050). Same approach as slice S4's legacy modal styling, made
 * shared: add the Bootstrap 3 `in` class to window and backdrop, and give the window `display:block`.
 *
 * Focus: UI Bootstrap focuses the dialog itself; ng-bootstrap focuses `[ngbAutofocus]` or else the first focusable
 * element (which opens a date picker on a date field). Dialog templates therefore put `tabindex="-1" ngbAutofocus`
 * on their root element.
 */
let stylesAdded = false;

export function addLegacyModalStyles(doc: Document = document): void {
  if (stylesAdded || doc.head.querySelector('style[data-mifos="legacy-modal"]')) {
    stylesAdded = true;
    return;
  }
  stylesAdded = true;
  const style = doc.createElement('style');
  style.setAttribute('data-mifos', 'legacy-modal');
  style.textContent =
    'ngb-modal-window.modal{display:block;overflow-y:auto}' +
    // ng-bootstrap puts an inline z-index of 1055 (Bootstrap 5) on the backdrop, above Bootstrap 3's .modal (1050).
    'ngb-modal-backdrop.modal-backdrop{position:fixed;inset:0;z-index:1040!important}' +
    '[ngbautofocus]:focus{outline:none}';
  doc.head.appendChild(style);
}

/** The options that make an ng-bootstrap dialog (component or template) show like the Bootstrap 3 legacy one. */
export function legacyModalOptions(options: NgbModalOptions = {}): NgbModalOptions {
  addLegacyModalStyles();
  return {
    ...options,
    windowClass: ['in', options.windowClass].filter(Boolean).join(' '),
    backdropClass: ['in', options.backdropClass].filter(Boolean).join(' '),
  };
}

/** `$uibModal.open(...)` look-alike: an ng-bootstrap dialog that Bootstrap 3 CSS shows exactly like the legacy one. */
export function openLegacyModal<T>(modals: NgbModal, content: Type<T>, injector?: Injector, options: NgbModalOptions = {}): NgbModalRef {
  addLegacyModalStyles();
  return modals.open(content, {
    injector,
    ...options,
    windowClass: ['in', options.windowClass].filter(Boolean).join(' '),
    backdropClass: ['in', options.backdropClass].filter(Boolean).join(' '),
  });
}
