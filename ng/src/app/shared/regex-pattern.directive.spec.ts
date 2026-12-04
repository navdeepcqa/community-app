import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule, NgForm } from '@angular/forms';
import { RegexPatternDirective, regexPatternError } from './regex-pattern.directive';

const NAME = /(^[A-z])[A-z.'-]*/;
const DIGITS = /^[0-9]+$/;

@Component({
  standalone: true,
  imports: [FormsModule, RegexPatternDirective],
  template: `<form #f="ngForm"><input id="n" name="n" [(ngModel)]="n" [mifosRegexPattern]="name" /><input id="m" name="m" [(ngModel)]="m" [mifosRegexPattern]="digits" /></form>`,
})
class HostComponent {
  n = '';
  m = '';
  name = NAME;
  digits = DIGITS;
}

describe('regexPatternError (ng-pattern parity)', () => {
  it('treats empty values as valid and tests the RegExp unanchored', () => {
    expect(regexPatternError('', NAME)).toBeNull();
    expect(regexPatternError(null, NAME)).toBeNull();
    expect(regexPatternError('John', NAME)).toBeNull();
    expect(regexPatternError('J0hn', NAME)).toBeNull();
    expect(regexPatternError('1John', NAME)?.['pattern']).toBeDefined();
    expect(regexPatternError('0123', DIGITS)).toBeNull();
    expect(regexPatternError('12a', DIGITS)?.['pattern']).toBeDefined();
  });
});

describe('RegexPatternDirective', () => {
  it('flags the pattern error without writing an HTML pattern attribute (Firefox rejects a stringified RegExp)', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const n = el.querySelector('#n') as HTMLInputElement;
    const m = el.querySelector('#m') as HTMLInputElement;
    expect(n.hasAttribute('pattern')).toBe(false);
    expect(m.hasAttribute('pattern')).toBe(false);
    const form = fixture.debugElement.children[0].injector.get(NgForm);
    n.value = '1x'; n.dispatchEvent(new Event('input'));
    m.value = '12a'; m.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(form.controls['n'].errors?.['pattern']).toBeDefined();
    expect(form.controls['m'].errors?.['pattern']).toBeDefined();
    n.value = 'J0hn'; n.dispatchEvent(new Event('input'));
    m.value = '123'; m.dispatchEvent(new Event('input'));
    expect(form.controls['n'].errors).toBeNull();
    expect(form.controls['m'].errors).toBeNull();
    expect(n.hasAttribute('pattern')).toBe(false);
  });
});
