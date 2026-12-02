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
  booleanAttribute,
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
  /** `track by` value per option element (see `legacyTrackBy`). */
  readonly trackKeys = new Map<HTMLOptionElement, unknown>();
  value: unknown;

  /**
   * Opt-in AngularJS `ng-options` selection rules (off by default, so existing screens are unchanged): a model value
   * that matches no option selects the provided empty option when it is null/undefined, otherwise AngularJS prepends
   * and selects an "unknown" `<option value="?">`, removed again once a real option is selected. Matching is strict
   * (`number:1` never matches `'1'`), like AngularJS's hashKey lookup. A selection made by the user is left as it is
   * until the model is written again (ngModel does not re-render view-originated changes).
   */
  @Input({ transform: booleanAttribute }) legacyNgOptions = false;

  /**
   * `ng-options="… track by expr"`: the expression applied to the model value. AngularJS evaluates it on the selected
   * value itself, so with `x.id as x.name … track by x.id` the model (an id) never matches and `?` stays selected.
   * Options give their key with `[legacyTrackBy]` (rendered as the plain option value, e.g. `1`).
   */
  @Input() legacyTrackBy: ((value: unknown) => unknown) | null = null;

  private unknownEl: HTMLOptionElement | null = null;
  private viewOwned = false;
  private onChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private readonly el: ElementRef<HTMLSelectElement>) {}

  @HostListener('change')
  handleChange(): void {
    const opt = this.el.nativeElement.selectedOptions[0];
    if (this.legacyNgOptions) {
      // readValue: the unknown option reads as null; a real option removes the unknown one
      if (opt && opt !== this.unknownEl) {
        this.removeUnknown();
      }
      this.viewOwned = true;
      const lv = !opt || opt === this.unknownEl ? null : this.options.has(opt) ? this.options.get(opt) : opt.value;
      this.value = lv;
      this.onChange(lv);
      return;
    }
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
    this.viewOwned = false;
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

  register(opt: HTMLOptionElement, v: unknown): void {
    this.options.set(opt, v);
  }

  unregister(opt: HTMLOptionElement): void {
    this.options.delete(opt);
    this.trackKeys.delete(opt);
  }

  registerTrack(opt: HTMLOptionElement, key: unknown): void {
    this.trackKeys.set(opt, key);
  }

  sync(): void {
    if (this.legacyNgOptions) {
      this.syncNgOptions();
      return;
    }
    const sel = this.el.nativeElement;
    const opts = Array.from(sel.options);
    const idx = opts.findIndex((o) => sameValue(this.options.has(o) ? this.options.get(o) : o.value, this.value));
    if (sel.selectedIndex !== idx) {
      sel.selectedIndex = idx;
    }
  }

  /** AngularJS `writeNgOptionsValue` + `selectUnknownOrEmptyOption`. */
  private syncNgOptions(): void {
    if (this.viewOwned) {
      return;
    }
    const sel = this.el.nativeElement;
    const opts = Array.from(sel.options).filter((o) => o !== this.unknownEl);
    const key = (o: HTMLOptionElement) => (this.options.has(o) ? this.options.get(o) : o.value);
    const isEmpty = (o: HTMLOptionElement) => {
      const k = key(o);
      return k === null || k === undefined || k === '';
    };
    let match: HTMLOptionElement | undefined;
    if (this.legacyTrackBy) {
      const t = this.legacyTrackBy(this.value);
      match = t === undefined ? undefined : opts.find((o) => this.trackKeys.has(o) && this.trackKeys.get(o) === t);
    } else {
      match = opts.find((o) => !isEmpty(o) && key(o) === this.value);
    }
    if (!match && (this.value === null || this.value === undefined)) {
      match = opts.find(isEmpty);
    }
    if (match) {
      this.removeUnknown();
      if (sel.options[sel.selectedIndex] !== match) {
        match.selected = true;
      }
      return;
    }
    if (!this.unknownEl) {
      this.unknownEl = sel.ownerDocument.createElement('option');
      this.unknownEl.value = '?';
    }
    if (this.unknownEl.parentNode !== sel) {
      sel.insertBefore(this.unknownEl, sel.firstChild);
    }
    if (sel.options[sel.selectedIndex] !== this.unknownEl) {
      this.unknownEl.selected = true;
    }
  }

  private removeUnknown(): void {
    this.unknownEl?.remove();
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

  constructor(
    private readonly el: ElementRef<HTMLOptionElement>,
    @Optional() @Host() private readonly select: LegacySelectValueAccessor | null,
  ) {}

  @Input()
  set ngValue(v: unknown) {
    this.hasNgValue = true;
    this.model = v;
    this.select?.register(this.el.nativeElement, v);
    this.apply();
  }

  /** `track by` key of this option (AngularJS renders it as the plain option value, e.g. `1`). */
  @Input()
  set legacyTrackBy(v: unknown) {
    this.hasTrack = true;
    this.track = v;
    this.select?.registerTrack(this.el.nativeElement, v);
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

  private apply(): void {
    const want = this.unknown
      ? '?'
      : this.hasTrack
        ? this.track === null || this.track === undefined
          ? ''
          : String(this.track)
        : this.hasNgValue
          ? legacyOptionValue(this.model)
          : this.raw;
    if (want !== null && this.el.nativeElement.value !== want) {
      this.el.nativeElement.value = want;
    }
  }
}

/** Import next to FormsModule / ReactiveFormsModule in migrated screens. */
export const LEGACY_SELECT = [LegacySelectValueAccessor, LegacyOption] as const;
