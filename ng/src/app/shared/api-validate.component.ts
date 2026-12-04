import { ChangeDetectionStrategy, Component, effect, inject, input, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiErrorStore } from '../core/api-errors';

/**
 * BR-8: port of `<api-validate>` (ApiValidationDirective.js). Shows the page alert for the last failed API call with
 * the same markup: one block per failed response; the status text for 0/401/405/500; otherwise each error's
 * translated `userMessageGlobalisationCode` (with its args) followed by ` - ` and the datatable name. Fixed against the
 * original: a 0/401/405/500 response shows its status text (the original's status label sat inside the per-response
 * loop, which is empty for those statuses, so the box was empty), and the "<field> field is required" header is kept
 * exactly as the original prints it (including the bare " field is required" above API errors): existing ContextQA
 * cases (278, 279, 286, 419, 420, 81, 203) assert it.
 */
@Component({
  selector: 'mifos-api-validate',
  standalone: true,
  // Eager: screens ported in S3 pass their own (mutable) `errorDetails` array, like the legacy scope property.
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [TranslatePipe],
  template: `
    @let s = view();
    @if (s.status || s.details.length > 0) {
      <div class="alert alert-danger" role="alert"><div>
        @if (s.status && s.details.length === 0) {
          <div>
            <label><i class="fa fa-exclamation-circle"></i></label>
            <label>{{ s.status }}</label>
            <br />
          </div>
        }
        @for (errorArray of s.details; track $index) {
          <div>
            <label><i class="fa fa-exclamation-circle"></i>{{ labelKey(errorArray) ? (labelKey(errorArray) | translate) : '' }} field is required</label>
            @if (s.status) {
              <label>{{ s.status }}</label>
            }
            <br />
            @for (error of itemsOf(errorArray); track $index) {
              <div>
                @if (!s.status) {
                  <label>{{ error.code | translate: argsOf(error) }} - </label>
                }
              </div>
            }
          </div>
        }
      </div></div>
    }
  `,
})
export class ApiValidateComponent {
  readonly store = inject(ApiErrorStore);

  constructor() {
    // The original app showed a failed submit's error banner from the top of the page (re-rendering the view reset the
    // scroll). Angular keeps the scroll position, so a long form stayed scrolled at Submit with the banner above the
    // viewport (ContextQA case 203). Bring the shell's scroll container (and the window) back to the top whenever a new API error arrives.
    effect(() => {
      const s = this.store.state();
      untracked(() => {
        if ((s.status || s.details.length > 0) && typeof window !== 'undefined') {
          setTimeout(() => {
            // The shell scrolls inside #mifos-reskin-ui-container (the window itself never scrolls).
            document.getElementById('mifos-reskin-ui-container')?.scrollTo({ top: 0 });
            window.scrollTo(0, 0);
          }, 0);
        }
      });
    });
  }
  /**
   * The screen's own `errorDetails` (S3 ports). The legacy directive reads `errorDetails` through the scope chain, so a
   * controller that sets its own `scope.errorDetails` (client-side messages such as "Code value field is required")
   * shadows the API errors on `$rootScope`. `undefined` (the default) means: show the API errors.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly details = input<any[] | undefined>(undefined);

  view(): { status: string | null; details: unknown[] } {
    const own = this.details();
    if (own !== undefined && own !== null) {
      return { status: this.store.state().status, details: own };
    }
    return this.store.state();
  }

  /** `errorArray.args.params[0].value` (set by client-side checks; API error arrays have none). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  labelKey(errorArray: any): string | null {
    return errorArray?.args?.params?.[0]?.value ?? null;
  }

  /** `ng-repeat="error in errorArray"`: array items, or an object's values (AngularJS iterates both). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  itemsOf(errorArray: any): any[] {
    if (Array.isArray(errorArray)) {
      return errorArray;
    }
    return errorArray && typeof errorArray === 'object' ? Object.keys(errorArray).filter((k) => k.charAt(0) !== '$').map((k) => errorArray[k]) : [];
  }

  argsOf(error: { args?: { params: { value: unknown }[] } }): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    (error.args?.params ?? []).forEach((p, i) => {
      out[String(i)] = p.value;
      // Translations use AngularJS expressions such as {{params[0].value}}. ngx-translate's parser resolves dotted
      // paths and treats `params[0]` as one key, so expose each param under that literal key as well
      // (ContextQA case 120: "cannot be over {{params[0].value}} characters" was shown un-interpolated).
      out[`params[${i}]`] = p;
    });
    return { ...out, params: error.args?.params ?? [] };
  }
}
