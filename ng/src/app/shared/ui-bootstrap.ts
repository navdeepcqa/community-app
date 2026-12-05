import {
  ApplicationRef,
  Component,
  ComponentRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  HostListener,
  Injectable,
  Injector,
  OnDestroy,
  Type,
  ViewContainerRef,
  contentChildren,
  createComponent,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

/*
 * Angular counterparts of the ui-bootstrap 1.3.2 widgets the legacy screens use, rendering the same Bootstrap 3 markup
 * (uib/template/*): tabs, collapse, modal and typeahead. The legacy CSS (Bootstrap 3 + ui-bootstrap-csp.css) styles
 * them exactly as before.
 */

// ---------------------------------------------------------------- tabs (uib-tabset / uib-tab)

@Directive({ selector: 'ng-template[mifosTab]', standalone: true })
export class TabDirective {
  readonly heading = input.required<string>({ alias: 'mifosTab' });
  /** Hidden tab header (legacy `has-permission` on `<uib-tab>` hides the `<li>`; its pane stays in the DOM). */
  readonly hiddenTab = input(false);
  readonly selected = output<void>();
  readonly template = inject(TemplateRef);
}

@Component({
  selector: 'mifos-tabset',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    <div>
      <ul class="nav nav-tabs">
        @for (tab of tabs(); track $index) {
          <li class="uib-tab nav-item" [class.active]="active() === $index" [style.display]="tab.hiddenTab() ? 'none' : null">
            <a href="" class="nav-link" [class.active]="active() === $index" (click)="select($index, $event)">{{ tab.heading() }}</a>
          </li>
        }
      </ul>
      <div class="tab-content">
        @for (tab of tabs(); track $index) {
          <div class="tab-pane" [class.active]="active() === $index">
            <ng-container [ngTemplateOutlet]="tab.template" />
          </div>
        }
      </div>
    </div>
  `,
})
export class TabsetComponent {
  readonly tabs = contentChildren(TabDirective);
  readonly active = model(0);

  select(index: number, event: Event): void {
    event.preventDefault();
    this.active.set(index);
    this.tabs()[index]?.selected.emit();
  }
}

// ---------------------------------------------------------------- collapse (uib-collapse)

/** `[mifosCollapse]="collapsed"`: `collapse` / `collapse show` classes (Bootstrap 5; `uib-collapse` used BS3 `in`). */
@Directive({
  selector: '[mifosCollapse]',
  standalone: true,
  host: { class: 'collapse', '[class.show]': '!mifosCollapse()', '[attr.aria-expanded]': '!mifosCollapse()', '[attr.aria-hidden]': 'mifosCollapse()' },
})
export class CollapseDirective {
  readonly mifosCollapse = input(false);
}

// ---------------------------------------------------------------- modal ($uibModal)

export interface ModalRef<R = unknown> {
  close(result?: R): void;
  dismiss(reason?: unknown): void;
  readonly result: Promise<R>;
}

/** Injected into modal content components. */
@Injectable()
export class ActiveModal<R = unknown> implements ModalRef<R> {
  closeFn: (result?: R) => void = () => undefined;
  dismissFn: (reason?: unknown) => void = () => undefined;
  result!: Promise<R>;
  close(result?: R): void {
    this.closeFn(result);
  }
  dismiss(reason?: unknown): void {
    this.dismissFn(reason);
  }
}

/**
 * Opens a component in the Bootstrap 5 modal markup: `.modal-backdrop.fade.show` + `.modal.fade.show > .modal-dialog >
 * .modal-content`, `modal-open` on body, Esc and backdrop click dismiss, focus moves into the dialog and back.
 */
@Injectable({ providedIn: 'root' })
export class ModalService {
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);

  open<C, R = unknown>(content: Type<C>, init?: (instance: C) => void, environmentInjector?: EnvironmentInjector): ModalRef<R> {
    const opener = document.activeElement as HTMLElement | null;
    const active = new ActiveModal<R>();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop fade show';
    backdrop.style.zIndex = '1040';
    const windowEl = document.createElement('div');
    windowEl.className = 'modal fade show';
    windowEl.setAttribute('role', 'dialog');
    windowEl.setAttribute('aria-modal', 'true');
    windowEl.setAttribute('tabindex', '-1');
    windowEl.style.zIndex = '1050';
    windowEl.style.display = 'block';
    const dialog = document.createElement('div');
    dialog.className = 'modal-dialog';
    const contentEl = document.createElement('div');
    contentEl.className = 'modal-content';
    dialog.appendChild(contentEl);
    windowEl.appendChild(dialog);

    const env = environmentInjector ?? this.injector;
    const ref: ComponentRef<C> = createComponent(content, {
      environmentInjector: env,
      elementInjector: Injector.create({ providers: [{ provide: ActiveModal, useValue: active }], parent: env }),
    });
    init?.(ref.instance);
    contentEl.appendChild(ref.location.nativeElement);
    this.appRef.attachView(ref.hostView);
    document.body.appendChild(backdrop);
    document.body.appendChild(windowEl);
    document.body.classList.add('modal-open');

    let settle!: { resolve: (r: R) => void; reject: (e: unknown) => void };
    active.result = new Promise<R>((resolve, reject) => (settle = { resolve, reject }));
    active.result.catch(() => undefined);
    const keydown = (e: KeyboardEvent) => e.key === 'Escape' && active.dismiss('escape key press');
    const teardown = () => {
      document.removeEventListener('keydown', keydown);
      this.appRef.detachView(ref.hostView);
      ref.destroy();
      backdrop.remove();
      windowEl.remove();
      if (!document.querySelector('.modal.show')) {
        document.body.classList.remove('modal-open');
      }
      opener?.focus?.();
    };
    active.closeFn = (result?: R) => {
      teardown();
      settle.resolve(result as R);
    };
    active.dismissFn = (reason?: unknown) => {
      teardown();
      settle.reject(reason);
    };
    windowEl.addEventListener('click', (e) => e.target === windowEl && active.dismiss('backdrop click'));
    document.addEventListener('keydown', keydown);
    ref.changeDetectorRef.detectChanges();
    windowEl.focus();
    return active;
  }
}

// ---------------------------------------------------------------- typeahead (uib-typeahead)

/** `uibTypeaheadHighlight`: wraps case-insensitive matches of the query in <strong>, escaping the rest. */
export function highlight(label: string, query: string): string {
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (!query) {
    return escape(label);
  }
  const re = new RegExp(query.replace(/([.?*+^$[\]\\(){}|-])/g, '\\$1'), 'gi');
  let out = '';
  let last = 0;
  label.replace(re, (m, offset: number) => {
    out += escape(label.slice(last, offset)) + '<strong>' + escape(m) + '</strong>';
    last = offset + m.length;
    return m;
  });
  return out + escape(label.slice(last));
}

/** AngularJS `filter:$viewValue | limitTo:8` on a list of strings or objects (by `labelKey`). */
export function typeaheadMatches<T>(items: T[], query: string, label: (item: T) => string, limit = 8): T[] {
  const q = (query || '').toLowerCase();
  return items.filter((item) => label(item).toLowerCase().indexOf(q) > -1).slice(0, limit);
}

@Component({
  selector: 'mifos-typeahead-popup',
  standalone: true,
  template: `
    @if (matches().length > 0) {
      <ul class="dropdown-menu" uib-typeahead-popup role="listbox" style="display: block" [style.top.px]="top()" [style.left.px]="left()">
        @for (m of matches(); track $index) {
          <li role="option" [class.active]="activeIndex() === $index" (mouseenter)="activeIndex.set($index)" (mousedown)="$event.preventDefault()" (click)="pick.emit($index)">
            <div><a href="" tabindex="-1" class="dropdown-item" [class.active]="activeIndex() === $index" [attr.title]="m" [innerHTML]="highlightLabel(m)" (click)="$event.preventDefault()"></a></div>
          </li>
        }
      </ul>
    }
  `,
})
export class TypeaheadPopupComponent {
  readonly matches = signal<string[]>([]);
  readonly query = signal('');
  readonly activeIndex = signal(0);
  readonly top = signal(0);
  readonly left = signal(0);
  readonly pick = output<number>();
  highlightLabel(label: string): string {
    return highlight(label, this.query());
  }
}

/**
 * `input[mifosTypeahead]`: suggestions from `items` filtered by the typed text (max 8), arrow keys, Enter/Tab and click
 * select, Esc closes; emits `selectItem` (typeahead-on-select). The popup is the ui-bootstrap markup next to the input.
 */
@Directive({ selector: 'input[mifosTypeahead]', standalone: true })
export class TypeaheadDirective<T = string> implements OnDestroy {
  readonly items = input<T[]>([], { alias: 'mifosTypeahead' });
  readonly itemLabel = input<(item: T) => string>((item: T) => String(item));
  readonly selectItem = output<T>();

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly vcr = inject(ViewContainerRef);
  private popup: ComponentRef<TypeaheadPopupComponent> | null = null;
  private current: T[] = [];

  @HostListener('input')
  onInput(): void {
    const query = this.el.nativeElement.value;
    if (!query) {
      this.close();
      return;
    }
    this.current = typeaheadMatches(this.items(), query, this.itemLabel());
    if (!this.current.length) {
      this.close();
      return;
    }
    if (!this.popup) {
      this.popup = this.vcr.createComponent(TypeaheadPopupComponent);
      this.popup.instance.pick.subscribe((i: number) => this.choose(i));
    }
    const input = this.el.nativeElement;
    this.popup.instance.top.set(input.offsetTop + input.offsetHeight);
    this.popup.instance.left.set(input.offsetLeft);
    this.popup.instance.query.set(query);
    this.popup.instance.activeIndex.set(0);
    this.popup.instance.matches.set(this.current.map((i) => this.itemLabel()(i)));
    this.popup.changeDetectorRef.detectChanges();
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.popup || !this.current.length) {
      return;
    }
    const inst = this.popup.instance;
    if (event.key === 'ArrowDown') {
      inst.activeIndex.set((inst.activeIndex() + 1) % this.current.length);
    } else if (event.key === 'ArrowUp') {
      inst.activeIndex.set((inst.activeIndex() - 1 + this.current.length) % this.current.length);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      this.choose(inst.activeIndex());
      return;
    } else if (event.key === 'Escape') {
      this.close();
      return;
    } else {
      return;
    }
    event.preventDefault();
    this.popup.changeDetectorRef.detectChanges();
  }

  @HostListener('blur')
  onBlur(): void {
    setTimeout(() => this.close(), 150);
  }

  ngOnDestroy(): void {
    this.close();
  }

  private choose(index: number): void {
    const item = this.current[index];
    if (item === undefined) {
      return;
    }
    this.el.nativeElement.value = this.itemLabel()(item);
    this.el.nativeElement.dispatchEvent(new Event('change'));
    this.close();
    this.selectItem.emit(item);
  }

  private close(): void {
    this.popup?.destroy();
    this.popup = null;
    this.current = [];
  }
}
