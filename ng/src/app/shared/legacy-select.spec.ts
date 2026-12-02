import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { LEGACY_SELECT, legacyOptionValue } from './legacy-select';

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
