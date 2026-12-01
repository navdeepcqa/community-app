import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiErrorStore } from '../core/api-errors';

/**
 * BR-8: port of `<api-validate>` (ApiValidationDirective.js). Shows the page alert for the last failed API call with
 * the same markup: one block per failed response; the status text for 0/401/405/500; otherwise each error's
 * translated `userMessageGlobalisationCode` (with its args) followed by ` - ` and the datatable name. As in the
 * baseline, a 0/401/405/500 response shows the (empty) alert box only, because the status label sits inside the
 * per-response loop and the legacy code leaves the list empty for those statuses.
 */
@Component({
  selector: 'mifos-api-validate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    @let s = store.state();
    @if (s.status || s.details.length > 0) {
      <div class="alert alert-danger" role="alert"><div>
        @for (errorArray of s.details; track $index) {
          <div>
            <label><i class="fa fa-exclamation-circle"></i> field is required</label>
            @if (s.status) {
              <label>{{ s.status }}</label>
            }
            <br />
            @for (error of errorArray; track $index) {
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

  // Note: the legacy label reads `errorArray.args.params[0].value` on the array itself, which is always undefined,
  // so the baseline always renders just " field is required" there.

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
