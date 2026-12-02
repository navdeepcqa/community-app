import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, ...LEGACY_SELECT, NgOptionsUnknownDirective],
  template: `
    <select mifosNgOptions id="reason" [name]="'reason'" [(ngModel)]="reasonId">
      @for (r of reasons; track r.id) {
        <option [ngValue]="r.id">{{ r.name }}</option>
      }
    </select>
    <select mifosNgOptions id="staff" [name]="'staff'" [(ngModel)]="staffId">
      <option [ngValue]="null">--Select Staff--</option>
      <option [ngValue]="1">A</option>
    </select>
  `,
})
class HostComponent {
  reasons: { id: number; name: string }[] = [{ id: 16, name: 'Moved' }, { id: 17, name: 'Repaid' }];
  reasonId: number | undefined = undefined;
  staffId: number | undefined = undefined;
}

describe('S5 selects: AngularJS option values (LEGACY_SELECT) + ngOptions unknown option (shared)', () => {
  it('adds value "?" while the model matches nothing and removes it once it matches', async () => {
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    const reason = f.nativeElement.querySelector('#reason') as HTMLSelectElement;
    expect(Array.from(reason.options).map((o) => o.value)).toEqual(['?', 'number:16', 'number:17']);
    expect(reason.value).toBe('?');
    f.componentInstance.reasonId = 17;
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    expect(Array.from(reason.options).map((o) => o.value)).toEqual(['number:16', 'number:17']);
    expect(reason.value).toBe('number:17');
  });

  it('selects the placeholder (no "?") for an undefined model when an empty option exists; no DOM name', async () => {
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    const staff = f.nativeElement.querySelector('#staff') as HTMLSelectElement;
    expect(Array.from(staff.options).map((o) => o.value)).toEqual(['', 'number:1']);
    expect(staff.value).toBe('');
    expect(staff.hasAttribute('name')).toBe(false);
  });
});
