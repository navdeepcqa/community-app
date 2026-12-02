import { Directive, ElementRef, HostListener, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';

/**
 * Port of the legacy `number-format` attribute (directives/NumberFormatDirective.js): the model holds the digits with
 * the locale's decimal separator and no grouping ("12345.5"); the input shows them grouped through the AngularJS
 * `number` filter ("12,345.5"), re-formatted after each keystroke.
 */
@Directive({
  selector: 'input[mifosNumberFormat]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NumberFormatDirective), multi: true }],
})
export class NumberFormatDirective implements ControlValueAccessor {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly bridge = inject(LegacyBridgeService);
  private onChange: (v: string | null | undefined) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  private decimalSep(): string {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const locale = this.bridge.get<any>('$locale');
    return locale?.NUMBER_FORMATS?.DECIMAL_SEP ?? '.';
  }

  private format(value: number, fractionLength?: number): string {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const $filter = this.bridge.get<any>('$filter');
    if ($filter) {
      return $filter('number')(value, fractionLength);
    }
    return value.toLocaleString('en-US', fractionLength === undefined ? {} : { minimumFractionDigits: fractionLength, maximumFractionDigits: fractionLength });
  }

  /** The model value as the legacy parser last set it (`modelCtrl.$modelValue`). */
  private model: unknown = undefined;

  writeValue(value: unknown): void {
    this.model = value;
    if (value === null || value === undefined || value === '') {
      this.el.nativeElement.value = '';
      return;
    }
    const text = String(value).replace(this.decimalSep(), '.');
    const fraction = (text.split('.')[1] || '').length;
    this.el.nativeElement.value = this.format(Number(text), fraction);
  }

  registerOnChange(fn: (v: string | null | undefined) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.el.nativeElement.disabled = disabled;
  }

  /**
   * The legacy `$parsers` function: an empty text parses to `undefined` (the key is then left out of the request body);
   * otherwise digits plus the locale separator. The text is re-shown through the `number` filter only when the parsed
   * value changed (`result !== $modelValue`), so a trailing separator or a rejected character stays visible until then.
   */
  @HostListener('input')
  onInput(): void {
    const sep = this.decimalSep();
    const raw = this.el.nativeElement.value;
    if (!raw) {
      this.model = undefined;
      this.onChange(undefined);
      return;
    }
    const index = raw.indexOf(sep);
    let decimal = raw;
    let fraction = '';
    let fractionLength: number | undefined;
    if (index >= 0) {
      decimal = raw.substring(0, index);
      fraction = raw.substring(index + 1);
      fractionLength = index !== raw.length - 1 ? fraction.length : 0;
    }
    decimal = decimal.replace(/[^0-9]/g, '');
    fraction = fraction.replace(/[^0-9]/g, '');
    const result = fraction.length > 0 ? decimal + sep + fraction : decimal;
    if (result !== this.model) {
      const shown = this.format(+(decimal + '.' + fraction), fractionLength);
      queueMicrotask(() => {
        this.el.nativeElement.value = shown;
      });
    }
    this.model = result;
    this.onChange(result);
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }
}
