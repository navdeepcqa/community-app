import { Injector, Type } from '@angular/core';
import { NgbModal, NgbModalOptions, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

/**
 * The legacy app styles dialogs with Bootstrap 3, where a modal is visible only as `.modal` with `display:block` and
 * `.in` (`.fade` is `opacity:0` until `.in`; `.modal.fade .modal-dialog` is shifted up until `.modal.in`), and the
 * backdrop only as `.modal-backdrop.in` (opacity .5). ng-bootstrap renders Bootstrap 5 classes (`d-block`, `show`),
 * so without this the dialog is in the DOM but transparent. Same approach as slice S4's legacy modal styling, made
 * shared: add the Bootstrap 3 `in` class to window and backdrop, and give the window `display:block`.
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
  style.textContent = 'ngb-modal-window.modal{display:block;overflow-y:auto}ngb-modal-backdrop.modal-backdrop{position:fixed;inset:0}';
  doc.head.appendChild(style);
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
