import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { NamedItem } from '../accounting.models';
import { GlAccountFormScreen } from './gl-account-form';

/** `#/editglaccount/:id` (S8-R005). Port of `editglaccounting.html` + AccEditGLAccountController. */
@Component({
  selector: 'mifos-a-editglaccounting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './editglaccounting.html',
})
export class EditglaccountingComponent extends GlAccountFormScreen implements OnInit {
  readonly id = input<string | null>(null);
  accountOptions: NamedItem[] = [];
  glAccountId: number | undefined;

  ngOnInit(): void {
    this.api.glAccount({ glAccountId: this.id(), template: 'true' }).subscribe((data) => {
      this.coadata = data;
      this.glAccountId = data.id;
      this.accountTypes = data.accountTypeOptions;
      this.usageTypes = data.usageOptions;
      this.formData = {
        name: data.name,
        glCode: data.glCode,
        manualEntriesAllowed: data.manualEntriesAllowed,
        description: data.description,
        type: data.type!.id,
        tagId: data.tagId!.id,
        usage: data.usage!.id,
        parentId: data.parentId,
      };
      this.changeType();
    });
  }

  submit(): void {
    this.api.updateGlAccount({ glAccountId: this.id() }, this.formData).subscribe((data) => this.nav.go('/viewglaccount/' + data.resourceId));
  }
}
