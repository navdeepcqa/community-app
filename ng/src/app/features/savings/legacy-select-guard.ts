import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { LegacySelectValueAccessor } from '../../shared/legacy-select';

function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === '';
}

/**
 * ngModel's `$setViewValue` does nothing (no model write, no `ng-change`) when a `change` event reports the value that
 * is already selected. Browsers don't fire `change` for that, but automation does (Playwright's `selectOption`
 * dispatches it for the selected option too), and on S7's FD edit form the handler then re-fetched the product
 * template and replaced the period selections, which AngularJS never does.
 *
 * Not a value accessor: it sits next to the shared `LegacySelectValueAccessor` (LEGACY_SELECT) and stops such
 * `change` events in the capture phase, before the accessor's own listener, when the selected option's model value
 * equals the accessor's current value.
 */
@Directive({ selector: 'select:not([multiple])[ngModel]', standalone: true })
export class SelectSameValueGuardDirective implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly accessor = inject(LegacySelectValueAccessor, { self: true, optional: true });

  private readonly listener = (e: Event): void => {
    if (!this.accessor) {
      return;
    }
    const opt = this.el.nativeElement.selectedOptions[0];
    const map = this.accessor.options;
    const v = opt ? (map.has(opt) ? map.get(opt) : opt.value) : null;
    if (v === this.accessor.value || (isEmpty(v) && isEmpty(this.accessor.value))) {
      e.stopImmediatePropagation();
    }
  };

  ngOnInit(): void {
    this.el.nativeElement.addEventListener('change', this.listener, true);
  }

  ngOnDestroy(): void {
    this.el.nativeElement.removeEventListener('change', this.listener, true);
  }
}
