import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, ElementRef, OnInit, TemplateRef, contentChildren, effect, inject, input, output, signal, untracked } from '@angular/core';
import { LocalStorageService } from '../../core/local-storage.service';
import { PermissionService } from '../../core/permission.service';


/**
 * One `<uib-tab heading=… ng-hide=… has-permission=… select=…>` of a ported loan screen:
 * `<ng-template mifosUibTab [heading]="…" [hideTab]="…" [permission]="…" (select)="…">pane</ng-template>`.
 */
@Directive({ selector: 'ng-template[mifosUibTab]', standalone: true })
export class UibTabDirective {
  readonly heading = input<string>('');
  /** `ng-hide` on `<uib-tab>`: the tab header `<li>` gets the `ng-hide` class (its pane stays in the DOM). */
  readonly hideTab = input<boolean>(false);
  /** `has-permission` on `<uib-tab>`: without it the header `<li>` is hidden with `display: none` (what the legacy jQuery `.hide()` did). */
  readonly permission = input<string | null>(null);
  /** uib-tab `select` callback (also fired for the tab that is active at start-up). */
  readonly select = output<void>();
  readonly template = inject(TemplateRef);
}

/**
 * `<uib-tabset tabset-name="…" scrollable>` (ui-bootstrap 1.3.2) with the legacy tabs-persistence and scrollable
 * directives: same DOM (`ul.nav.nav-tabs > li.uib-tab.nav-item > a.nav-link`, `div.tab-content > div.tab-pane`), the
 * active tab index remembered per tabset under the `tabPersistence` storage key, and the tab strip scrolled sideways by
 * the mouse wheel.
 */
@Component({
  selector: 'mifos-uib-tabset',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    <div [class]="tabsetClass()" [attr.tabset-name]="tabsetName()">
      <ul class="nav nav-tabs" (wheel)="onWheel($event)">
        @for (tab of tabs(); track $index) {
          <li
            class="uib-tab nav-item"
            [class.active]="active() === $index"
            [class.ng-hide]="tab.hideTab()"
            [style.display]="tab.permission() && !permissions.has(tab.permission()!) ? 'none' : null"
          >
            <a href="" class="nav-link" (click)="selectTab($index, $event)" [class.active]="active() === $index">{{ tab.heading() }}</a>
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
export class UibTabsetComponent implements OnInit {
  readonly tabsetName = input<string | null>(null);
  readonly tabsetClass = input<string>('');
  readonly tabs = contentChildren(UibTabDirective, { descendants: true });
  readonly active = signal(0);
  readonly permissions = inject(PermissionService);
  private readonly storage = inject(LocalStorageService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Index whose `select` has been fired for the current activation. */
  private selectedFired = -1;

  constructor() {
    // Fire `select` for the active tab once it exists (tabs that come from data, like data-table tabs, appear later).
    effect(() => {
      const tabs = this.tabs();
      const index = this.active();
      untracked(() => {
        if (tabs[index] && this.selectedFired !== index) {
          this.selectedFired = index;
          tabs[index].select.emit();
        }
      });
    });
  }

  ngOnInit(): void {
    const name = this.tabsetName();
    if (name) {
      const saved = this.storage.get<Record<string, number>>('tabPersistence');
      if (saved && typeof saved === 'object' && typeof saved[name] === 'number') {
        this.active.set(saved[name]);
      }
    }
  }

  selectTab(index: number, event: Event): void {
    event.preventDefault();
    if (this.active() === index) {
      return;
    }
    this.active.set(index);
    const name = this.tabsetName();
    if (name) {
      const stored = this.storage.get<Record<string, number>>('tabPersistence');
      const saved: Record<string, number> = stored && typeof stored === 'object' ? stored : {};
      saved[name] = index;
      this.storage.set('tabPersistence', saved);
    }
  }

  /** ScrollableDirective: the mouse wheel scrolls the tab strip sideways. */
  onWheel(event: WheelEvent): void {
    const ul = event.currentTarget as HTMLElement;
    const delta = Math.max(-1, Math.min(1, -event.deltaY || -event.detail));
    ul.scrollLeft -= 15 * delta;
    event.preventDefault();
    void this.host;
  }
}
