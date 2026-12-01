import {
  ComponentRef,
  Directive,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewContainerRef,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgbDate, NgbDatepicker, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { LegacyBridgeService } from '../core/legacy-bridge.service';
import { LocalStorageService } from '../core/local-storage.service';
import { formatFineractDate } from './pipes';

/** A Fineract date array `[y, M, d]`, a Date, or null. */
export type DateLimit = Date | number[] | null | undefined;

export function toStruct(value: DateLimit): NgbDateStruct | null {
  if (!value) {
    return null;
  }
  if (Array.isArray(value)) {
    return { year: value[0], month: value[1], day: value[2] };
  }
  return { year: value.getFullYear(), month: value.getMonth() + 1, day: value.getDate() };
}

/** Same as the legacy parser: `new Date(text)`, or the raw text when it is not a date. */
export function parseTyped(text: string): Date | string | null {
  if (!text) {
    return null;
  }
  const date = new Date(text);
  return isNaN(date.getTime()) ? text : date;
}

let injectedStyles = false;
function injectPopupStyles(): void {
  if (injectedStyles) {
    return;
  }
  injectedStyles = true;
  // Bootstrap 5 CSS is not loaded during the hybrid (it would restyle the Bootstrap 3 legacy screens), so the popup
  // gets the few rules it needs here, scoped to the date popup only.
  const style = document.createElement('style');
  style.setAttribute('data-mifos', 'date-pop');
  style.textContent =
    'ngb-datepicker.mifos-date-pop{position:absolute;z-index:1050;display:block;background:#fff;' +
    'border:1px solid rgba(0,0,0,.15);border-radius:4px;box-shadow:0 6px 12px rgba(0,0,0,.175);padding:4px;margin-top:2px}' +
    'ngb-datepicker.mifos-date-pop .form-select{display:inline-block;width:auto;height:28px;padding:2px 4px}' +
    'ngb-datepicker.mifos-date-pop .btn-link{padding:2px 6px}' +
    '@media (prefers-reduced-motion: reduce){ngb-datepicker.mifos-date-pop *{transition:none!important}}';
  document.head.appendChild(style);
}

/**
 * Port of the legacy `datepicker-pop` input (app/scripts/modules/datepicker.js): the input shows the date in the
 * user's date format, typed text is parsed with `new Date(text)`, and focusing the input opens a calendar that closes
 * on selection, outside click, Tab or Esc. The calendar is ng-bootstrap's NgbDatepicker (decision D3).
 */
@Directive({
  selector: 'input[mifosDatePop]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DatePopDirective), multi: true }],
})
export class DatePopDirective implements ControlValueAccessor, OnDestroy {
  readonly minDate = input<DateLimit>(null);
  readonly maxDate = input<DateLimit>(null);

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly vcr = inject(ViewContainerRef);
  private readonly storage = inject(LocalStorageService);
  private readonly bridge = inject(LegacyBridgeService);
  private popup: ComponentRef<NgbDatepicker> | null = null;
  private value: Date | string | null = null;
  private onChange: (value: Date | string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private readonly docClick = (event: MouseEvent) => {
    const target = event.target as Node;
    if (this.popup && target !== this.el.nativeElement && !this.popup.location.nativeElement.contains(target)) {
      this.close();
    }
  };

  writeValue(value: Date | string | null): void {
    this.value = value;
    this.el.nativeElement.value = this.format(value);
  }

  registerOnChange(fn: (value: Date | string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.el.nativeElement.disabled = disabled;
  }

  @HostListener('input')
  onInput(): void {
    this.value = parseTyped(this.el.nativeElement.value);
    this.onChange(this.value);
  }

  @HostListener('focus')
  onFocus(): void {
    this.open();
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Tab') {
      this.close();
    }
  }

  ngOnDestroy(): void {
    this.close();
  }

  private format(value: Date | string | null): string {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    return formatFineractDate(value, this.storage.dateFormat(), this.bridge.dateFilter());
  }

  private open(): void {
    if (this.popup) {
      return;
    }
    injectPopupStyles();
    this.popup = this.vcr.createComponent(NgbDatepicker);
    const host = this.popup.location.nativeElement as HTMLElement;
    host.classList.add('mifos-date-pop');
    const current = this.value instanceof Date ? this.value : null;
    const min = toStruct(this.minDate());
    const max = toStruct(this.maxDate());
    if (min) this.popup.setInput('minDate', min);
    if (max) this.popup.setInput('maxDate', max);
    if (current) {
      this.popup.setInput('startDate', toStruct(current));
    }
    this.popup.instance.dateSelect.subscribe((d: NgbDate) => {
      const date = new Date(d.year, d.month - 1, d.day);
      this.writeValue(date);
      this.onChange(date);
      this.close();
    });
    if (current) {
      this.popup.instance.writeValue(toStruct(current));
    }
    setTimeout(() => document.addEventListener('click', this.docClick, true));
  }

  private close(): void {
    document.removeEventListener('click', this.docClick, true);
    if (this.popup) {
      this.popup.destroy();
      this.popup = null;
    }
  }
}
