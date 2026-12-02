import { AfterViewChecked, AfterViewInit, Component, Directive, ElementRef, HostListener, OnDestroy, Pipe, PipeTransform, computed, inject, input, output, signal } from '@angular/core';
import { NgControl } from '@angular/forms';
import { selectNullOption } from '../../shared/chosen.directive';
import { LegacySelectValueAccessor } from '../../shared/legacy-select';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LocalStorageService } from '../../core/local-storage.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * AngularJS `number` filter (locale aware through the legacy `$filter` while the hybrid runs): null/undefined and
 * non-numeric values render as an empty string, like `{{value | number}}` in the legacy templates.
 */
@Pipe({ name: 'ngNumber', standalone: true, pure: false })
export class NgNumberPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);

  transform(value: unknown, fractionSize?: number): string {
    if (value === null || value === undefined || value === '' || isNaN(Number(value))) {
      return '';
    }
    const $filter = this.bridge.get<any>('$filter');
    if ($filter) {
      return $filter('number')(value, fractionSize);
    }
    const n = Number(value);
    return fractionSize === undefined
      ? n.toLocaleString('en-US', { maximumFractionDigits: 3 })
      : n.toLocaleString('en-US', { minimumFractionDigits: fractionSize, maximumFractionDigits: fractionSize });
  }
}

/** The legacy `translate` filter applied to a value that may be empty (avoids ngx-translate errors on null). */
export function safeKey(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

/**
 * Port of `uib-dropdown` (UI Bootstrap 1.3): the host toggles the `open` class, its `[mifosDropdownToggle]` child
 * gets `dropdown-toggle` + `aria-haspopup`/`aria-expanded`, an outside click or a click on a menu item closes it
 * (autoClose "always"), and Escape closes it.
 */
@Directive({ selector: '[mifosDropdown]', standalone: true, host: { class: 'dropdown' } })
export class DropdownDirective implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly docClick = (event: MouseEvent) => {
    const toggle = this.el.nativeElement.querySelector('[mifosDropdownToggle]');
    if (toggle && toggle.contains(event.target as Node)) {
      return;
    }
    this.close();
  };

  get isOpen(): boolean {
    return this.el.nativeElement.classList.contains('open');
  }

  toggle(): void {
    if (this.isOpen) {
      this.close();
    } else {
      this.el.nativeElement.classList.add('open');
      this.setExpanded(true);
      setTimeout(() => document.addEventListener('click', this.docClick, true));
    }
  }

  close(): void {
    document.removeEventListener('click', this.docClick, true);
    this.el.nativeElement.classList.remove('open');
    this.setExpanded(false);
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    this.close();
  }

  ngOnDestroy(): void {
    document.removeEventListener('click', this.docClick, true);
  }

  private setExpanded(value: boolean): void {
    this.el.nativeElement.querySelector('[mifosDropdownToggle]')?.setAttribute('aria-expanded', String(value));
  }
}

@Directive({
  selector: '[mifosDropdownToggle]',
  standalone: true,
  host: { class: 'dropdown-toggle', 'aria-haspopup': 'true', 'aria-expanded': 'false', '(click)': 'onClick($event)' },
})
export class DropdownToggleDirective {
  private readonly dropdown = inject(DropdownDirective);

  onClick(event: Event): void {
    event.preventDefault();
    this.dropdown.toggle();
  }
}

/**
 * The `persistent-tab` behaviour of the legacy `<uib-tabset tabset-name="…">`: the active tab index is stored in the
 * `tabPersistence` storage key per tabset name and restored when the page opens again.
 */
export function useTabPersistence(tabsetName: string): { read: () => number | null; save: (index: number) => void } {
  const storage = inject(LocalStorageService);
  return {
    read: () => {
      const saved = storage.get<Record<string, number>>('tabPersistence');
      if (!saved || typeof saved !== 'object' || saved[tabsetName] === undefined || saved[tabsetName] === null) {
        return null;
      }
      return Number(saved[tabsetName]);
    },
    save: (index: number) => {
      const current = storage.get<Record<string, number>>('tabPersistence');
      const saved = current && typeof current === 'object' ? current : {};
      saved[tabsetName] = index;
      storage.set('tabPersistence', saved);
    },
  };
}

/**
 * Port of UI Bootstrap 1.3 `uib-typeahead` with `typeahead-editable="false"`: after `minLength` characters the source
 * is queried and the matches render in the same popup markup (`ul.dropdown-menu > li.uib-typeahead-match > a`, query
 * highlighted with `<strong>`). Choosing a match sets the value to that item; typing clears it (not editable).
 * Up/Down/Enter/Tab/Escape behave like the original.
 */
@Component({
  selector: 'mifos-typeahead',
  standalone: true,
  template: `
    <input
      #box
      type="text"
      [attr.id]="inputId()"
      [class]="inputClass()"
      [value]="text()"
      [attr.required]="required() ? '' : null"
      autocomplete="off"
      aria-autocomplete="list"
      [attr.aria-expanded]="isOpen()"
      (input)="onInput(box.value)"
      (keydown)="onKey($event)"
      (blur)="onBlur()"
    />
    <ul class="dropdown-menu" [class.ng-hide]="!isOpen()" style="display: block;" role="listbox" [attr.aria-hidden]="!isOpen()"
      [style.top.px]="top()" [style.left.px]="left()">
      @for (match of matches(); track $index) {
        <li class="uib-typeahead-match" role="option" [class.active]="$index === active()" (mouseenter)="active.set($index)" (mousedown)="pick(match, $event)">
          <a href="" tabindex="-1" [innerHTML]="highlight(labelOf(match))" [attr.title]="labelOf(match)" (click)="$event.preventDefault()"></a>
        </li>
      }
    </ul>
  `,
})
export class TypeaheadComponent {
  /** Returns matches (array or promise/observable-like via `then`) for the typed text. */
  readonly source = input.required<(value: string) => unknown[] | Promise<unknown[]>>();
  readonly labelKey = input<string>('name');
  readonly minLength = input<number>(1);
  readonly inputId = input<string | null>(null);
  readonly inputClass = input<string>('form-control');
  readonly required = input<boolean>(false);
  /** The selected item, or undefined while the text is not a selection. */
  readonly valueChange = output<unknown>();
  readonly selectItem = output<unknown>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly text = signal('');
  readonly matches = signal<unknown[]>([]);
  readonly active = signal(0);
  readonly isOpen = computed(() => this.matches().length > 0);
  readonly top = signal(0);
  readonly left = signal(0);
  private query = '';
  private seq = 0;

  /** Sets the shown text (e.g. clearing the box after "Add"). */
  setText(value: string): void {
    this.text.set(value);
    const box = this.el.nativeElement.querySelector('input');
    if (box) {
      box.value = value;
    }
  }

  labelOf(item: unknown): string {
    const v = (item as Record<string, unknown> | null)?.[this.labelKey()];
    return v === undefined || v === null ? '' : String(v);
  }

  highlight(label: string): string {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (!this.query) {
      return esc(label);
    }
    const re = new RegExp('(' + this.query.replace(/([.?*+^$[\]\\(){}|-])/g, '\\$1') + ')', 'gi');
    return esc(label).replace(re, '<strong>$1</strong>');
  }

  onInput(value: string): void {
    this.text.set(value);
    this.valueChange.emit(undefined);
    if (value.length < this.minLength()) {
      this.matches.set([]);
      return;
    }
    const seq = ++this.seq;
    this.query = value;
    const result = this.source()(value);
    const apply = (items: unknown[] | undefined) => {
      if (seq !== this.seq) {
        return;
      }
      const box = this.el.nativeElement.querySelector('input');
      if (box) {
        this.top.set(box.offsetTop + box.offsetHeight);
        this.left.set(box.offsetLeft);
      }
      this.active.set(0);
      this.matches.set(items ?? []);
    };
    if (result && typeof (result as Promise<unknown[]>).then === 'function') {
      (result as Promise<unknown[]>).then(apply, () => apply([]));
    } else {
      apply(result as unknown[]);
    }
  }

  onKey(event: KeyboardEvent): void {
    if (!this.isOpen()) {
      return;
    }
    const n = this.matches().length;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.active.set((this.active() + 1) % n);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.active.set((this.active() - 1 + n) % n);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      this.choose(this.matches()[this.active()]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.matches.set([]);
    }
  }

  onBlur(): void {
    setTimeout(() => this.matches.set([]), 150);
  }

  pick(item: unknown, event: Event): void {
    event.preventDefault();
    this.choose(item);
  }

  private choose(item: unknown): void {
    this.setText(this.labelOf(item));
    this.matches.set([]);
    this.valueChange.emit(item);
    this.selectItem.emit(item);
  }
}

/** Plain selects: same empty-option selection as AngularJS for a null/undefined model (see `selectNullOption`). */
@Directive({ selector: 'select[ngModel]:not([mifosChosen])', standalone: true })
export class EmptyOptionDirective implements AfterViewInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly control = inject(NgControl, { self: true });
  private sub: { unsubscribe(): void } | null = null;

  ngAfterViewInit(): void {
    const fix = (): void => void setTimeout(() => selectNullOption(this.el.nativeElement, this.control.value));
    this.sub = this.control.valueChanges?.subscribe(fix) ?? null;
    fix();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}

/**
 * AngularJS's dynamic "unknown option": when a single select's model matches none of its options (including an empty
 * option list), AngularJS inserts `<option value="?" selected>` at the top and removes it again once the model
 * matches. Works with the shared `LegacySelectValueAccessor` (S2): the inserted option is registered with the model
 * value, so the accessor selects it. Placeholder options (`''`/null) already match a null/undefined model.
 */
@Directive({ selector: 'select:not([multiple])[ngModel]', standalone: true })
export class LegacyUnknownOptionDirective implements AfterViewChecked, OnDestroy {
  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly accessor = inject(LegacySelectValueAccessor, { self: true, optional: true });
  private unknown: HTMLOptionElement | null = null;

  ngAfterViewChecked(): void {
    const acc = this.accessor;
    if (!acc) {
      return;
    }
    const select = this.el.nativeElement;
    const model = acc.value;
    const matches = Array.from(select.options).some((o) => o !== this.unknown && legacySame(acc.options.has(o) ? acc.options.get(o) : o.value, model));
    if (!matches && !this.unknown) {
      this.unknown = document.createElement('option');
      this.unknown.value = '?';
      select.insertBefore(this.unknown, select.firstChild);
    } else if (matches && this.unknown) {
      acc.unregister(this.unknown);
      this.unknown.remove();
      this.unknown = null;
    }
    if (this.unknown) {
      acc.register(this.unknown, model);
    }
    acc.sync();
  }

  ngOnDestroy(): void {
    if (this.unknown) {
      this.accessor?.unregister(this.unknown);
    }
  }
}

function legacySame(a: unknown, b: unknown): boolean {
  const empty = (x: unknown) => x === null || x === undefined || x === '';
  return a === b || (empty(a) && empty(b));
}
