import {
  AfterContentInit,
  ChangeDetectorRef,
  Component,
  ContentChildren,
  Directive,
  ElementRef,
  HostListener,
  OnDestroy,
  QueryList,
  TemplateRef,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Subscription } from 'rxjs';
import { PermissionService } from '../../core/permission.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * One `<uib-tab>` of a ported legacy view. UI Bootstrap 1.3.2 replaces the tab element with its `<li>` (so the tab's
 * `ng-show`/`has-permission`/`class` apply to the header) and renders the tab body in the tabset's content pane; the
 * converter turns `<uib-tab heading="…" ng-show="x" has-permission="P" select="f()">body</uib-tab>` into
 * `<ng-template mifosTab heading="…" [tabHidden]="!(x)" [tabPermission]="'P'" (tabSelect)="f()">body</ng-template>`.
 */
@Directive({ selector: 'ng-template[mifosTab]', standalone: true })
export class TabDirective {
  readonly heading = input<string>('');
  readonly tabHidden = input<any>(false);
  readonly tabPermission = input<string | null>(null);
  readonly tabClass = input<string>('');
  readonly tabSelect = output<void>();
  readonly template = inject(TemplateRef);
}

/**
 * Port of UI Bootstrap 1.3.2 `uib-tabset` (`uib/template/tabs/tabset.html` + `tab.html`), same DOM:
 * `<ul class="nav nav-tabs"><li class="uib-tab nav-item [active]"><a href class="nav-link">heading</a></li>…</ul>`
 * then `<div class="tab-content">` with one `.tab-pane` per tab (all rendered; the active one has `.active`).
 * The first tab is active (`active` defaults to 0) and its `select` callback runs when it registers, as in UIB.
 * The legacy `scrollable` attribute directive (ScrollableDirective.js: wheel scrolling of an overflowing tab strip and
 * the `scrollable` class) is reproduced for the wheel and the class check.
 */
@Component({
  selector: 'div[mifosTabset]',
  standalone: true,
  imports: [NgClass, NgTemplateOutlet],
  template: `<ul class="nav nav-tabs">@for (t of tabs; track t; let i = $index) {<li
        class="uib-tab nav-item"
        [ngClass]="t.tabClass()"
        [class.active]="active() === i"
        [class.ng-hide]="!!t.tabHidden()"
        [style.display]="hiddenByPermission(t) ? 'none' : null"
      ><a href="" class="nav-link" (click)="select(i, $event)" [class.active]="active() === i">{{ t.heading() }}</a></li>}</ul>
    <div class="tab-content">@for (t of tabs; track t; let i = $index) {<div class="tab-pane" [class.active]="active() === i"><ng-container *ngTemplateOutlet="t.template" /></div>}</div>`,
})
export class TabsetComponent implements AfterContentInit, OnDestroy {
  @ContentChildren(TabDirective, { descendants: true }) private tabQuery?: QueryList<TabDirective>;
  readonly active = model<number>(0);
  tabs: TabDirective[] = [];
  private readonly selected = new WeakSet<TabDirective>();
  private sub?: Subscription;
  private readonly permissions = inject(PermissionService);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);

  ngAfterContentInit(): void {
    this.sync();
    this.sub = this.tabQuery?.changes.subscribe(() => this.sync());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  hiddenByPermission(t: TabDirective): boolean {
    const p = t.tabPermission();
    return !!p && !this.permissions.isVisible(p);
  }

  select(i: number, event?: Event): void {
    event?.preventDefault();
    if (this.active() === i) {
      return; // UIB: selecting the active tab does nothing
    }
    this.active.set(i);
    this.fire(i);
  }

  /** `scrollable`: wheel over an overflowing tab strip scrolls it sideways (ScrollableDirective.scrollOnWheel). */
  @HostListener('wheel', ['$event'])
  onWheel(e: WheelEvent): void {
    if (!this.el.nativeElement.hasAttribute('scrollable')) {
      return;
    }
    const ul = this.el.nativeElement.querySelector<HTMLElement>('.nav-tabs');
    if (!ul || !(e.target instanceof Node) || !ul.contains(e.target)) {
      return;
    }
    const delta = Math.max(-1, Math.min(1, -e.deltaY));
    ul.scrollLeft -= 15 * delta;
    e.preventDefault();
  }

  private sync(): void {
    this.tabs = this.tabQuery?.toArray() ?? [];
    const a = this.active();
    // like UIB addTab: the tab at the active index is selected (its `select` runs) when it registers
    if (this.tabs[a] && !this.selected.has(this.tabs[a])) {
      Promise.resolve().then(() => this.fire(a));
    }
    this.cdr.markForCheck();
    setTimeout(() => this.checkScroll());
  }

  private fire(i: number): void {
    const t = this.tabs[i];
    if (!t) {
      return;
    }
    this.selected.add(t);
    t.tabSelect.emit();
  }

  private checkScroll(): void {
    const host = this.el.nativeElement;
    if (!host.hasAttribute('scrollable')) {
      return;
    }
    const ul = host.querySelector<HTMLElement>('.nav-tabs');
    const li = ul?.querySelector<HTMLElement>('li');
    if (!ul || !li) {
      return;
    }
    const diff = host.classList.contains('scrollable') ? ul.scrollWidth - ul.clientWidth : ul.clientHeight - li.clientHeight;
    if (diff > 2) {
      host.classList.add('scrollable');
    }
  }
}

/** Everything the ported S7 templates use: the S4 set plus the tabset. */
export const TAB_IMPORTS = [TabsetComponent, TabDirective];
