import { Injector, Type } from '@angular/core';
import { NgbModal, NgbModalOptions, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

/**
 * Dialogs opened through ng-bootstrap. Since S11 B2 the app styles with Bootstrap 5, which is what ng-bootstrap renders
 * (`.modal.d-block.show`, `.modal-backdrop.show`), so no class shim is needed any more (Bootstrap 3 needed `in` on the
 * window and backdrop and a z-index fix). The helpers stay as the single place where dialog options are built.
 *
 * Focus: UI Bootstrap focused the dialog itself; ng-bootstrap focuses `[ngbAutofocus]` or else the first focusable
 * element (which opens a date picker on a date field). Dialog templates therefore put `tabindex="-1" ngbAutofocus`
 * on their root element; the style below hides the focus ring on it, as on the legacy dialog.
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
  style.textContent = '[ngbautofocus]:focus{outline:none}';
  doc.head.appendChild(style);
}

/** The options of an ng-bootstrap dialog (component or template) opened like the legacy `$uibModal` one. */
export function legacyModalOptions(options: NgbModalOptions = {}): NgbModalOptions {
  addLegacyModalStyles();
  return { ...options };
}

/** `$uibModal.open(...)` look-alike: an ng-bootstrap dialog with the legacy dialog's focus behaviour. */
export function openLegacyModal<T>(modals: NgbModal, content: Type<T>, injector?: Injector, options: NgbModalOptions = {}): NgbModalRef {
  addLegacyModalStyles();
  return modals.open(content, { injector, ...options });
}
