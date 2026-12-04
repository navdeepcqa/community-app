import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Lang, UserPrefs, injectShell, sameOption } from '../support/shell-context';

/**
 * Route `#/usersetting` (S3-R008). Port of views/administration/usersettings.html + UserSettingController.js.
 * Language and date format belong to the application shell (top bar, storage keys `Language`/`dateformat`,
 * translations, locale), so the selects call the shell's `changeLang()` / `updateDf()`, as the legacy `$watch`es did.
 */
@Component({
  selector: 'mifos-user-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './user-settings.component.html',
})
export class UserSettingsComponent implements OnInit {
  private readonly shell = injectShell();
  private readonly prefs = inject(UserPrefs);
  readonly sameOption = sameOption;
  readonly dates = [
    'dd MMMM yyyy',
    'dd/MMMM/yyyy',
    'dd-MMMM-yyyy',
    'dd-MM-yy',
    'MMMM-dd-yyyy',
    'MMMM dd yyyy',
    'MMMM/dd/yyyy',
    'MM-dd-yy',
    'yyyy-MM-dd',
  ];
  langs: Lang[] = this.shell?.langs ?? [];
  optlang: Lang | undefined;
  selectedDf: string | undefined;

  readonly sameLang = (a: Lang | null, b: Lang | null): boolean => a === b || (!!a && !!b && a.code === b.code);

  ngOnInit(): void {
    this.optlang = this.shell?.optlang ?? this.langs.find((l) => l.code === this.prefs.localeCode);
    this.selectedDf = this.shell?.df ?? this.prefs.df;
  }

  changeLang(lang: Lang | undefined): void {
    if (lang) {
      this.shell?.changeLang?.(lang);
    }
  }

  updateDf(df: string | undefined): void {
    if (df !== undefined) {
      this.shell?.updateDf?.(df);
    }
  }
}
