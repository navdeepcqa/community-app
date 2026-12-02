import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/**
 * Route `#/usersetting` (S3-R008). Port of views/administration/usersettings.html + UserSettingController.js.
 * Language and date format are owned by the legacy MainController (top bar, storage keys `Language`/`dateformat`,
 * `$translate`, tmhDynamicLocale), so the selects call its `changeLang()` / `updateDf()` exactly like the legacy
 * `$watch`es did.
 */
@Component({
  selector: 'mifos-user-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './user-settings.component.html',
})
export class UserSettingsComponent extends LegacyScreen implements OnInit {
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  langs: Any[] = (window as any).mifosX?.models?.Langs ?? [];
  optlang: Any;
  selectedDf: Any;

  readonly sameLang = (a: Any, b: Any): boolean => a === b || (!!a && !!b && a.code === b.code);

  ngOnInit(): void {
    const main = this.mainScope();
    this.optlang = main?.optlang ?? this.langs.find((l) => l.code === this.localeCode);
    this.selectedDf = main?.df ?? this.df;
  }

  changeLang(lang: Any): void {
    const main = this.mainScope();
    if (main?.changeLang) {
      this.bridge.withRootScope(() => main.changeLang(lang));
    }
  }

  updateDf(df: string): void {
    const main = this.mainScope();
    if (main?.updateDf) {
      this.bridge.withRootScope(() => main.updateDf(df));
    }
  }
}
