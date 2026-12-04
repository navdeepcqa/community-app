import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AccountNumberApi } from './acctnum.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogRef, TemplateDialogService } from '../../../shared/template-dialog.service';

interface ConfirmDialog {
  delete(): void;
  cancel(): void;
}

/** Route `#/viewaccountnumberpreferences/:id` (S3-R039). Port of views/system/viewaccountnumberpreferences.html + ViewAccountNumberPreferencesController.js. */
@Component({
  selector: 'mifos-anp-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './anp-view.component.html',
})
export class AnpViewComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(AccountNumberApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletepreferences');
  resourceId: string | undefined;
  addPrefix = false;
  addCharacter = false;
  accountType: string | undefined;
  prefixType: string | undefined;
  prefixCharacter: string | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.resourceId = this.id;
    this.api.get(this.resourceId).subscribe((data) => {
      this.accountType = data.accountType.value;
      this.prefixType = data.prefixType?.value;
      if (this.prefixType != null) {
        this.addPrefix = true;
      }
      this.prefixCharacter = data.prefixCharacter;
      if (this.prefixType == 'PREFIX_SHORT_NAME') {
        this.addCharacter = true;
      }
    });
  }

  /** The template's form calls `submit()`, which the legacy controller never defines (nothing happens). */
  submit(): void {
    // intentionally empty (baseline parity)
  }

  cancel(): void {
    this.nav.go('/accountnumberpreferences');
  }

  editPreferences(): void {
    this.nav.go('/editaccountnumberpreferences/' + this.resourceId);
  }

  deletePreferences(): void {
    const ref: TemplateDialogRef = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () => {
          this.api.delete(this.resourceId).subscribe(() => this.nav.go('/accountnumberpreferences'));
          ref.close('delete');
        },
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
