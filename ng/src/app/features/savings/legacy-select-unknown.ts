import { Directive, ElementRef, forwardRef, inject } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { LegacyOption, LegacySelectValueAccessor } from '../../shared/legacy-select';

/* eslint-disable @typescript-eslint/no-explicit-any */

const UNKNOWN_ATTR = 'data-legacy-unknown';

function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === '';
}

/**
 * S2's `LegacySelectValueAccessor` (AngularJS-format option values) plus AngularJS 1.8's automatic *unknown option*,
 * which the ported S7 templates need because they cannot mark one by hand (S2's `legacyUnknown`):
 *
 * - the model matches an option → that option is selected (no unknown option);
 * - the model is empty (`null`/`undefined`/`''`) and the select has an empty option → the empty option is selected;
 * - otherwise (no match, or an empty model without an empty option, e.g. an empty option list) → AngularJS renders and
 *   selects `<option value="?">` as the first option (`selectCtrl.renderUnknownOption`).
 *
 * Re-selecting the selected option (a `change` event without a new value) updates nothing, like ngModel.
 *
 * Existing ContextQA cases see the same `value` attributes as on the original app (including the `?` option).
 * Provided under the `LegacySelectValueAccessor` token too, so S2's `LegacyOption` registers with it.
 */
@Directive({
  selector:
    'select:not([multiple])[ngModel],select:not([multiple])[formControlName],select:not([multiple])[formControl]',
  standalone: true,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SavingsSelectValueAccessor), multi: true },
    { provide: LegacySelectValueAccessor, useExisting: forwardRef(() => SavingsSelectValueAccessor) },
  ],
})
export class SavingsSelectValueAccessor extends LegacySelectValueAccessor {
  private readonly host: ElementRef<HTMLSelectElement>;

  constructor() {
    const el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
    super(el);
    this.host = el;
  }

  private modelOf(o: HTMLOptionElement): unknown {
    return this.options.has(o) ? this.options.get(o) : o.value;
  }

  override sync(): void {
    const sel = this.host.nativeElement;
    let unknown = sel.querySelector<HTMLOptionElement>(`option[${UNKNOWN_ATTR}]`);
    const real = Array.from(sel.options).filter((o) => o !== unknown);
    let idx = real.findIndex((o) => {
      const m = this.modelOf(o);
      return m === this.value || (isEmpty(m) && isEmpty(this.value));
    });
    if (idx < 0 && isEmpty(this.value)) {
      idx = real.findIndex((o) => isEmpty(this.modelOf(o)));
    }
    if (idx >= 0) {
      unknown?.remove();
      if (sel.options[sel.selectedIndex] !== real[idx]) {
        real[idx].selected = true;
      }
      return;
    }
    if (!unknown) {
      unknown = document.createElement('option');
      unknown.value = '?';
      unknown.setAttribute(UNKNOWN_ATTR, '');
      sel.insertBefore(unknown, sel.firstChild);
    } else if (sel.firstChild !== unknown) {
      sel.insertBefore(unknown, sel.firstChild);
    }
    if (!unknown.selected) {
      unknown.selected = true;
    }
  }

  override handleChange(): void {
    const opt = this.host.nativeElement.selectedOptions[0];
    if (opt && opt.hasAttribute(UNKNOWN_ATTR)) {
      return; // AngularJS ignores re-selecting the unknown option
    }
    // ngModel's $setViewValue does nothing (no model write, no ng-change) when the selected value is unchanged, e.g.
    // a 'change' event dispatched for the option that is already selected (Playwright's selectOption does this)
    const v = opt ? this.modelOf(opt) : null;
    if (v === this.value || (isEmpty(v) && isEmpty(this.value))) {
      return;
    }
    super.handleChange();
  }
}

/** The S7 select set: S2's option directive with the unknown-option-aware accessor. */
export const SAVINGS_SELECT = [SavingsSelectValueAccessor, LegacyOption] as const;
