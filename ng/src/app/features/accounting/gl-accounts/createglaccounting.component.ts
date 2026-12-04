import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { GlAccountFormScreen } from './gl-account-form';

/** `#/createglaccount` (S8-R003; `?acctype=…&parent=…` preselect). Port of `createglaccounting.html` + AccCreateGLAccountController. */
@Component({
  selector: 'mifos-a-createglaccounting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './createglaccounting.html',
})
export class CreateglaccountingComponent extends GlAccountFormScreen implements OnInit {
  readonly acctype = input<string | null>(null);
  readonly parent = input<string | null>(null);
  /** Cancel link: back to the parent account when one was given. */
  cancel = '#/accounting_coa';

  ngOnInit(): void {
    this.api.glAccountTemplate({ type: '0' }).subscribe((data) => {
      this.coadata = data;
      this.accountTypes = data.accountTypeOptions;
      this.usageTypes = data.usageOptions;
      this.formData = { manualEntriesAllowed: true, type: this.accountTypes![0].id, usage: this.usageTypes![0].id };
      const types = data.accountTypeOptions ?? [];
      for (let i = 0; i < types.length; i++) {
        if (types[i].value == this.acctype()) {
          console.log(String(this.acctype()) + types[i].value);
          this.formData.type = this.accountTypes![i].id;
        }
      }
      // by default the asset tags and asset header accounts
      this.types = data.allowedAssetsTagOptions;
      this.headerTypes = data.assetHeaderAccountOptions;
      this.changeType();
      const headers = this.headerTypes ?? [];
      for (let i = 0; i < headers.length; i++) {
        if (headers[i].id == (this.parent() as unknown as number)) {
          console.log(String(this.parent()) + headers[i].id);
          this.formData.parentId = headers[i].id;
        }
      }
    });
    this.cancel = this.parent() ? '#/viewglaccount/' + this.parent() : '#/accounting_coa';
  }

  submit(): void {
    this.api.createGlAccount(this.formData).subscribe((data) => this.nav.go('/viewglaccount/' + data.resourceId));
  }
}
