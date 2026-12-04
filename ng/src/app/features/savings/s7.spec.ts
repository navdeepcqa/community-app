import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { PermissionService } from '../../core/permission.service';
import { S7_DEAD_ROUTES, S7_ROUTES, S7_SCREENS } from './s7-routes';
import { TabDirective, TabsetComponent } from './legacy-tabs';
import { DropdownDirective, DropdownToggleDirective } from '../../shared/dropdown.directive';
import { CollapseDirective, TypeaheadDirective, ngjsFilterMatch } from './legacy-widgets';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { SAVINGS_IMPORTS } from './savings-imports';
import { LegacyOption } from '../../shared/legacy-select';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { SelectSameValueGuardDirective } from './legacy-select-guard';

describe('S7 route table', () => {
  it('covers all 49 appendix A routes, each on a registered lazy screen with all route params', () => {
    expect(S7_DEAD_ROUTES).toEqual([]);
    expect(S7_ROUTES.length).toBe(49);
    expect(new Set(S7_ROUTES.map((r) => r.path)).size).toBe(49);
    const ids = new Set(S7_ROUTES.map((r) => r.id));
    for (let i = 1; i <= 49; i++) {
      expect(ids.has('S7-R' + String(i).padStart(3, '0'))).toBe(true);
    }
    for (const r of S7_ROUTES) {
      expect(S7_SCREENS[r.screen], r.screen).toBeTypeOf('function');
      expect(r.inputs).toEqual({ routeParams: '*' });
    }
  });

  it('keeps the legacy paths of the shared views (savings application, account actions, on-hold list)', () => {
    const byScreen = (key: string) => S7_ROUTES.filter((r) => r.screen === key).map((r) => r.path);
    expect(byScreen('v-savings-new-saving-account-application')).toEqual([
      '/new_client_saving_application/:clientId',
      '/new_group_saving_application/:groupId',
      '/new_group_saving_application/:groupId/:centerEntity',
      '/new_jlg_saving_application/:groupId/:clientId',
    ]);
    expect(byScreen('v-savings-saving-account-actions')).toEqual(['/savingaccount/:id/:action', '/savingaccountcharge/:id/:action/:chargeId']);
    expect(byScreen('v-savings-list-onhold-transactions')).toEqual([
      '/viewonholdtransactions/:savingsId/:fromPath/:fromPathId',
      '/viewguarantortransactions/:savingsId/:fundingId/:fromPath/:fromPathId',
    ]);
  });
});

describe('AngularJS filter:$viewValue (typeahead source filter)', () => {
  it('matches any nested property value, case-insensitively, skipping $-keys', () => {
    const c = { id: 317, displayName: 'S7 Parity', office: { name: 'Head Office' }, $$hashKey: 'zzz' };
    expect(ngjsFilterMatch(c, '317')).toBe(true);
    expect(ngjsFilterMatch(c, 'parity')).toBe(true);
    expect(ngjsFilterMatch(c, 'head')).toBe(true);
    expect(ngjsFilterMatch(c, 'zzz')).toBe(false);
    expect(ngjsFilterMatch(c, 'nope')).toBe(false);
  });
});

@Component({
  standalone: true,
  imports: [TabsetComponent, TabDirective, DropdownDirective, DropdownToggleDirective, CollapseDirective, TypeaheadDirective],
  template: `
    <div mifosTabset class="scrollable" scrollable>
      <ng-template mifosTab heading="General" (tabSelect)="selected.push('general')"><p id="g">general body</p></ng-template>
      <ng-template mifosTab heading="Hidden" [tabHidden]="true"><p>hidden header</p></ng-template>
      <ng-template mifosTab heading="Charges" [tabPermission]="'READ_X'" (tabSelect)="selected.push('charges')"><p id="c">charges</p></ng-template>
    </div>
    <span uib-dropdown class="btn-group dropdown"><a id="tg" uib-dropdown-toggle class="btn">More</a><ul class="dropdown-menu"><li><a id="it">x</a></li></ul></span>
    <div id="col" [mifosCollapse]="collapsed">payment details</div>
    <input id="ta" [mifosTypeahead]="clients" [typeaheadFields]="['id', 'displayName']" (typeaheadSelect)="picked = $event" />
  `,
})
class HostComponent {
  selected: string[] = [];
  collapsed = true;
  picked: unknown = null;
  clients = [
    { id: 1, displayName: 'Alice' },
    { id: 2, displayName: 'Bob' },
    { id: 12, displayName: 'Alina' },
  ];
}

describe('UI Bootstrap ports', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideZonelessChangeDetection(), { provide: PermissionService, useValue: { isVisible: (p: string) => p !== 'READ_X' } }],
    });
  });

  it('uib-tabset: UIB DOM, first tab active and selected on registration, all panes rendered, click switches', async () => {
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await Promise.resolve();
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const lis = el.querySelectorAll('ul.nav.nav-tabs > li.uib-tab.nav-item');
    expect(lis.length).toBe(3);
    expect(lis[0].classList.contains('active')).toBe(true);
    expect(lis[1].classList.contains('ng-hide')).toBe(true);
    expect((lis[2] as HTMLElement).style.display).toBe('none');
    expect(el.querySelectorAll('.tab-content > .tab-pane').length).toBe(3);
    expect(el.querySelector('.tab-pane.active #g')).not.toBeNull();
    expect(f.componentInstance.selected).toEqual(['general']);
    (lis[2].querySelector('a.nav-link') as HTMLElement).click();
    f.detectChanges();
    expect(f.componentInstance.selected).toEqual(['general', 'charges']);
    expect(el.querySelector('.tab-pane.active #c')).not.toBeNull();
    (lis[2].querySelector('a') as HTMLElement).click();
    expect(f.componentInstance.selected).toEqual(['general', 'charges']);
  });

  it('uib-dropdown: toggle opens/closes, any other click closes', () => {
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    document.body.appendChild(el);
    const dd = el.querySelector('[uib-dropdown]') as HTMLElement;
    const tg = el.querySelector('#tg') as HTMLElement;
    expect(tg.getAttribute('aria-haspopup')).toBe('true');
    tg.click();
    expect(dd.classList.contains('show')).toBe(true);
    (el.querySelector('#it') as HTMLElement).click();
    expect(dd.classList.contains('show')).toBe(false);
    el.remove();
  });

  it('uib-collapse: collapsed → .collapse height 0; expanded → .collapse.show with aria', async () => {
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await f.whenStable();
    const col = (f.nativeElement as HTMLElement).querySelector('#col') as HTMLElement;
    expect(col.className).toBe('collapse');
    expect(col.style.height).toBe('0px');
    f.componentInstance.collapsed = false;
    f.changeDetectorRef.markForCheck();
    f.detectChanges();
    await f.whenStable();
    expect(col.className).toBe('show collapse');
    expect(col.getAttribute('aria-expanded')).toBe('true');
  });

  it('uib-typeahead: filters, limits, highlights and selects on Enter', () => {
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const input = el.querySelector('#ta') as HTMLInputElement;
    input.value = 'ali';
    input.dispatchEvent(new Event('input'));
    const items = el.querySelectorAll('ul.dropdown-menu[role=listbox] > li.uib-typeahead-match');
    expect(items.length).toBe(2);
    expect(items[0].classList.contains('active')).toBe(true);
    expect(items[0].innerHTML).toContain('<strong>Ali</strong>');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(f.componentInstance.picked).toEqual({ id: 12, displayName: 'Alina' });
    expect(input.value).toBe('12 Alina');
    expect(el.querySelector('ul.dropdown-menu[role=listbox]')).toBeNull();
  });
});

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, LEGACY_SELECT, NgOptionsUnknownDirective, SelectSameValueGuardDirective],
  template: `<select id="sel" mifosNgOptions [ngModel]="v ?? null" (ngModelChange)="v = $event" [ngModelOptions]="{ standalone: true }">
    <option [ngValue]="null">Select one</option><option *ngFor="let o of opts" [ngValue]="o.id">{{ o.name }}</option></select>
    <select id="noempty" mifosNgOptions [ngModel]="w" (ngModelChange)="w = $event" [ngModelOptions]="{ standalone: true }">
    <option *ngFor="let o of opts" [ngValue]="o.id">{{ o.name }}</option></select>`,
})
class SelHostComponent {
  v: unknown = undefined;
  w: unknown = undefined;
  opts = [
    { id: 1, name: 'Head Office' },
    { id: 'x', name: 'Text' },
  ];
}

describe('S7 screens use AngularJS-format select option values', () => {
  it('SAVINGS_IMPORTS carries the shared AngularJS-compatible select, the ngOptions unknown option and the guard', () => {
    expect(SAVINGS_IMPORTS).toContain(LegacyOption);
    expect(SAVINGS_IMPORTS).toContain(NgOptionsUnknownDirective);
    expect(SAVINGS_IMPORTS).toContain(SelectSameValueGuardDirective);
  });

  it('a ported select renders number:/string: values, the empty option as "", and keeps typed model values', async () => {
    TestBed.configureTestingModule({ imports: [SelHostComponent], providers: [provideZonelessChangeDetection()] });
    const f = TestBed.createComponent(SelHostComponent);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const sel = (f.nativeElement as HTMLElement).querySelector('#sel') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.value)).toEqual(['', 'number:1', 'string:x']);
    sel.value = 'number:1';
    sel.dispatchEvent(new Event('change'));
    expect(f.componentInstance.v).toBe(1);
  });

  it('adds AngularJS\'s "?" unknown option when the model matches nothing (and removes it once it does)', async () => {
    TestBed.configureTestingModule({ imports: [SelHostComponent], providers: [provideZonelessChangeDetection()] });
    const f = TestBed.createComponent(SelHostComponent);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    await new Promise((r) => setTimeout(r)); // the shared ngOptions directive applies the unknown option in a microtask
    const el = f.nativeElement as HTMLElement;
    const sel = el.querySelector('#sel') as HTMLSelectElement;
    const noempty = el.querySelector('#noempty') as HTMLSelectElement;
    // empty model + empty option → empty option selected, no unknown option
    expect([...sel.options].map((o) => o.value)).toEqual(['', 'number:1', 'string:x']);
    // empty model without an empty option → unknown option first and selected
    expect([...noempty.options].map((o) => o.value)).toEqual(['?', 'number:1', 'string:x']);
    expect(noempty.selectedIndex).toBe(0);
    // unmatched non-empty model → unknown option, even with an empty option
    const g = TestBed.createComponent(SelHostComponent);
    g.componentInstance.v = 99;
    g.detectChanges();
    await g.whenStable();
    await new Promise((r) => setTimeout(r));
    g.detectChanges();
    const sel99 = (g.nativeElement as HTMLElement).querySelector('#sel') as HTMLSelectElement;
    expect([...sel99.options].map((o) => o.value)).toEqual(['?', '', 'number:1', 'string:x']);
    expect(sel99.selectedIndex).toBe(0);
    // a change event for the already-selected option updates nothing (no ng-change), like ngModel
    let writes = 0;
    const orig = f.componentInstance;
    Object.defineProperty(orig, 'v', { configurable: true, get: () => undefined, set: () => { writes++; } });
    sel.dispatchEvent(new Event('change'));
    expect(writes).toBe(0);
    // the user picks a real option → unknown option removed, typed model
    noempty.value = 'string:x';
    noempty.dispatchEvent(new Event('change'));
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    expect(f.componentInstance.w).toBe('x');
    expect([...noempty.options].map((o) => o.value)).toEqual(['number:1', 'string:x']);
  });
});
