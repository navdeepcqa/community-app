import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule],
  template: `
    <form id="native" ngNativeValidate (ngSubmit)="native = native + 1">
      <input id="n-req" name="req" required [ngModel]="v" (ngModelChange)="v = $event" />
      <button id="n-go" type="submit">Next</button>
    </form>
    <form id="plain" (ngSubmit)="plain = plain + 1">
      <input id="p-req" name="req" required [ngModel]="v" (ngModelChange)="v = $event" />
      <button id="p-go" type="submit">Next</button>
    </form>
  `,
})
class HostComponent {
  v: string | undefined;
  native = 0;
  plain = 0;
}

describe('ngNativeValidate keeps the browser required check like the AngularJS forms', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await f.whenStable();
    return f;
  }

  it('a form with ngNativeValidate does not render novalidate and an empty required field blocks (ngSubmit)', async () => {
    const f = await render();
    const root: HTMLElement = f.nativeElement;
    expect(root.querySelector('#native')!.hasAttribute('novalidate')).toBe(false);
    (root.querySelector('#n-go') as HTMLButtonElement).click();
    expect(f.componentInstance.native).toBe(0);
    f.componentInstance.v = 'x';
    f.detectChanges();
    await f.whenStable();
    (root.querySelector('#n-go') as HTMLButtonElement).click();
    expect(f.componentInstance.native).toBe(1);
  });

  it('without it Angular adds novalidate and the submit still fires (the old behaviour this fixes)', async () => {
    const f = await render();
    const root: HTMLElement = f.nativeElement;
    expect(root.querySelector('#plain')!.hasAttribute('novalidate')).toBe(true);
    (root.querySelector('#p-go') as HTMLButtonElement).click();
    expect(f.componentInstance.plain).toBe(1);
  });
});
