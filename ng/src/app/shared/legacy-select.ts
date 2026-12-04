import {
  AfterViewChecked,
  Directive,
  DoCheck,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  Optional,
  Host,
  forwardRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * AngularJS-compatible `<select>` / `<option>` values for migrated screens.
 *
 * AngularJS (ngOptions / select with ngModel) renders option values as `<type>:<value>`, e.g. `number:1`,
 * `string:abc`, `boolean:true`, `object:<hashKey>`, an empty placeholder as `""` and an unmatched model as `?`.
 * Angular's built-in SelectControlValueAccessor renders `"<index>: <value>"` (`0: 1`) instead. The rendered value
 * is not visible to users, but automation (the existing ContextQA regression: ~90 cases select options by value,
 * e.g. `number:1` for Head Office) and any external tooling depend on it, so the migrated screens keep the
 * AngularJS format. Selection, change events and model values behave as before; only the `value` attribute differs.
 *
 * Usage: import `LEGACY_SELECT` next to FormsModule/ReactiveFormsModule. The accessor is a custom value accessor, so
 * Angular prefers it over the built-in one for the same select (no "more than one accessor" error).
 */

let objectSeq = 0;
const objectKeys = new WeakMap<object, string>();

/** AngularJS `hashKey`-style string for an option value. */
export function legacyOptionValue(v: unknown): string {
  if (v === null || v === undefined || v === '') {
    return '';
  }
  switch (typeof v) {
    case 'number':
      return `number:${v}`;
    case 'string':
      return `string:${v}`;
    case 'boolean':
      return `boolean:${v}`;
    case 'object': {
      let key = objectKeys.get(v as object);
      if (!key) {
        key = `object:${++objectSeq}`;
        objectKeys.set(v as object, key);
      }
      return key;
    }
    default:
      return String(v);
  }
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }
  // AngularJS treats null/undefined/'' as the empty placeholder.
  const empty = (x: unknown) => x === null || x === undefined || x === '';
  return empty(a) && empty(b);
}

@Directive({
  selector:
    'select:not([multiple])[ngModel],select:not([multiple])[formControlName],select:not([multiple])[formControl]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => LegacySelectValueAccessor), multi: true }],
})
export class LegacySelectValueAccessor implements ControlValueAccessor, AfterViewChecked {
  /** Model value per rendered option element (raw `value` strings are used for options without ngValue). */
  readonly options = new Map<HTMLOptionElement, unknown>();
  /** Options whose model value comes from `[ngValue]` (the rest use their raw `value` attribute). */
  readonly typedOptions = new WeakSet<HTMLOptionElement>();
  value: unknown;
  private onChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private readonly el: ElementRef<HTMLSelectElement>) {}

  @HostListener('change')
  handleChange(): void {
    const opt = this.el.nativeElement.selectedOptions[0];
    const v = opt ? (this.options.has(opt) ? this.options.get(opt) : opt.value) : null;
    this.value = v;
    this.onChange(v);
  }

  @HostListener('blur')
  handleBlur(): void {
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.value = v;
    this.sync();
  }

  registerOnChange(fn: (v: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.el.nativeElement.disabled = disabled;
  }

  ngAfterViewChecked(): void {
    // Angular's built-in accessor still exists on the element (NgSelectOption writes through it when options
    // change); re-assert the selection that matches our model after each check.
    this.sync();
  }

  register(opt: HTMLOptionElement, v: unknown, typed = false): void {
    this.options.set(opt, v);
    if (typed) {
      this.typedOptions.add(opt);
    } else {
      this.typedOptions.delete(opt);
    }
  }

  unregister(opt: HTMLOptionElement): void {
    this.options.delete(opt);
  }

  sync(): void {
    const sel = this.el.nativeElement;
    const opts = Array.from(sel.options);
    const matches = (o: HTMLOptionElement) => sameValue(this.options.has(o) ? this.options.get(o) : o.value, this.value);
    let idx = opts.findIndex(matches);
    if (idx >= 0 && sameValue(this.value, null)) {
      // AngularJS: with an empty model and several empty-valued options (e.g. "All" and "--Select action--", both
      // value=""), the LAST empty option is the one shown (verified on audit and tasks), not the first.
      for (let i = opts.length - 1; i > idx; i--) {
        if (matches(opts[i])) {
          idx = i;
          break;
        }
      }
    }
    if (sel.selectedIndex !== idx) {
      sel.selectedIndex = idx;
    }
  }
}

/**
 * `<select multiple>` with AngularJS option values. Angular's built-in SelectMultipleControlValueAccessor reads the
 * selection back by parsing its own `"<id>: <value>"` option values; once the options carry the AngularJS value (`5`,
 * `number:5`), that parse returns the wrong option (e.g. value `5` was read as Angular option id 5, the sixth option).
 * This accessor keeps the AngularJS values and maps the selection through the registered option models instead.
 */
@Directive({
  selector: 'select[multiple][ngModel],select[multiple][formControlName],select[multiple][formControl]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => LegacySelectMultipleValueAccessor), multi: true }],
})
export class LegacySelectMultipleValueAccessor implements ControlValueAccessor, AfterViewChecked {
  readonly options = new Map<HTMLOptionElement, unknown>();
  value: unknown[] = [];
  private onChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private readonly el: ElementRef<HTMLSelectElement>) {}

  private modelOf(opt: HTMLOptionElement): unknown {
    return this.options.has(opt) ? this.options.get(opt) : opt.value;
  }

  @HostListener('change')
  handleChange(): void {
    const v = Array.from(this.el.nativeElement.selectedOptions).map((o) => this.modelOf(o));
    this.value = v;
    this.onChange(v);
  }

  @HostListener('blur')
  handleBlur(): void {
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.value = Array.isArray(v) ? v : v === null || v === undefined ? [] : [v];
    this.sync();
  }

  registerOnChange(fn: (v: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.el.nativeElement.disabled = disabled;
  }

  ngAfterViewChecked(): void {
    this.sync();
  }

  register(opt: HTMLOptionElement, v: unknown, _typed = false): void {
    this.options.set(opt, v);
  }

  unregister(opt: HTMLOptionElement): void {
    this.options.delete(opt);
  }

  sync(): void {
    for (const o of Array.from(this.el.nativeElement.options)) {
      const want = this.value.some((x) => sameValue(this.modelOf(o), x) || String(this.modelOf(o)) === String(x));
      if (o.selected !== want) {
        o.selected = want;
      }
    }
  }
}

@Directive({ selector: 'option', standalone: true })
export class LegacyOption implements DoCheck, OnDestroy {
  private hasNgValue = false;
  private model: unknown;
  private hasTrack = false;
  private track: unknown;
  private raw: string | null = null;
  private unknown = false;

  /** Marks the emulated AngularJS "unknown value" option, which AngularJS renders with value `?`. */
  @Input({ transform: (v: unknown) => v !== false && v !== 'false' })
  set legacyUnknown(v: boolean) {
    this.unknown = v;
    this.apply();
  }

  private readonly select: LegacySelectValueAccessor | LegacySelectMultipleValueAccessor | null;

  constructor(
    private readonly el: ElementRef<HTMLOptionElement>,
    @Optional() @Host() single: LegacySelectValueAccessor | null,
    @Optional() @Host() multi: LegacySelectMultipleValueAccessor | null,
  ) {
    this.select = single ?? multi;
  }

  @Input()
  set ngValue(v: unknown) {
    this.hasNgValue = true;
    this.model = v;
    this.select?.register(this.el.nativeElement, v, true);
    this.apply();
  }

  /**
   * `ng-options="… track by expr"`: AngularJS renders the track-by value itself as the option value (`1`, not
   * `number:1`). Only the rendered value changes; the model value still comes from ngValue.
   */
  @Input()
  set legacyTrackBy(v: unknown) {
    this.hasTrack = true;
    this.track = v;
    this.apply();
  }

  @Input()
  set value(v: unknown) {
    this.raw = v === null || v === undefined ? '' : String(v);
    if (!this.hasNgValue) {
      this.select?.register(this.el.nativeElement, this.raw);
    }
    this.apply();
  }

  ngDoCheck(): void {
    // The built-in NgSelectOption sets `"<index>: <value>"` whenever its own input changes; keep ours.
    this.apply();
  }

  ngOnDestroy(): void {
    this.select?.unregister(this.el.nativeElement);
  }

  /**
   * AngularJS ngOptions renders every list item with its hashKey, so an item whose value is `''` is `string:`; only
   * the static empty option (`[ngValue]="null"` here) renders as `''`.
   */
  private typedValue(): string {
    if (this.model === '' && this.el.nativeElement.closest('select')?.hasAttribute('mifosngoptions')) {
      return 'string:';
    }
    return legacyOptionValue(this.model);
  }

  private apply(): void {
    const want = this.unknown
      ? '?'
      : this.hasTrack
        ? this.track === null || this.track === undefined
          ? ''
          : String(this.track)
        : this.hasNgValue
          ? this.typedValue()
          : this.raw;
    if (want !== null && this.el.nativeElement.value !== want) {
      this.el.nativeElement.value = want;
    }
  }
}

/** Import next to FormsModule / ReactiveFormsModule in migrated screens. */
export const LEGACY_SELECT = [LegacySelectValueAccessor, LegacySelectMultipleValueAccessor, LegacyOption] as const;
