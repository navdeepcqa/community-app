import { AfterViewChecked, Directive, ElementRef, NgZone, OnDestroy, inject } from '@angular/core';
import { LegacySelectValueAccessor } from './legacy-select';

/**
 * The "unknown" option of AngularJS ngOptions, for converted `<select ng-options>` (legacy-port screens, S4 onward).
 *
 * ngOptions selects the empty option (`<option value="">`) only when the model is `null`/`undefined`, and selects the
 * option whose value is `===` the model otherwise. When nothing matches (no empty option and an empty model, or a model
 * value that is not in the list — e.g. `''` or an id missing from the options), it inserts and selects an extra first
 * option with value `?` and no text, and removes it again once the model matches. Works with the shared
 * `LegacySelectValueAccessor` (LEGACY_SELECT), which keeps the AngularJS option values (`number:1`).
 */
@Directive({ selector: 'select[mifosNgOptions]', standalone: true })
export class NgOptionsUnknownDirective implements AfterViewChecked, OnDestroy {
  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly accessor = inject(LegacySelectValueAccessor, { self: true, optional: true });
  private readonly zone = inject(NgZone);
  private unknown: HTMLOptionElement | null = null;
  private destroyed = false;

  ngAfterViewChecked(): void {
    // After the accessor's own sync in the same check. Outside the Angular zone: the DOM fix-up must not schedule
    // another change-detection pass (the legacy-port screens re-render whenever the zone settles).
    this.zone.runOutsideAngular(() => queueMicrotask(() => this.apply()));
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  /** The model value of an option (typed ngValue, or the raw value attribute). */
  private optionValue(o: HTMLOptionElement): unknown {
    const map = this.accessor?.options;
    return map && map.has(o) ? map.get(o) : o.value;
  }

  apply(): void {
    if (this.destroyed || !this.accessor) {
      return;
    }
    const sel = this.el.nativeElement;
    const value = this.accessor.value;
    const opts = Array.from(sel.options).filter((o) => o !== this.unknown);
    // The empty option is the static `<option value="">` (converted to `[ngValue]="null"`); a list item whose value is
    // `''` is an ordinary option (AngularJS `string:`) that matches a `''` model.
    const isEmptyOption = (o: HTMLOptionElement) => {
      const v = this.optionValue(o);
      return this.accessor?.typedOptions.has(o) ? v === null || v === undefined : v === null || v === undefined || v === '';
    };
    const idx = opts.findIndex((o) =>
      value === null || value === undefined ? isEmptyOption(o) : !isEmptyOption(o) && this.optionValue(o) === value,
    );
    if (idx < 0) {
      if (!this.unknown) {
        this.unknown = document.createElement('option');
        this.unknown.value = '?';
        sel.insertBefore(this.unknown, sel.firstChild);
      }
      if (!this.unknown.selected) {
        this.unknown.selected = true;
      }
    } else {
      if (this.unknown) {
        this.unknown.remove();
        this.unknown = null;
      }
      const target = opts[idx];
      if (!target.selected) {
        target.selected = true;
      }
    }
  }
}
