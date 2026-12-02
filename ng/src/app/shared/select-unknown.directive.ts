import { AfterViewChecked, Directive, ElementRef, NgZone, OnDestroy, inject } from '@angular/core';
import { LegacySelectValueAccessor, legacyOptionValue } from './legacy-select';

/** AngularJS `hashKey()` of a model value, as used in the unknown option of a plain `<select ng-model>`. */
export function legacyHashKey(v: unknown): string {
  if (v === undefined) {
    return 'undefined:undefined';
  }
  if (v === null) {
    return 'object:null';
  }
  return legacyOptionValue(v);
}

/**
 * The "unknown" option of a plain AngularJS `<select ng-model>` (static or `ng-repeat` options, no ngOptions), for
 * converted legacy-port screens: options keep their raw `value` strings and match the model by AngularJS hashKey, so a
 * number model (`1`) does not match `<option value="1">`. When nothing matches — and the model is not empty with an
 * empty option present — AngularJS inserts and selects `<option value="? <hashKey(model)> ?">` with no text, and
 * removes it once the model matches. Use with the shared `LegacySelectValueAccessor` (LEGACY_SELECT).
 */
@Directive({ selector: 'select[mifosSelectUnknown]', standalone: true })
export class SelectUnknownDirective implements AfterViewChecked, OnDestroy {
  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly accessor = inject(LegacySelectValueAccessor, { self: true, optional: true });
  private readonly zone = inject(NgZone);
  private unknown: HTMLOptionElement | null = null;
  private destroyed = false;

  ngAfterViewChecked(): void {
    // After the accessor's own sync; outside the zone so the DOM fix-up does not schedule another check.
    this.zone.runOutsideAngular(() => queueMicrotask(() => this.apply()));
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  apply(): void {
    if (this.destroyed || !this.accessor) {
      return;
    }
    const sel = this.el.nativeElement;
    const value = this.accessor.value;
    const opts = Array.from(sel.options).filter((o) => o !== this.unknown);
    const map = this.accessor.options;
    const key = (o: HTMLOptionElement) => {
      const v = map.has(o) ? map.get(o) : o.value;
      return this.accessor?.typedOptions.has(o) ? legacyHashKey(v) : `string:${v}`;
    };
    // Choosing the empty option (`value=""`) gives the model '' — AngularJS keeps that option selected.
    const empty = value === null || value === undefined || value === '';
    let idx = empty ? opts.findIndex((o) => o.value === '') : -1;
    if (idx < 0 && !empty) {
      const want = legacyHashKey(value);
      idx = opts.findIndex((o) => key(o) === want);
    }
    if (idx < 0) {
      const v = `? ${legacyHashKey(value)} ?`;
      if (!this.unknown) {
        this.unknown = document.createElement('option');
        sel.insertBefore(this.unknown, sel.firstChild);
      }
      if (this.unknown.value !== v) {
        this.unknown.value = v;
      }
      if (!this.unknown.selected) {
        this.unknown.selected = true;
      }
    } else {
      if (this.unknown) {
        this.unknown.remove();
        this.unknown = null;
      }
      if (!opts[idx].selected) {
        opts[idx].selected = true;
      }
    }
  }
}
