import { Directive, ElementRef, HostListener, OnDestroy, Pipe, PipeTransform, effect, inject, input, output } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Port of UI Bootstrap 1.3.2 `uib-collapse="expr"` (no animation): collapsed → `class="collapse"`, `height: 0px`,
 * `aria-expanded="false"`, `aria-hidden="true"`; expanded → `class="collapse show"` (Bootstrap 5; BS3 used `in`), `aria-expanded="true"`,
 * `aria-hidden="false"`. The first evaluation of an initially collapsed element only applies the class and height,
 * like UIB's `collapseDone()` on a fresh element.
 */
@Directive({ selector: '[mifosCollapse]', standalone: true })
export class CollapseDirective {
  readonly mifosCollapse = input<any>(false);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private first = true;

  constructor() {
    effect(() => {
      const collapsed = !!this.mifosCollapse();
      const e = this.el.nativeElement;
      if (collapsed) {
        e.classList.add('collapse');
        e.classList.remove('show');
        e.style.height = '0px';
        if (!this.first) {
          e.setAttribute('aria-expanded', 'false');
          e.setAttribute('aria-hidden', 'true');
        }
      } else {
        // UIB expandDone(): removeClass('collapsing') then addClass('collapse') on an element that already has `in`
        e.classList.remove('collapse');
        e.classList.add('show', 'collapse');
        e.style.height = '';
        e.setAttribute('aria-expanded', 'true');
        e.setAttribute('aria-hidden', 'false');
      }
      this.first = false;
    });
  }
}

/** AngularJS `filter:$viewValue` with a string: case-insensitive substring match on any (nested) property value. */
export function ngjsFilterMatch(item: any, text: string): boolean {
  const needle = text.toLowerCase();
  const seen = new Set<any>();
  const visit = (v: any): boolean => {
    if (v === null || v === undefined) {
      return false;
    }
    if (typeof v === 'object') {
      if (seen.has(v)) {
        return false;
      }
      seen.add(v);
      return Object.keys(v).some((k) => k.charAt(0) !== '$' && visit(v[k]));
    }
    if (typeof v === 'function') {
      return false;
    }
    return String(v).toLowerCase().includes(needle);
  };
  return visit(item);
}

/**
 * Port of UI Bootstrap 1.3.2 `uib-typeahead="(label) as (label) for x in list | filter:$viewValue | limitTo:n"` with
 * `typeahead-on-select="f($item)"`: while typing, the first `n` items of the list matching the text are shown in the
 * UIB popup markup (`ul.dropdown-menu > li.uib-typeahead-match > a`, the matched text in `<strong>`, first item active);
 * arrows move, Enter/Tab or a click selects (the input shows the label and the model gets it), Escape closes.
 */
@Directive({ selector: 'input[mifosTypeahead]', standalone: true })
export class TypeaheadDirective implements OnDestroy {
  readonly mifosTypeahead = input<any[] | null | undefined>([]);
  /** Fields joined by a space make the label: `(x.id + ' ' + x.displayName)` → `['id', 'displayName']`. */
  readonly typeaheadFields = input<string[]>([]);
  readonly typeaheadLimit = input<number>(8);
  readonly typeaheadSelect = output<any>();

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private popup: HTMLUListElement | null = null;
  private matches: any[] = [];
  private activeIdx = 0;

  label(item: any): string {
    return this.typeaheadFields()
      .map((f) => item?.[f])
      .join(' ');
  }

  @HostListener('input')
  onInput(): void {
    const text = this.el.nativeElement.value;
    if (!text) {
      this.close();
      return;
    }
    const list = this.mifosTypeahead() ?? [];
    this.matches = list.filter((x) => ngjsFilterMatch(x, text)).slice(0, this.typeaheadLimit());
    this.activeIdx = 0;
    this.render(text);
  }

  @HostListener('keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (!this.popup || !this.matches.length) {
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = this.matches.length;
      this.activeIdx = (this.activeIdx + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
      this.render(this.el.nativeElement.value);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      this.pick(this.matches[this.activeIdx]);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      this.close();
    }
  }

  @HostListener('blur')
  onBlur(): void {
    // a click on a match fires mousedown before blur; close afterwards
    setTimeout(() => this.close(), 200);
  }

  ngOnDestroy(): void {
    this.close();
  }

  private pick(item: any): void {
    const input = this.el.nativeElement;
    input.value = this.label(item);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    this.close();
    this.typeaheadSelect.emit(item);
  }

  private render(text: string): void {
    if (!this.matches.length) {
      this.close();
      return;
    }
    const input = this.el.nativeElement;
    if (!this.popup) {
      this.popup = document.createElement('ul');
      this.popup.className = 'dropdown-menu';
      this.popup.setAttribute('role', 'listbox');
      input.insertAdjacentElement('afterend', this.popup);
    }
    this.popup.style.display = 'block';
    this.popup.style.top = `${input.offsetTop + input.offsetHeight}px`;
    this.popup.style.left = `${input.offsetLeft}px`;
    this.popup.textContent = '';
    const re = new RegExp(text.replace(/([.?*+^$[\]\\(){}|-])/g, '\\$1'), 'gi');
    this.matches.forEach((m, i) => {
      const li = document.createElement('li');
      li.className = 'uib-typeahead-match' + (i === this.activeIdx ? ' active' : '');
      li.setAttribute('role', 'option');
      const a = document.createElement('a');
      a.href = '';
      a.tabIndex = -1;
      a.className = 'dropdown-item' + (i === this.activeIdx ? ' active' : '');
      const lbl = this.label(m);
      a.innerHTML = lbl.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(re, (s) => `<strong>${s}</strong>`);
      li.appendChild(a);
      li.addEventListener('mouseenter', () => {
        this.activeIdx = i;
        this.popup?.querySelectorAll('li').forEach((x, k) => {
          x.classList.toggle('active', k === i);
          x.querySelector('a')?.classList.toggle('active', k === i);
        });
      });
      li.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        this.pick(m);
      });
      this.popup!.appendChild(li);
    });
  }

  private close(): void {
    this.popup?.remove();
    this.popup = null;
    this.matches = [];
  }
}

/**
 * `ng-src="{{ x }}"` on an `<iframe>` where `x` is an AngularJS `$sce.trustAsResourceUrl(url)` value (report preview
 * frames): unwraps the AngularJS trusted value into an Angular `SafeResourceUrl`; undefined/null removes the attribute
 * (`[attr.src]`), as ng-src leaves `src` unset until the value exists. Plain strings stay untrusted (Angular rejects them,
 * as `$sce` would).
 */
@Pipe({ name: 'ngjsResourceUrl', standalone: true })
export class NgjsResourceUrlPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(value: any): SafeResourceUrl | string | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    if (typeof value === 'object' && typeof value.$$unwrapTrustedValue === 'function') {
      return this.sanitizer.bypassSecurityTrustResourceUrl(String(value.$$unwrapTrustedValue()));
    }
    return String(value);
  }
}
