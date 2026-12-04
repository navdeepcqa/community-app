import { Directive, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { optionEq } from '../accounting-imports';
import { GlAccountTemplate, NamedItem } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';

/** The GL account form (`POST/PUT glaccounts` body). */
export interface GlAccountForm {
  name?: string;
  glCode?: string;
  manualEntriesAllowed?: boolean;
  description?: string;
  type?: number;
  tagId?: number;
  usage?: number;
  parentId?: number | null;
}

/** What the create and edit GL account screens share: the per-type tag and header account lists. */
@Directive()
export abstract class GlAccountFormScreen {
  protected readonly api = inject(AccountingApi);
  protected readonly nav = inject(NavigationService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};

  coadata: GlAccountTemplate = {};
  accountTypes: NamedItem[] | undefined = [];
  usageTypes: NamedItem[] | undefined = [];
  headerTypes: NamedItem[] | undefined = [];
  types: NamedItem[] | undefined;
  formData: GlAccountForm = {};

  /** `scope.changeType()`: tag options and parent (header) accounts of the selected account type. */
  changeType(): void {
    const c = this.coadata;
    if (this.formData.type == 1) {
      this.types = c.allowedAssetsTagOptions;
      this.headerTypes = c.assetHeaderAccountOptions;
    } else if (this.formData.type == 2) {
      this.types = c.allowedLiabilitiesTagOptions;
      this.headerTypes = c.liabilityHeaderAccountOptions;
    } else if (this.formData.type == 3) {
      this.types = c.allowedEquityTagOptions;
      this.headerTypes = c.equityHeaderAccountOptions;
    } else if (this.formData.type == 4) {
      this.types = c.allowedIncomeTagOptions;
      this.headerTypes = c.incomeHeaderAccountOptions;
    } else if (this.formData.type == 5) {
      this.types = c.allowedExpensesTagOptions;
      this.headerTypes = c.expenseHeaderAccountOptions;
    }
  }
}
