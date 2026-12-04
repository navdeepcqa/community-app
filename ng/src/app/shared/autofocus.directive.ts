import { Directive, ElementRef, effect, inject, input } from '@angular/core';

/** `ng-autofocus="expr"` (directives/AutofocusDirective.js): focuses the element when the value becomes true. */
@Directive({ selector: '[mifosAutofocus]', standalone: true })
export class AutofocusDirective {
  readonly mifosAutofocus = input<unknown>(false);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      if (this.mifosAutofocus() === true) {
        setTimeout(() => this.el.nativeElement.focus());
      }
    });
  }
}
