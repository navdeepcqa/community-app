/**
 * Every dialog (ng-bootstrap `ngb-modal-window`, role="dialog" aria-modal="true") gets an accessible name: its
 * `aria-labelledby` points at the dialog's title. The dialogs of this app are rendered from many templates (and a few
 * components) that show the title as a heading inside `.modal-header` (or `.modal-title`), so one observer names them all
 * instead of every call site passing an id.
 *
 * Title: `.modal-title`, else a heading in `.modal-header`, else the first heading of the dialog, else the text of
 * `.modal-header`, else the header's image (its alt). A title without an id gets one. Dialogs whose content shows the title late (translations, data) are
 * labelled as soon as it appears; the attribute is also put back if ng-bootstrap's own host binding removes it.
 *
 * Must be installed outside the Angular zone (see app.config.ts): zone.js patches MutationObserver, and a callback running
 * inside the zone triggers change detection after each DOM mutation, which mutates the DOM again.
 */
export const DIALOG_SELECTOR = 'ngb-modal-window, .modal[role="dialog"]'; // ng-bootstrap windows and shared/ui-bootstrap ModalService windows
const HEADINGS = 'h1,h2,h3,h4,h5,h6';
let counter = 0;

export function findDialogTitle(dialog: Element): Element | null {
  const byClass = dialog.querySelector('.modal-title');
  if (byClass) return byClass;
  const inHeader = dialog.querySelector(`.modal-header :is(${HEADINGS})`);
  if (inHeader) return inHeader;
  const heading = dialog.querySelector(HEADINGS);
  if (heading) return heading;
  const header = dialog.querySelector('.modal-header');
  if (header && (header.textContent ?? '').trim()) return header;
  return dialog.querySelector('.modal-header img[alt]:not([alt=""])'); // image dialogs (avatar, signature): the alt text names them
}

/** Points the dialog's aria-labelledby at its title. Returns true when a title was found. */
export function labelDialog(dialog: Element): boolean {
  const title = findDialogTitle(dialog);
  if (!title) return false;
  if (!title.id) title.id = `mifos-dialog-title-${++counter}`;
  if (dialog.getAttribute('aria-labelledby') !== title.id) dialog.setAttribute('aria-labelledby', title.id);
  return true;
}

export function installDialogLabels(doc: Document = document): () => void {
  const view = doc.defaultView;
  if (!view || typeof view.MutationObserver !== 'function') return () => undefined;
  const dialogs = (root: ParentNode): Element[] => Array.from(root.querySelectorAll(DIALOG_SELECTOR));
  const label = (): void => {
    for (const d of dialogs(doc)) labelDialog(d);
  };
  const observer = new view.MutationObserver(label);
  observer.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-labelledby'] });
  label();
  return () => observer.disconnect();
}
