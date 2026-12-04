import { Directive, forwardRef, input } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

/**
 * Validates a control against a RegExp the way AngularJS `ng-pattern` does (unanchored `RegExp.test`, empty value is valid)
 * and reports the same `{ pattern: ... }` error key as Angular's `PatternValidator`. Unlike `[pattern]` it never writes an
 * HTML `pattern` attribute, so a RegExp object is not stringified into an attribute that Firefox rejects
 * ("Unable to check <input pattern='/.../'>": the attribute is compiled with the `v` flag).
 */
@Directive({
  selector: '[mifosRegexPattern]',
  standalone: true,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => RegexPatternDirective), multi: true }],
})
export class RegexPatternDirective implements Validator {
  readonly mifosRegexPattern = input<RegExp | string | null | undefined>(null);

  validate(control: AbstractControl): ValidationErrors | null {
    return regexPatternError(control.value, this.mifosRegexPattern());
  }
}

/** The `PatternValidator` result for `value`, with the RegExp used as is (no implicit `^`/`$`). */
export function regexPatternError(value: unknown, pattern: RegExp | string | null | undefined): ValidationErrors | null {
  if (pattern == null || pattern === '' || value == null || value === '') {
    return null;
  }
  const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
  regex.lastIndex = 0;
  const text = String(value);
  return regex.test(text) ? null : { pattern: { requiredPattern: regex.toString(), actualValue: text } };
}
