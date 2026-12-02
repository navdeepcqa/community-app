import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewaccountnumberpreferences/:id` (S3-R039). Port of views/system/viewaccountnumberpreferences.html + ViewAccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './anp-view.component.html',
})
export class AnpViewComponent extends LegacyScreen implements OnInit {
  /** The template's form calls `submit()`, which the legacy controller never defines (AngularJS ignores the call). */
  submit(): void {
    // intentionally empty (baseline parity)
  }
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deletepreferences');
  resourceId: Any;
  addPrefix = false;
  addCharacter = false;
  accountType: Any;
  prefixType: Any;
  prefixCharacter: Any;

  ngOnInit(): void {
    this.resourceId = this.id;
    this.resourceFactory.accountNumberResources.get({ accountNumberFormatId: this.resourceId }).subscribe((data: Any) => {
      this.accountType = data['accountType'].value;
      this.prefixType = data['prefixType'].value;
      if (this.prefixType != null) {
        this.addPrefix = true;
      }
      this.prefixCharacter = data.prefixCharacter;
      if (this.prefixType == 'PREFIX_SHORT_NAME') {
        this.addCharacter = true;
      }
    });
  }

  cancel(): void {
    this.location.path('/accountnumberpreferences');
  }

  editPreferences(): void {
    this.location.path('/editaccountnumberpreferences/' + this.resourceId);
  }

  deletePreferences(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () => {
          this.resourceFactory.accountNumberResources
            .delete({ accountNumberFormatId: this.resourceId })
            .subscribe(() => this.location.path('/accountnumberpreferences'));
          ref.close('delete');
        },
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
