import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { DatePopDirective } from './date-pop.directive';

/** The two bindings the screens use: two-way, and one-way plus (ngModelChange) assignment. */
@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, DatePopDirective],
  template: `
    <input id="two" type="text" mifosDatePop [(ngModel)]="first.date" />
    <input id="one" type="text" mifosDatePop [ngModel]="date?.submitted" (ngModelChange)="date.submitted = $event" [ngModelOptions]="{ standalone: true }" />
  `,
})
class HostComponent {
  first: { date: Date | string | null } = { date: new Date(2026, 11, 6) };
  date: { submitted?: Date | string | null } = { submitted: new Date(2026, 11, 6) };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

/** What the browser does for a real key press: insert the character at the end, fire `input`. */
async function typeKeys(f: ReturnType<typeof TestBed.createComponent<HostComponent>>, el: HTMLInputElement, text: string): Promise<string[]> {
  const seen: string[] = [];
  el.focus();
  el.select();
  el.value = ''; // select all + Backspace
  el.dispatchEvent(new Event('input', { bubbles: true }));
  f.detectChanges();
  await tick();
  for (const ch of text) {
    el.value = el.value + ch;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    await tick();
    f.detectChanges();
    seen.push(el.value);
  }
  return seen;
}

describe('typing into mifosDatePop keeps the typed text (real keystroke sequences)', () => {
  for (const id of ['two', 'one']) {
    it(`#${id}: every keystroke of "05 December 2026" stays in the field and the model ends up as that date`, async () => {
      TestBed.configureTestingModule({ imports: [HostComponent] });
      const f = TestBed.createComponent(HostComponent);
      f.detectChanges();
      await tick();
      const el = f.nativeElement.querySelector('#' + id) as HTMLInputElement;
      expect(el.value).toBe('06 December 2026'); // formatted default
      const text = '05 December 2026';
      const seen = await typeKeys(f, el, text);
      expect(seen).toEqual(Array.from(text, (_, i) => text.slice(0, i + 1)));
      const model = id === 'two' ? f.componentInstance.first.date : f.componentInstance.date.submitted;
      expect(model instanceof Date && model.getFullYear() === 2026 && model.getMonth() === 11 && model.getDate() === 5).toBe(true);
    });
  }

  it('invalid text stays as typed (raw text model, like the legacy parser) and a clear gives an empty model', async () => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    await tick();
    const el = f.nativeElement.querySelector('#two') as HTMLInputElement;
    await typeKeys(f, el, 'abc');
    expect(el.value).toBe('abc');
    expect(f.componentInstance.first.date).toBe('abc');
    el.value = '';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    await tick();
    expect(f.componentInstance.first.date).toBeNull();
  });
});
