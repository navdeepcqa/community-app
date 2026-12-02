import { Directive, ElementRef, HostListener, inject } from '@angular/core';

/**
 * AngularJS's `a` directive makes `<a href="">` a no-op (it prevents the default action when `href` is empty), so the
 * legacy action links and pagers (`<a href="" ng-click="…">`) do not navigate. Without it the browser resolves the
 * empty href to the app root. Added to the ported templates' imports (S4 base; same as S8's directive).
 */
@Directive({ selector: 'a[href]', standalone: true })
export class EmptyHrefDirective {
  private readonly el = inject<ElementRef<HTMLAnchorElement>>(ElementRef);

  @HostListener('click', ['$event'])
  onClick(e: Event): void {
    if (this.el.nativeElement.getAttribute('href') === '') {
      e.preventDefault();
    }
  }
}
