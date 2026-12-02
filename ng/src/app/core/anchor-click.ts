/**
 * AngularJS parity: legacy views wrap buttons in links, e.g. `<a id="cancel" href="#/offices"><button type="reset">`.
 * A click on the inner button activates the button, not the link, so the browser does not follow the href; under
 * AngularJS the $location click handler still followed the closest `<a href="#/…">` (cases 76/153/154: Cancel on Edit
 * Office returns to #/offices). Re-create that: follow the closest hash link of a clicked inner control.
 */
export function followClosestHashLink(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return null;
  const target = e.target as Element | null;
  if (!target || typeof target.closest !== 'function') return null;
  const link = target.closest('a[href]') as HTMLAnchorElement | null;
  if (!link || link === target) return null; // the link itself: the browser follows it
  const href = link.getAttribute('href') || '';
  if (!href.startsWith('#/') || link.target) return null;
  const inner = target.closest('button, input, select, textarea');
  if (!inner || !link.contains(inner)) return null; // only inner activatable controls swallow the link
  return href;
}

export function installAnchorClickParity(doc: Document = document): void {
  doc.addEventListener('click', (e) => {
    const href = followClosestHashLink(e as MouseEvent);
    if (href && doc.defaultView && doc.defaultView.location.hash !== href) {
      doc.defaultView.location.hash = href.slice(1);
    }
  });
}
