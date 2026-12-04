import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { InitialCheckedDirective } from './initial-checked.directive';
import { LEGACY_SELECT } from './legacy-select';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, ...LEGACY_SELECT, InitialCheckedDirective],
  template: `
    <form>
      <select id="action" name="action" [ngModel]="action" (ngModelChange)="action = $event">
        <option value="">--Select action--</option>
        <option selected="selected" value="">All</option>
        <option value="CREATE">CREATE</option>
      </select>
      <input id="a" type="text" name="amount" [ngModel]="a" [ngModelOptions]="{ name: 'amount_0' }" (ngModelChange)="a = $event" />
      <input id="b" type="text" name="amount" [ngModel]="b" (ngModelChange)="b = $event" />
      <input id="c" type="checkbox" name="Validation" mifosInitialChecked [ngModel]="c" (ngModelChange)="c = $event" />
    </form>
  `,
})
class HostComponent {
  action: string | undefined;
  a: string | undefined = '1';
  b: string | undefined = '2';
  c: boolean | undefined;
}

describe('initial form values match the AngularJS app', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await f.whenStable();
    await new Promise((r) => setTimeout(r, 10));
    f.detectChanges();
    return f;
  }

  it('an empty model shows the last of several empty-valued options ("All"), like AngularJS', async () => {
    const f = await render();
    const sel = (f.nativeElement as HTMLElement).querySelector('#action') as HTMLSelectElement;
    expect(sel.selectedOptions[0].textContent).toBe('All');
  });

  it('inputs sharing a DOM name keep their own value when the control name is overridden', async () => {
    const f = await render();
    const root = f.nativeElement as HTMLElement;
    expect((root.querySelector('#a') as HTMLInputElement).value).toBe('1');
    expect((root.querySelector('#b') as HTMLInputElement).value).toBe('2');
    expect((root.querySelector('#a') as HTMLInputElement).name).toBe('amount');
  });

  it('ng-checked="true" checkbox starts checked while the model stays undefined', async () => {
    const f = await render();
    const c = (f.nativeElement as HTMLElement).querySelector('#c') as HTMLInputElement;
    expect(c.checked).toBe(true);
    expect(f.componentInstance.c).toBeUndefined();
    c.click();
    expect(f.componentInstance.c).toBe(false);
  });
});
