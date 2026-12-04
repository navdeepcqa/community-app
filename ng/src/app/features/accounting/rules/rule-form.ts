import { Directive, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { optionEq } from '../accounting-imports';
import { NamedItem } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';

/** The accounting rule form (`formData` of AccCreateRuleController / AccEditRuleController). */
export interface RuleForm {
  name?: string;
  officeId?: number;
  description?: string;
  office?: number;
  /** Add: the selected GL account object; edit: its id (as in the legacy views). */
  accountToCredit?: NamedItem | number;
  accountToDebit?: NamedItem | number;
  allowMultipleCreditEntries?: boolean;
  allowMultipleDebitEntries?: boolean;
  creditTags: NamedItem[];
  debitTags: NamedItem[];
}

/** `POST/PUT accountingrules` body, keys in the legacy order. */
export interface RuleBody {
  name?: string;
  officeId?: number;
  description?: string;
  allowMultipleCreditEntries?: boolean;
  creditTags?: number[];
  accountToCredit?: number;
  allowMultipleDebitEntries?: boolean;
  debitTags?: number[];
  accountToDebit?: number;
}

/** What the add and edit accounting rule screens share: tag pick lists, account/tags switch, request body. */
@Directive()
export abstract class RuleFormScreen {
  protected readonly api = inject(AccountingApi);
  protected readonly nav = inject(NavigationService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};

  formData: RuleForm = { creditTags: [], debitTags: [] };
  creditRuleType = 'Account';
  debitRuleType = 'Account';
  glAccounts: NamedItem[] | undefined;
  offices: NamedItem[] | undefined;
  creditTagOptions: NamedItem[] = [];
  debitTagOptions: NamedItem[] = [];
  availableDebit: NamedItem[] | undefined;
  selectedDebit: NamedItem[] | undefined;
  availableCredit: NamedItem[] | undefined;
  selectedCredit: NamedItem[] | undefined;

  /** Moves the selected tags from `from` to `to` (same index juggling as the legacy loops). */
  private moveTags(selected: NamedItem[] | undefined, from: NamedItem[], to: NamedItem[]): void {
    for (const i in selected) {
      const tag = selected[Number(i)];
      for (const j in from) {
        if (from[Number(j)].id == tag.id) {
          to.push({ id: tag.id, name: tag.name });
          from.splice(Number(j), 1);
        }
      }
    }
  }

  addDebitTag(): void {
    this.moveTags(this.availableDebit, this.debitTagOptions, this.formData.debitTags);
  }

  removeDebitTag(): void {
    this.moveTags(this.selectedDebit, this.formData.debitTags, this.debitTagOptions);
  }

  addCreditTag(): void {
    this.moveTags(this.availableCredit, this.creditTagOptions, this.formData.creditTags);
  }

  removeCreditTag(): void {
    this.moveTags(this.selectedCredit, this.formData.creditTags, this.creditTagOptions);
  }

  resetCredits(): void {
    this.formData.creditTags = [];
  }

  resetDebits(): void {
    this.formData.debitTags = [];
  }

  /** The request body; `account` turns the selected credit/debit account into the id that is sent. */
  protected ruleBody(account: (selected: NamedItem | number | undefined) => number | undefined): RuleBody {
    const f = this.formData;
    const rule: RuleBody = {};
    rule.name = f.name;
    rule.officeId = f.officeId;
    rule.description = f.description;
    if (this.creditRuleType == 'tags') {
      rule.allowMultipleCreditEntries = f.allowMultipleCreditEntries;
      rule.creditTags = f.creditTags.map((t) => t.id);
    } else {
      rule.accountToCredit = account(f.accountToCredit);
    }
    if (this.debitRuleType == 'tags') {
      rule.allowMultipleDebitEntries = f.allowMultipleDebitEntries;
      rule.debitTags = f.debitTags.map((t) => t.id);
    } else {
      rule.accountToDebit = account(f.accountToDebit);
    }
    return rule;
  }
}
