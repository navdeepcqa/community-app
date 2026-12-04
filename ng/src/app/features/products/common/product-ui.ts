import { CommonModule, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  HostListener,
  Injectable,
  Injector,
  TemplateRef,
  effect,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbModal, NgbModalRef, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalStorageService } from '../../../core/local-storage.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { EmptyHrefDirective } from '../../../shared/empty-href.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { LateValidateDirective } from '../../../shared/late-validate.directive';
import { LEGACY_SELECT } from '../../../shared/legacy-select';
import { openLegacyModal } from '../../../shared/legacy-modal';
import { NgOptionsUnknownDirective } from '../../../shared/ng-options-unknown.directive';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { NgjsEntriesPipe, NgjsPagePipe, NgjsPipe } from '../../../shared/ngjs-pipes';
import { PaginationComponent } from '../../../shared/pagination.component';
import { DateFormatPipe } from '../../../shared/pipes';
import { ShowHideDirective } from '../../../shared/show-hide.directive';
import { WizardComponent, WzStepComponent } from '../../../shared/wizard.component';
import { NumberFormatDirective } from '../../organization/number-format.directive';

/** `ng-autofocus="expr"` (directives/AutofocusDirective.js): focuses the element when the value becomes true. */
@Directive({ selector: '[mifosAutofocus]', standalone: true })
export class ProductAutofocusDirective {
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

/**
 * `decimals` (directives/DecimalDirective.js): the model is the parsed float (undefined, and the input cleared, when
 * the text is not a number); the input shows the model when it is >= 0 and re-shows the float on change.
 */
@Directive({
  selector: 'input[mifosDecimals]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ProductDecimalsDirective), multi: true }],
})
export class ProductDecimalsDirective implements ControlValueAccessor {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private onChange: (v: number | undefined) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    if (value != null && Number(value) >= 0) {
      this.el.nativeElement.value = String(value);
    }
  }

  registerOnChange(fn: (v: number | undefined) => void): void {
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
    const f = parseFloat(this.el.nativeElement.value);
    if (isNaN(f)) {
      this.el.nativeElement.value = '';
      this.onChange(undefined);
    } else {
      this.onChange(f);
    }
  }

  @HostListener('change')
  onChangeEvent(): void {
    const f = parseFloat(this.el.nativeElement.value);
    this.el.nativeElement.value = isNaN(f) ? '' : String(f);
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }
}

/** Dialog body: the screen's `<ng-template let-m>` rendered with the dialog's context (focus on the dialog itself). */
@Component({
  selector: 'mifos-product-dialog',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<div tabindex="-1" ngbAutofocus><ng-container *ngTemplateOutlet="template; context: { $implicit: context }" /></div>',
})
export class ProductDialogHostComponent {
  template: TemplateRef<unknown> | null = null;
  context: unknown = {};
}

/** Opens a screen's dialog template with Bootstrap 3 styling (what `$uibModal.open({templateUrl})` showed). */
@Injectable({ providedIn: 'root' })
export class ProductDialogs {
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);

  open<C>(template: TemplateRef<unknown>, context: C, options: { size?: string } = {}): NgbModalRef {
    const ref = openLegacyModal(this.modals, ProductDialogHostComponent, this.injector, { size: options.size, backdrop: true });
    const host = ref.componentInstance as ProductDialogHostComponent;
    host.template = template;
    host.context = context;
    return ref;
  }
}

/** Route changes of the product screens (`$location.path(p)` and `$route.reload()` in the legacy controllers). */
@Injectable({ providedIn: 'root' })
export class ProductNavigation {
  private readonly router = inject(Router);

  go(path: string): void {
    void this.router.navigateByUrl(path.startsWith('/') ? path : '/' + path);
  }

  /** Re-creates the current screen (same URL), like `$route.reload()`. */
  reload(): void {
    const url = this.router.url;
    void this.router.navigateByUrl('/__reload', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }

  /** "Top" links on the view screens (`$location.hash(id); $anchorScroll()`). */
  scrollTo(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }
}

/**
 * The user's locale, date format and date output (`scope.optlang.code`, `scope.df`, `dateFilter`), read from the same
 * storage keys the shell uses. Dates go through the app's AngularJS-compatible `date` filter, so request bodies carry
 * exactly the text the original app sent.
 */
@Injectable({ providedIn: 'root' })
export class ProductFormat {
  private readonly storage = inject(LocalStorageService);
  private readonly filters = new NgjsPipe();

  locale(): string {
    return this.storage.languageCode();
  }

  df(): string {
    return this.storage.dateFormat();
  }

  /** `dateFilter(value, format)`. */
  date(value: unknown, format: string = this.df()): string | undefined {
    return this.filters.transform(value, 'date', format);
  }
}

/**
 * List filters remembered in `searchCriteria` (MainController's `scope.searchCriteria[key]` + `saveSC()`), stored under
 * the same key, so the filter text survives navigation like before.
 */
@Injectable({ providedIn: 'root' })
export class ProductSearchCriteria {
  private readonly storage = inject(LocalStorageService);

  private all(): Record<string, string | null> {
    const s = this.storage.get<Record<string, string | null>>('searchCriteria');
    return s && typeof s === 'object' ? s : {};
  }

  /** `if (!sc[key]) { sc[key] = null; saveSC(); } filterText = sc[key] || ''`. */
  read(key: string): string {
    const value = this.all()[key];
    if (!value) {
      this.save(key, null);
    }
    return value || '';
  }

  save(key: string, value: string | null): void {
    const criteria = this.all();
    criteria[key] = value;
    this.storage.set('searchCriteria', criteria);
  }
}

/** ngOptions value equality for `[compareWith]`: an undefined or null model selects the empty option. */
export const ngOptionsCompare = (a: unknown, b: unknown): boolean => a === b || (a == null && b == null);

/** Everything the product templates use (Bootstrap 3 markup, AngularJS option values, legacy form helpers). */
export const PRODUCT_UI_IMPORTS = [
  CommonModule,
  FormsModule,
  TranslatePipe,
  NgbTooltip,
  NgjsPipe,
  NgjsEntriesPipe,
  NgjsPagePipe,
  DateFormatPipe,
  ApiValidateComponent,
  FormValidateComponent,
  HasPermissionDirective,
  ChosenDirective,
  DatePopDirective,
  NumberFormatDirective,
  LateValidateDirective,
  ProductAutofocusDirective,
  ProductDecimalsDirective,
  NgTrimDirective,
  WizardComponent,
  WzStepComponent,
  PaginationComponent,
  EmptyHrefDirective,
  ShowHideDirective,
  ...LEGACY_SELECT,
  NgOptionsUnknownDirective,
];
