import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Port of the legacy `<form-validate valattributeform=… valattribute=…>` element (FormValidateDirective.js):
 * while the field is invalid for any reason (the legacy template tests `$invalid`, not only `required`, so a pattern
 * error also shows it), shows `label.requirefield` once the form was submitted (rc-submit "attempted"),
 * and `label.mustbenumeric` for a numeric-format error. Same markup and classes as the baseline.
 * Default change detection on purpose: it must re-check the control's validity as the user types.
 * `aria-live` lets screen readers announce the message (§16); `id` lets the field reference it via aria-describedby.
 */
@Component({
  selector: 'mifos-form-validate',
  standalone: true,
  // Angular 22 components are OnPush by default; this one must re-check the control on every pass (see above).
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [TranslatePipe],
  template: `
    @if (control()?.invalid) {
      <span [attr.id]="messageId()" aria-live="polite">
        @if (submitted()) {
          <small class="error">{{ 'label.requirefield' | translate }}</small>
        }
        @if (control()?.errors?.['nval']) {
          <small class="required error">{{ 'label.mustbenumeric' | translate }}</small>
        }
      </span>
    }
  `,
})
export class FormValidateComponent {
  readonly control = input<AbstractControl | null>(null);
  readonly submitted = input(false);
  readonly messageId = input<string | null>(null);
}
