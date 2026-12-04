import { AfterViewInit, Directive, ElementRef, inject } from '@angular/core';

/**
 * AngularJS `ng-checked="true"` next to `ng-model` on a checkbox: the box starts checked while the model stays
 * undefined (so the request body is unchanged). Angular's NgModel would write the undefined model as unchecked, so the
 * checked state is re-applied once after its first (microtask) write.
 */
@Directive({ selector: 'input[type=checkbox][mifosInitialChecked]', standalone: true })
export class InitialCheckedDirective implements AfterViewInit {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.el.nativeElement.checked = true;
    });
  }
}
