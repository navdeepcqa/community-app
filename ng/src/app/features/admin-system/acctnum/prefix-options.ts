import { inject } from '@angular/core';
import { AccountNumberApi, EnumOption } from './acctnum.api';

/**
 * The prefix part shared by the add/edit account-number-preference forms: the prefix length limit (configuration 40:
 * its value − 1 when enabled, else 8) and whether the chosen prefix type takes characters (`PREFIX_SHORT_NAME`).
 */
export class PrefixState {
  private readonly api = inject(AccountNumberApi);
  isMaxlengthEnable: boolean | undefined;
  maxlength: number | undefined;
  prefixTypeOptions: EnumOption[] | undefined;
  addCharacter = false;

  loadMaxLength(): void {
    this.api.lengthConfiguration().subscribe((data) => {
      this.isMaxlengthEnable = data.enabled;
      this.maxlength = this.isMaxlengthEnable == true ? (data.value ?? 0) - 1 : 8;
    });
  }

  accountNumberPrefix(prefixType: number | undefined): void {
    for (const option of this.prefixTypeOptions ?? []) {
      if (prefixType === option.id) {
        this.addCharacter = option.value == 'PREFIX_SHORT_NAME';
      }
    }
  }
}
