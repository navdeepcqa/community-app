import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { LEGACY_SELECT, legacyOptionValue } from './legacy-select';
import { NgOptionsUnknownDirective } from './ng-options-unknown.directive';
import { SelectUnknownDirective, legacyHashKey } from './select-unknown.directive';

describe('legacyOptionValue (AngularJS option value format)', () => {
  it('formats primitives like AngularJS hashKey', () => {
    expect(legacyOptionValue(1)).toBe('number:1');
    expect(legacyOptionValue('abc')).toBe('string:abc');
    expect(legacyOptionValue(true)).toBe('boolean:true');
    expect(legacyOptionValue(null)).toBe('');
    expect(legacyOptionValue(undefined)).toBe('');
  });

  it('gives each object a stable object:N key', () => {
    const o = { id: 1 };
    expect(legacyOptionValue(o)).toMatch(/^object:\d+$/);
    expect(legacyOptionValue(o)).toBe(legacyOptionValue(o));
    expect(legacyOptionValue({ id: 1 })).not.toBe(legacyOptionValue(o));
  });
});

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, ...LEGACY_SELECT],
  template: `
    <select id="office" name="office" [(ngModel)]="officeId">
      <option [ngValue]="null">--select--</option>
      @for (o of offices; track o.id) {
        <option [ngValue]="o.id">{{ o.name }}</option>
      }
    </select>
    <select id="plain" name="plain" [(ngModel)]="plain">
      <option value="a">A</option>
      <option value="b">B</option>
    </select>
  `,
})
class HostComponent {
  offices = [
    { id: 1, name: 'Head Office' },
    { id: 100, name: 'Branch' },
  ];
  officeId: number | null = 100;
  plain = 'b';
}

describe('LegacySelectValueAccessor', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('renders AngularJS option values and selects the model option', async () => {
    const f = await setup();
    const sel: HTMLSelectElement = f.nativeElement.querySelector('#office');
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['', 'number:1', 'number:100']);
    expect(sel.value).toBe('number:100');
  });

  it('pushes the typed model value on change (select by AngularJS value)', async () => {
    const f = await setup();
    const sel: HTMLSelectElement = f.nativeElement.querySelector('#office');
    sel.value = 'number:1';
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(f.componentInstance.officeId).toBe(1);
    sel.value = '';
    sel.dispatchEvent(new Event('change'));
    expect(f.componentInstance.officeId).toBeNull();
  });

  it('follows model changes', async () => {
    const f = await setup();
    f.componentInstance.officeId = 1;
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect((f.nativeElement.querySelector('#office') as HTMLSelectElement).value).toBe('number:1');
  });

  it('keeps static option values as-is', async () => {
    const f = await setup();
    const sel: HTMLSelectElement = f.nativeElement.querySelector('#plain');
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['a', 'b']);
    expect(sel.value).toBe('b');
    sel.value = 'a';
    sel.dispatchEvent(new Event('change'));
    expect(f.componentInstance.plain).toBe('a');
  });
});

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, ...LEGACY_SELECT, NgOptionsUnknownDirective, SelectUnknownDirective],
  template: `
    <select id="filters" name="filters" mifosNgOptions [(ngModel)]="filter">
      <option [ngValue]="null">Select filter</option>
      @for (f of filters; track f.label) {
        <option [ngValue]="f.value">{{ f.label }}</option>
      }
    </select>
    <select id="usage" name="usage" mifosSelectUnknown [(ngModel)]="usage">
      @for (u of usages; track u) {
        <option value="{{ u }}">U{{ u }}</option>
      }
    </select>
  `,
})
class AngularJsEdgeHostComponent {
  filters = [
    { label: 'All', value: '' },
    { label: 'Manual', value: true },
  ];
  filter: unknown = undefined;
  usages = [1, 2];
  usage: unknown = 1;
}

describe('AngularJS select edge cases (S8)', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [AngularJsEdgeHostComponent] }).compileComponents();
    const f = TestBed.createComponent(AngularJsEdgeHostComponent);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    return f;
  }

  it("ngOptions item with value '' renders as string: and is not the empty option", async () => {
    const f = await setup();
    const sel: HTMLSelectElement = f.nativeElement.querySelector('#filters');
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['', 'string:', 'boolean:true']);
    expect(sel.selectedIndex).toBe(0);
    f.componentInstance.filter = '';
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    expect(sel.value).toBe('string:');
  });

  it('plain select: a number model does not match string option values -> "? number:1 ?" unknown option', async () => {
    const f = await setup();
    const sel: HTMLSelectElement = f.nativeElement.querySelector('#usage');
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['? number:1 ?', '1', '2']);
    expect(sel.selectedIndex).toBe(0);
    f.componentInstance.usage = '2';
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['1', '2']);
    expect(sel.value).toBe('2');
  });

  it('legacyHashKey matches AngularJS hashKey for empty models', () => {
    expect(legacyHashKey(undefined)).toBe('undefined:undefined');
    expect(legacyHashKey(null)).toBe('object:null');
    expect(legacyHashKey(1)).toBe('number:1');
  });
});

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, ...LEGACY_SELECT],
  template: `
    <select id="avail" name="avail" multiple [(ngModel)]="available">
      @for (r of roles; track r.id) {
        <option value="{{ r.id }}">{{ r.name }}</option>
      }
    </select>
    <select id="typed" name="typed" multiple [(ngModel)]="typed">
      @for (r of roles; track r.id) {
        <option [ngValue]="r.id">{{ r.name }}</option>
      }
    </select>
  `,
})
class MultiHost {
  roles = [
    { id: 1, name: 'Super user' },
    { id: 3, name: 'Branch Loan Officer' },
    { id: 4, name: 'Branch Cashier' },
    { id: 5, name: 'Branch Supervisor' },
    { id: 6, name: 'Branch Supervisor 6192' },
    { id: 7, name: 'Field Auditor 5821' },
  ];
  available: unknown[] = [];
  typed: unknown[] = [3];
}

describe('LegacySelectMultipleValueAccessor (select multiple with AngularJS option values)', () => {
  it('keeps AngularJS values and maps the selection to the right model (createuser roles)', async () => {
    const f = TestBed.createComponent(MultiHost);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const sel = f.nativeElement.querySelector('#avail') as HTMLSelectElement;
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['1', '3', '4', '5', '6', '7']);
    // what a user / Playwright selectOption('5') does: pick the option by value, fire change
    Array.from(sel.options).forEach((o) => (o.selected = o.value === '5'));
    sel.dispatchEvent(new Event('change'));
    expect(f.componentInstance.available).toEqual(['5']);
  });

  it('renders number:N for [ngValue] options and writes the model selection', async () => {
    const f = TestBed.createComponent(MultiHost);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const sel = f.nativeElement.querySelector('#typed') as HTMLSelectElement;
    expect(sel.options[1].value).toBe('number:3');
    expect(Array.from(sel.selectedOptions).map((o) => o.value)).toEqual(['number:3']);
    Array.from(sel.options).forEach((o) => (o.selected = o.value === 'number:5' || o.value === 'number:7'));
    sel.dispatchEvent(new Event('change'));
    expect(f.componentInstance.typed).toEqual([5, 7]);
  });
});
